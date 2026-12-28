import React, { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import type { ContactPayload, Service } from '@/types';
import { submitEnquiry } from '@/services/contactService';

// The production CSP forbids eval; zod's JIT probe would trip it
z.config({ jitless: true });

// Client-side validation schema matching server
const ContactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be 100 characters or less')
    .refine((value) => !/[\r\n<>]/.test(value), 'Name contains invalid characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(255, 'Email is too long')
    .email('Please provide a valid email address')
    .refine((value) => !/[\r\n<>]/.test(value), 'Please provide a valid email address'),
  message: z
    .string()
    .transform((value) => value.replace(/\r\n?/g, '\n').trim())
    .refine((value) => value.length >= 10, 'Message must be at least 10 characters')
    .refine((value) => value.length <= 1000, 'Message must be 1000 characters or less'),
});

type FormData = z.infer<typeof ContactSchema>;
type FormErrors = Partial<Record<keyof FormData, string>>;

interface ContactProps {
  services: Service[] | null;
  selectedService: string | null;
  serviceFocusRequest: number;
  onSelectService: (title: string | null) => void;
  onSendingChange?: (sending: boolean) => void;
}

const OTHER_SERVICE = 'Something else';

const Contact: React.FC<ContactProps> = ({
  services,
  selectedService,
  serviceFocusRequest,
  onSelectService,
  onSendingChange,
}) => {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const checkedService = useRef<HTMLInputElement>(null);
  const handledFocusRequest = useRef(0);
  const submitting = useRef(false);

  // Only service rows request focus, including when the same title is chosen again.
  useEffect(() => {
    if (serviceFocusRequest === handledFocusRequest.current) return;
    if (isSubmitted) {
      // Wait until the form replaces the confirmation before consuming the request.
      setIsSubmitted(false);
      return;
    }
    handledFocusRequest.current = serviceFocusRequest;
    const radio = checkedService.current;
    radio?.focus({ preventScroll: true });
    radio?.labels?.[0]?.scrollIntoView({ block: 'center' });
  }, [serviceFocusRequest, isSubmitted]);

  const change = (field: keyof FormData, value: string) => {
    if (submitting.current) return;
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
    if (submitError) setSubmitError(null);
  };

  const handleInputChange = (field: keyof FormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => change(field, e.target.value);

  const validateForm = (): boolean => {
    try {
      ContactSchema.parse(formData);
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: FormErrors = {};
        error.issues.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as keyof FormData] = err.message;
          }
        });
        setErrors(fieldErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current || isSubmitted || !validateForm()) return;
    submitting.current = true;
    setIsSubmitting(true);
    onSendingChange?.(true);
    setSubmitError(null);
    try {
      const validated = ContactSchema.parse(formData);
      const payload: ContactPayload = { name: validated.name, email: validated.email, message: validated.message,
        ...(selectedService ? { service: selectedService } : {}) };
      const result = await submitEnquiry(payload);
      if (result.kind === 'accepted') {
        setIsSubmitted(true);
        setFormData({ name: '', email: '', message: '' });
        onSelectService(null);
      } else if (result.kind === 'invalid') {
        setErrors({ [result.field]: result.message });
      } else {
        setSubmitError(result.message);
      }
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
      onSendingChange?.(false);
    }
  };

  const isFormValid = formData.name.trim().length >= 2 && formData.email.trim().length > 0 && formData.message.trim().length >= 10;
  const options = [...new Set([...(services ?? []).map((service) => service.title), OTHER_SERVICE])];

  const fieldClass = (field: keyof FormData) =>
    `w-full rounded-md border bg-walnut px-4 py-3 text-bone placeholder:text-dust ${
      errors[field] ? 'border-amber' : 'border-line'
    }`;

  return (
    <section id="book" className="py-20 md:py-28">
      <div className="mx-auto max-w-[1200px] px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
        <div>
          <h2 className="display text-4xl md:text-6xl mb-8">Book a session</h2>
          <p className="text-dust max-w-[40ch] mb-8">
            Tell us what you are working on and we will reply within 24 hours.
          </p>
          <ul className="space-y-2">
            <li>
              <a href="mailto:info@studioeighty7.com" className="text-amber hover:underline">
                info@studioeighty7.com
              </a>
            </li>
            <li>
              <a
                href="https://www.instagram.com/studioeighty7/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber hover:underline"
              >
                @studioeighty7 on Instagram
              </a>
            </li>
          </ul>
        </div>

        <div className="rounded-xl bg-panel p-6 md:p-8">
          {isSubmitted ? (
            <div className="py-8">
              <h3 className="display text-4xl mb-4">Enquiry received</h3>
              <p role="status" className="text-dust mb-6">We received your enquiry and will reply within 24 hours. This is not yet a confirmed booking.</p>
              <button
                type="button"
                onClick={() => setIsSubmitted(false)}
                className="rounded-md border border-bone px-5 py-2 font-semibold"
              >
                Send another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {submitError && (
                <div role="alert" className="rounded-md border border-amber p-4">
                  <p>{submitError}</p>
                  <a href="mailto:info@studioeighty7.com" className="mt-2 inline-block text-amber underline">Email the studio directly</a>
                </div>
              )}

              <fieldset disabled={isSubmitting} className="min-w-0">
                <legend className="mb-2 text-sm text-dust">What do you need?</legend>
                <div className="flex flex-wrap gap-2">
                  {options.map((option) => (
                    <label key={option} className="relative min-w-0">
                      <input
                        ref={selectedService === option ? checkedService : null}
                        type="radio"
                        name="service"
                        value={option}
                        checked={selectedService === option}
                        onChange={() => onSelectService(option)}
                        className="peer sr-only"
                      />
                      <span className="flex min-h-11 items-center cursor-pointer rounded-3xl border border-dust px-4 py-2 text-sm wrap-anywhere peer-checked:border-bone peer-checked:bg-bone peer-checked:text-walnut peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-amber">
                        {option}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="name" className="mb-2 block text-sm text-dust">
                  Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleInputChange('name')}
                  disabled={isSubmitting}
                  required
                  maxLength={100}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  className={fieldClass('name')}
                />
                {errors.name && (
                  <p id="name-error" className="mt-2 text-sm text-amber">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm text-dust">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleInputChange('email')}
                  disabled={isSubmitting}
                  required
                  maxLength={255}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={fieldClass('email')}
                />
                {errors.email && (
                  <p id="email-error" className="mt-2 text-sm text-amber">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="message" className="mb-2 block text-sm text-dust">
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange('message')}
                  disabled={isSubmitting}
                  required
                  rows={4}
                  maxLength={1000}
                  aria-invalid={!!errors.message}
                  aria-describedby={errors.message ? 'message-error' : undefined}
                  className={`${fieldClass('message')} resize-y`}
                />
                <div className="mt-2 flex justify-between gap-4 text-sm">
                  {errors.message && (
                    <p id="message-error" className="text-amber">
                      {errors.message}
                    </p>
                  )}
                  <p className="data ml-auto text-dust">{formData.message.length}/1000</p>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !isFormValid}
                className="w-full rounded-md bg-rec px-6 py-3 font-semibold text-bone disabled:opacity-50"
              >
                {isSubmitting ? 'Sending enquiry…' : 'Send request'}
              </button>
              {isSubmitting && <p role="status" className="text-dust">Sending your enquiry. Keep this page open until it finishes.</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default Contact;
