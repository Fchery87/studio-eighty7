import express, { type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { createHash } from 'node:crypto';
import { ContactRequestSchema, type SendEnquiry } from './contact.js';
import { DeliveryError } from './smtp.js';

type Outcome = { status: number; body: Record<string, unknown> };
type Entry = { promise?: Promise<Outcome>; outcome?: Outcome; expires: number; settled: boolean };
const FAILURE = 'Your message wasn’t sent. Try again or email info@studioeighty7.com.';

export function contactRouter(send: SendEnquiry | null, options: { now?: () => number; timeoutMs?: number; rateLimitMax?: number } = {}) {
  const now = options.now ?? Date.now;
  const entries = new Map<string, Entry>();
  const limiter = rateLimit({
    windowMs: 60 * 60 * 1000, max: options.rateLimitMax ?? 3, standardHeaders: false, legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
      res.status(429).json({ success: false, error: 'Too many messages',
        message: 'You can only send 3 messages per hour. Please try again later.' });
    },
  });
  const router = express.Router();
  router.post('/api/contact', limiter, express.json({ limit: '10kb', strict: true }), async (req, res) => {
    const parsed = ContactRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      res.status(400).json({ success: false, error: 'Validation error',
        field: issue.path[0] ?? 'unknown', message: issue.message });
      return;
    }
    if (!send) {
      res.status(503).json({ success: false, error: 'Unavailable',
        message: 'Booking is not configured. Please email info@studioeighty7.com.' });
      return;
    }
    const key = createHash('sha256').update(JSON.stringify(parsed.data)).digest('hex');
    for (const [k, e] of entries) if (e.settled && e.expires <= now()) entries.delete(k);
    let entry = entries.get(key);
    if (entry?.settled) {
      res.status(entry.outcome!.status).json(entry.outcome!.body);
      return;
    }
    if (!entry && entries.size >= 500) {
      res.status(503).json({ success: false, error: 'Unavailable', message: FAILURE });
      return;
    }
    if (!entry) {
      const created: Entry = { expires: Infinity, settled: false };
      entry = created;
      entries.set(key, created);
      created.promise = (async (): Promise<Outcome> => {
        let timer: NodeJS.Timeout | undefined;
        try {
          await Promise.race([
            send(parsed.data),
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => reject(new DeliveryError(true)), options.timeoutMs ?? 20000);
            }),
          ]);
          return { status: 200, body: { success: true, message: 'Message received successfully' } };
        } catch (error) {
          const uncertain = !(error instanceof DeliveryError) || error.uncertain;
          if (!uncertain) entries.delete(key);
          return { status: 502, body: { success: false, error: uncertain ? 'Delivery unconfirmed' : 'Delivery failed',
            uncertain, message: uncertain
              ? 'We couldn’t confirm delivery. Check your inbox before resending, or email info@studioeighty7.com.'
              : FAILURE } };
        } finally {
          if (timer) clearTimeout(timer);
          created.settled = true;
          created.expires = now() + 5 * 60 * 1000;
        }
      })();
      created.promise.then((outcome) => { created.outcome = outcome; });
    }
    const outcome = await entry.promise!;
    // A settled entry represents accepted or ambiguous delivery, never a
    // rejection. Preserve its outcome for five minutes to prevent duplicates.
    res.status(outcome.status).json(outcome.body);
  });
  router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const large = (error as { type?: string })?.type === 'entity.too.large';
    res.status(large ? 413 : 400).json({ success: false, error: large ? 'Request too large' : 'Invalid JSON',
      message: large ? 'Message is too large.' : 'Send a valid JSON enquiry.' });
  });
  return router;
}
