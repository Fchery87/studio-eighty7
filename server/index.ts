import express, { Request, Response, NextFunction } from 'express';
import { configuredSender } from './smtp.js';
import { contactRouter } from './contactRouter.js';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { configuredProviders, ProviderError } from './hookProviders.js';
import { hookMessages } from './hookPrompt.js';
import { HOOK_BARS, HOOK_GENRE_IDS, type HookBars } from './hookOptions.js';
import { z } from 'zod';
import dotenv from 'dotenv';

// server/.env wins over the shell, so a GEMINI_API_KEY exported for another tool cannot leak in
dotenv.config({ override: true });

const PORT = process.env.PORT || 8787;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// Initialize Express app
const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  noSniff: true,
  xssFilter: true,
}));

// CORS configuration
app.use(cors({
  origin: FRONTEND_URL,
  credentials: false, // No cookies needed for this simple proxy
  methods: ['POST'],
  allowedHeaders: ['Content-Type', 'Accept'],
  maxAge: 86400, // 24 hours
}));

// Body parser with size limits
const configuredContact = (() => {
  try { return configuredSender(process.env); }
  catch {
    console.warn('SMTP settings incomplete; booking requests will answer 503.');
    return null;
  }
})();

// Contact router owns its JSON parser so malformed or private content never
// reaches the general request logger or error handler.
app.use(contactRouter(configuredContact));

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Body parser for the Hook lab (the contact router has its own bounded parser).
app.use(express.json({ limit: '10kb' }));

// Rate limiting configuration
const generateRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 requests per window per IP
  standardHeaders: false,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    console.warn('Generate rate limit exceeded');
    res.status(429).json({
      error: 'Too many requests',
      message: 'Rate limit exceeded. Please try again later.',
    });
  },
  skip: (req: Request) => {
    // Skip rate limiting for health checks
    return req.path === '/health';
  },
});

// Validation schema using Zod
const GenerateRequestSchema = z.object({
  topic: z
    .string()
    .min(1, 'Topic cannot be empty')
    .max(200, 'Topic must be 200 characters or less')
    .trim()
    .transform((val) => {
      // Basic sanitization: remove potentially dangerous characters
      return val.replace(/[<>]/g, '');
    }),
  genre: z.enum(HOOK_GENRE_IDS).default('any'),
  bars: z
    .number()
    .refine((value): value is HookBars => (HOOK_BARS as readonly number[]).includes(value), {
      message: `Bars must be one of ${HOOK_BARS.join(', ')}`,
    })
    .default(4),
});

const providers = configuredProviders(process.env);
if (providers.length === 0) {
  console.warn('No DEEPSEEK_API_KEY or GEMINI_API_KEY set; the hook lab will answer 503.');
}

// Health check endpoint (no rate limiting)
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'studio-eighty7-backend',
  });
});

// Generate endpoint with rate limiting and validation
// Models sometimes add quotes, labels or blank lines despite the prompt
const cleanHook = (raw: string, bars: number) =>
  raw
    .split('\n')
    // Double quotes only: a trailing apostrophe is slang ("rollin'"), not a quote
    .map((line) => line.trim().replace(/^\d+[.):]\s*/, '').replace(/^["“”]+|["“”]+$/g, '').trim())
    .filter((line) => line && !/^(hook|chorus|title)\s*:?$/i.test(line))
    .slice(0, bars)
    .join('\n');

app.post('/api/generate', generateRateLimiter, async (req: Request, res: Response) => {
  const parsed = GenerateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation error',
      message: parsed.error.issues[0]?.message || 'Invalid request body',
    });
    return;
  }

  if (providers.length === 0) {
    res.status(503).json({ error: 'Service unavailable', message: 'The hook lab is not set up yet.' });
    return;
  }

  const messages = hookMessages(parsed.data);
  let rateLimited = false;
  for (const provider of providers) {
    try {
      const hook = cleanHook(await provider.generate(messages), parsed.data.bars);
      if (!hook) throw new ProviderError(provider.name, 502, 'empty response');
      res.status(200).json({ success: true, data: hook, provider: provider.name });
      return;
    } catch (error) {
      console.error(`[hook] ${provider.name} failed:`, error instanceof Error ? error.message : error);
      if (error instanceof ProviderError) {
        if (error.status === 429) rateLimited = true;
        if ([400, 401, 402, 403].includes(error.status)) {
          console.error(`[hook] Check ${provider.name === 'Gemini' ? 'GEMINI_API_KEY' : 'DEEPSEEK_API_KEY'} in server/.env and that the account has credit.`);
        }
      }
    }
  }

  if (rateLimited) {
    res.status(429).json({ error: 'Rate limit exceeded', message: 'Too many requests. Please try again later.' });
    return;
  }
  res.status(502).json({ error: 'Upstream error', message: 'No hook writer is available right now.' });
});

// Contact form endpoint is mounted above, before the general JSON parser.

// 404 handler for undefined routes
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist',
  });
});

// Global error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: 'The signal is lost. Check your frequency.',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║           Studio Eighty7 Backend Server                ║
╠══════════════════════════════════════════════════════════╣
║  Status: Running                                        ║
║  Port: ${PORT.toString().padEnd(49)}║
║  Environment: ${process.env.NODE_ENV || 'development'.padEnd(39)}║
║  CORS Origin: ${FRONTEND_URL.padEnd(40)}║
║  Rate Limits:                                           ║
║    • Generate: 5 requests/minute per IP                  ║
║    • Contact: 3 messages/hour per IP                     ║
╚══════════════════════════════════════════════════════════╝
  `);
});
