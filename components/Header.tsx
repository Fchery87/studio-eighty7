import React, { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import PlaybackButton from './player/PlaybackButton';
import type { Section } from '@/types';
import { usePlayer } from './player/PlayerProvider';

interface HeaderProps {
  sections: readonly Section[];
}

const Header: React.FC<HeaderProps> = ({ sections }) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { track, status, currentTime, duration } = usePlayer();
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActiveId(visible.target.id);
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );
    sections.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeMenu = () => setMenuOpen(false);
    desktop.addEventListener('change', closeMenu);
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      desktop.removeEventListener('change', closeMenu);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const selected = track && status !== 'idle';

  return (
    <>
      <header
        className={`sticky top-0 z-50 h-16 border-b bg-walnut ${
          scrolled ? 'border-line' : 'border-transparent'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1200px] items-center gap-3 px-4 sm:px-6 xl:gap-6">
          <a href="#" aria-label="Studio Eighty7" onClick={() => setMenuOpen(false)} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-3">
            <span className="data flex size-8 items-center justify-center rounded-full bg-rec text-sm text-bone">
              87
            </span>
            <span className={`display text-base ${selected ? 'hidden sm:inline' : ''}`}>Studio Eighty7</span>
          </a>

          <nav aria-label="Sections" className="hidden lg:flex items-center gap-4 xl:gap-6 ml-auto whitespace-nowrap">
            {sections.filter(({ id }) => id !== 'book').map(({ id, label }) => {
              const active = id === activeId;
              return (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={active ? 'true' : undefined}
                  className={`flex min-h-11 min-w-11 items-center justify-center text-sm border-b-2 hover:underline ${
                    active ? 'border-amber text-bone' : 'border-transparent text-dust hover:text-bone'
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </nav>

          {selected && (
            <div className="ml-auto flex min-w-0 flex-1 items-center gap-3 sm:max-w-64 lg:ml-0 lg:max-w-52">
              <PlaybackButton placement="header" />
              <a href="#listen" title={track.title} onClick={() => setMenuOpen(false)} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-1 text-sm hover:underline">
                <span className="truncate">{track.title}</span>
                <div aria-hidden="true" className="h-0.5 bg-line">
                  <div className="h-full bg-amber" style={{ width: `${progress}%` }} />
                </div>
              </a>
            </div>
          )}

          <a
            href="#book"
            className="hidden lg:inline-flex min-h-11 shrink-0 items-center rounded-full bg-rec px-4 py-2 text-sm font-semibold text-bone hover:underline"
          >
            Book a session
          </a>

          <div className="ml-auto shrink-0 lg:hidden">
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex size-11 items-center justify-center"
            >
              {menuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          id="mobile-menu"
          onBlur={(event) => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== menuButtonRef.current) {
              setMenuOpen(false);
            }
          }}
          className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-walnut px-6 py-8 lg:hidden"
        >
          <nav aria-label="Sections" className="flex flex-col gap-6">
            {sections.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={id === activeId ? 'true' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`display min-h-11 text-4xl hover:underline ${id === activeId ? 'text-bone' : 'text-dust'}`}
              >
                {label}
              </a>
            ))}
          </nav>
          <a
            href="#book"
            onClick={() => setMenuOpen(false)}
            className="mt-10 inline-flex rounded-md bg-rec px-6 py-3 font-semibold text-bone"
          >
            Book a session
          </a>
        </div>
      )}
    </>
  );
};

export default Header;
