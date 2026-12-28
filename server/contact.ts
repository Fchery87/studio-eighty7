import { z } from 'zod';

export const ContactRequestSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name must be 100 characters or less')
    .refine((value) => !/[\r\n<>]/.test(value), 'Name contains invalid characters'),
  email: z.string().trim().toLowerCase().max(255, 'Email is too long').email('Please provide a valid email address')
    .refine((value) => !/[\r\n<>]/.test(value), 'Please provide a valid email address'),
  message: z.string().transform((value) => value.replace(/\r\n?/g, '\n').trim())
    .refine((value) => value.length >= 10, 'Message must be at least 10 characters')
    .refine((value) => value.length <= 1000, 'Message must be 1000 characters or less'),
  service: z.string().trim().max(100, 'Service must be 100 characters or less')
    .refine((value) => !/[\r\n]/.test(value), 'Service contains invalid characters').optional(),
});

export type Enquiry = z.infer<typeof ContactRequestSchema>;
export type SendEnquiry = (enquiry: Enquiry) => Promise<void>;
