import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Remote, Service } from '@/types';
import LoadError from './LoadError';

interface ServicesProps {
  services: Remote<Service[]>;
  onRetry: () => void;
  onBook: (title: string) => void;
  disabled?: boolean;
}

const Services: React.FC<ServicesProps> = ({ services, onRetry, onBook, disabled }) => {
  return (
    <section id="services" className="py-20 md:py-28">
      <div className="mx-auto w-[88%] max-w-[1280px]">
        <h2 className="display text-4xl md:text-6xl mb-12">Services</h2>

        {services.status !== 'ready' || !services.data.length ? (
          <div className="space-y-4">
            {services.status === 'error' ? (
              <LoadError what="services" onRetry={onRetry} />
            ) : (
              <p role="status" className="text-dust">
                {services.status === 'loading' ? 'Loading services…' : 'No services listed right now.'}
              </p>
            )}
            <a href="#book" className="inline-flex min-h-11 items-center font-bold hover:underline">
              Book a session
            </a>
          </div>
        ) : (
          <ul className="grid border-t-2 border-bone min-[821px]:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))]">
            {services.data.map((service) => (
              <li key={service.id} className="min-w-0 border-b border-line">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onBook(service.title)}
                  aria-label={`Book ${service.title}`}
                  className="group flex h-full w-full items-start justify-between gap-4 px-2 py-5 text-left hover:bg-panel"
                >
                  <span className="min-w-0 wrap-anywhere">
                    <span className="block text-[clamp(21px,2.8vw,40px)] font-bold leading-tight tracking-tight group-hover:underline">
                      {service.title}
                    </span>
                    {service.description && <span className="mt-2 block text-dust">{service.description}</span>}
                  </span>
                  <ArrowUpRight size={26} aria-hidden="true" className="shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default Services;
