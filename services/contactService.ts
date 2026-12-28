import type { ContactPayload } from '@/types';

export type ContactResult =
  | { kind: 'accepted'; message: string }
  | { kind: 'invalid'; field: keyof ContactPayload; message: string }
  | { kind: 'failed'; message: string; uncertain: boolean };

const FALLBACK = 'Your message wasn’t sent. Try again or email info@studioeighty7.com.';
const UNCONFIRMED = 'We couldn’t confirm delivery. Check your inbox before resending, or email info@studioeighty7.com.';
const messages: Record<string, string> = {
  name: 'Enter your name (2–100 characters).',
  email: 'Enter a valid email address.',
  message: 'Enter a message between 10 and 1000 characters.',
  service: 'Service must be 100 characters or less.',
};

export const submitEnquiry = async (
  payload: ContactPayload,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<ContactResult> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 25000);
  try {
    const response = await (options.fetchImpl ?? fetch)('/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload), signal: controller.signal,
    });
    let data: { success?: unknown; field?: unknown; uncertain?: unknown };
    try { data = await response.json(); } catch { data = {}; }
    if (response.status === 200 && data.success === true) {
      return { kind: 'accepted', message: 'Enquiry received' };
    }
    if (response.status === 400 && typeof data.field === 'string' && Object.hasOwn(messages, data.field)) {
      return { kind: 'invalid', field: data.field as keyof ContactPayload, message: messages[data.field] };
    }
    if (response.status === 429) {
      return { kind: 'failed', uncertain: false,
        message: 'You can only send 3 messages per hour. Please try again later or email info@studioeighty7.com.' };
    }
    if (response.status === 503) {
      return { kind: 'failed', uncertain: false,
        message: 'Booking is temporarily unavailable. Please email info@studioeighty7.com.' };
    }
    const definite = [400, 401, 403, 404, 405, 409, 413, 422].includes(response.status);
    const uncertain = !definite && (response.status !== 502 || data.uncertain !== false);
    return { kind: 'failed', uncertain, message: uncertain ? UNCONFIRMED : FALLBACK };
  } catch {
    return { kind: 'failed', uncertain: true, message: UNCONFIRMED };
  } finally {
    clearTimeout(timer);
  }
};
