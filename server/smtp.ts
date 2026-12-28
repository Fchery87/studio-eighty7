import nodemailer from 'nodemailer';
import type { Enquiry, SendEnquiry } from './contact.js';

export class DeliveryError extends Error {
  constructor(readonly uncertain: boolean) {
    super(uncertain ? 'Delivery outcome uncertain' : 'Message rejected');
  }
}

const field = (value: string | undefined, pattern: RegExp): string => {
  if (!value || !pattern.test(value)) throw new Error('Invalid SMTP configuration');
  return value;
};

export function smtpConfig(env: NodeJS.ProcessEnv) {
  const host = field(env.SMTP_HOST, /^[a-z0-9.-]+$/i);
  const port = Number(field(env.SMTP_PORT, /^(465|587)$/));
  const user = field(env.SMTP_USER, /^[^\s\r\n]+$/);
  const pass = field(env.SMTP_PASS, /^.+$/s);
  const from = field(env.SMTP_FROM, /^[^\s\r\n<>@,;]+@[^\s\r\n<>@,;]+$/);
  const to = field(env.SMTP_TO, /^[^\s\r\n<>@,;]+@[^\s\r\n<>@,;]+$/);
  if (/[\r\n]/.test(pass)) throw new Error('Invalid SMTP configuration');
  return { host, port, secure: port === 465, requireTLS: true, forceAuth: true, auth: { user, pass },
    tls: { rejectUnauthorized: true }, connectionTimeout: 10000, greetingTimeout: 8000,
    socketTimeout: 20000, disableFileAccess: true, disableUrlAccess: true, from, to };
}

export function configuredSender(
  env: NodeJS.ProcessEnv,
  create: typeof nodemailer.createTransport = nodemailer.createTransport,
): SendEnquiry {
  const config = smtpConfig(env);
  const transport = create(config);
  return async (enquiry: Enquiry) => {
    const { from, to } = config;
    let info;
    try {
      info = await transport.sendMail({
        from, to, replyTo: enquiry.email, subject: 'Studio booking enquiry',
        text: [ `Name: ${enquiry.name}`, `Email: ${enquiry.email}`,
          ...(enquiry.service ? [`Service: ${enquiry.service}`] : []), '', enquiry.message ].join('\n'),
      });
    } catch (error) {
      // Only a definite 5xx SMTP refusal allows an immediate retry. Rejected
      // authentication, connection loss or timeouts may hide a prior handoff.
      const code = (error as { responseCode?: number }).responseCode;
      throw new DeliveryError(!(code && code >= 500 && code < 600));
    }
    const accepted = info?.accepted?.some((address: unknown) => String(address).toLowerCase() === to.toLowerCase());
    const rejected = info?.rejected?.some((address: unknown) => String(address).toLowerCase() === to.toLowerCase());
    if (!accepted || rejected) throw new DeliveryError(!rejected);
    if (info.rejected?.length) throw new DeliveryError(true);
  };
}
