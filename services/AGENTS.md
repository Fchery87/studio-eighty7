# Services - Studio Eighty7

## Package Identity
API integration layer for Studio Eighty7. Provides TypeScript interfaces and async functions for WordPress and the server's Hook lab endpoint.

## Setup & Run
- No separate setup (uses project dev server)
- Services are imported directly by components
- See `../server/.env.example` for server-only AI configuration. The Hook lab tries DeepSeek first.

## Patterns & Conventions

### File Organization
- Each service file exports:
  1. TypeScript interfaces for API response types
  2. Async functions that fetch/process data
  3. Errors thrown to the caller (components show them through `useRemote` + `LoadError`)
- File naming: `wordpressService.ts` (lowercase service + Service.ts)

### Service Function Pattern
```typescript
// Interfaces at top
export interface ApiType {
  field: string;
}

// Fetch function: throw on failure, never substitute data
export const fetchData = async (): Promise<ReturnType[]> => {
  const response = await fetch(`${API_URL}/endpoint`);
  if (!response.ok) throw new Error(`Failed to fetch data: HTTP ${response.status}`);

  const data: ApiType[] = await response.json();
  return data.map((item) => ({
    id: item.id.toString(),
    title: decodeHtml(item.title.rendered),
  }));
};
```

### ✅ DO
- Return `Promise<ReturnType[]>` from fetch functions
- Throw on a failed request and include the HTTP status in the message
- Load data in components with `useRemote(fetcher)` (`../components/useRemote.ts`), which gives a `Remote<T>` (`loading` / `ready` / `error`) and a `retry`
- Render `<LoadError what="…" onRetry={retry} />` for the error state
- Decode WordPress HTML entities with `decodeHtml` at the boundary
- Transform data to consistent format before returning
- Use `response.ok` check before `response.json()`
- Map WordPress ACF fields to simplified types
- Keep API keys on the server; the frontend calls `/api/*`

### ❌ DON'T
- Substitute mock or empty data when a request fails. Visitors would see invented content with no sign anything broke
- Expose raw API responses to components
- Hardcode API URLs (use constants)
- Mix API logic in components (keep in services)
- Use `any` type extensively (define proper interfaces)

### Service Examples
- **WordPress API fetcher**: `wordpressService.ts` (fetches albums, tracks, services)
- **AI API integration**: `hookService.ts` (calls the server's `/api/generate`, which picks DeepSeek or Gemini in `../server/hookProviders.ts`)
- **Error handling pattern**: `../components/useRemote.ts` and `../components/Services.tsx`
- **Data transformation**: `fetchServices` in `wordpressService.ts`

## Touch Points / Key Files
- WordPress API URL and WPPost: `wordpressService.ts`
- Hook providers (DeepSeek, Gemini): `../server/hookProviders.ts`
- Provider configuration: `../server/index.ts`. Vite proxies requests without injecting keys.

## JIT Index Hints
From this directory:
```bash
rg -n 'export const (fetch|generate)|export interface|await fetch' -g '*.ts'
rg -n 'LoadError|useRemote' ../components ../App.tsx
```

## Common Gotchas
- WordPress API URL is public (no auth needed)
- Gemini needs `GEMINI_API_KEY` on the server. The frontend never reads it
- The dev proxy (`/wp-api` in `../vite.config.ts`) strips cookies; studioeighty7.com rejects oversized localhost cookie headers with a 400
- WordPress fields with `?` are optional (check existence before use)
- `_embedded` field in WP responses contains featured media
- Use `item.field?.toString()` to safely convert optional types

## Pre-PR Checks
```bash
npm run verify  # From the repository root. Use fixtures for integration checks.
```

## API Details

### WordPress REST API
- Routing: `/wp-api` in development, `https://studioeighty7.com/index.php` in production. Pass the route in the `rest_route` query parameter.
- Endpoints used:
  - `/album?_embed` - Albums with featured media
  - `/track?_embed&per_page=20` - Tracks with featured media
  - `/service?per_page=10` - Services
  - `/media/{id}` - Resolve attachment IDs
- Uses ACF (Advanced Custom Fields) for custom data
- Requires `_embed` param for featured media images

### Google Gemini AI
- SDK: `@google/genai`
- Model: see `../server/hookProviders.ts`
- Use case: Lyric/hook generation for music production
- Error handling: `hookService.ts` throws when the server cannot generate a hook.
