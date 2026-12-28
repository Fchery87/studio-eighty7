import React, { useEffect, useRef, useState } from 'react';
import { formatTime } from './player/formatTime';
import PlaybackButton from './player/PlaybackButton';
import { isPlayable } from './player/playback';
import { usePlayer } from './player/PlayerProvider';

const bars = [8, 15, 25, 16, 36, 54, 29, 68, 92, 63, 48, 80, 57, 30, 43, 21, 12, 24, 34, 28, 62, 84, 55, 96, 75, 42, 69, 34, 24, 45, 28, 16];

const Hero: React.FC = () => {
  const { track, loadStatus, status, playbackError, motionEnabled, toggleMotion, currentTime } = usePlayer();
  const vinyl = useRef<HTMLDivElement>(null);
  const waveform = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setVisible(!document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    // On stacked layouts the waveform can leave the viewport before the record.
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.toggleAttribute('data-in-view', entry.intersectionRatio >= 0.001);
    }, { threshold: 0.001 });
    observer.observe(vinyl.current);
    observer.observe(waveform.current);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);
  const message = loadStatus === 'loading' ? 'Loading tracks…'
    : loadStatus === 'error' ? 'Couldn’t load tracks. Try again.'
    : !isPlayable(track) ? 'No playable tracks available.'
    : status === 'idle' ? track.title
    : `${status === 'loading' ? 'Loading' : status === 'playing' ? 'Playing' : 'Paused'}: ${track.title}`;

  return (
    <section
      data-motion={status === 'playing' && visible && motionEnabled}
      className="mx-auto flex min-h-[calc(100svh-64px)] w-[88%] max-w-[1280px] items-center justify-between gap-[3vw] py-12 max-[821px]:flex-col max-[821px]:justify-center max-[821px]:gap-8 max-[821px]:py-8"
    >
      <div className="w-full min-w-0 max-[821px]:max-w-[34rem]">
        <p className="flex items-center gap-3 text-xs font-bold tracking-[.14em] text-amber uppercase">
          Side A <span className="h-px w-9 bg-amber" /> Studio sessions
        </p>
        <h1 className="sleeve-title display my-6">
          Records made right here<span className="text-amber">.</span>
        </h1>
        <p className="max-w-[42ch]">
          Production, mixing and mastering for hip-hop, trap, R&B, kompa and afro artists.
        </p>
        <div className="mt-7 flex flex-wrap gap-3 text-base font-bold">
          <PlaybackButton placement="hero" />
          <a
            href="#book"
            className="inline-flex items-center rounded-full border border-bone px-5 py-3 hover:underline"
          >
            Book a session
          </a>
        </div>
        <div aria-hidden="true" ref={waveform} className="waveform mt-7 flex h-10 items-center gap-[2px] text-dust">
          {[...bars, ...bars.slice().reverse()].map((height, i) => (
            <i key={i} className="flex-1 bg-current" style={{ height: `${height}%`, animationDelay: `${(i * 137) % 650}ms` }} />
          ))}
        </div>
        <div className="mt-1 flex items-center gap-3 text-base">
          <span className="data text-amber" role="timer" aria-label="Elapsed time">{formatTime(currentTime)}</span>
          <div className="min-w-0 flex-1 break-words">
            <p role="status">{!playbackError && message}</p>
            <p role="alert" className="text-amber">{playbackError && `This track couldn’t play. Try again. ${track.title}`}</p>
          </div>
          <button type="button" className="min-h-11 shrink-0 text-xs font-bold text-dust hover:underline" aria-pressed={motionEnabled} onClick={toggleMotion}>
            Motion <span aria-hidden="true">{motionEnabled ? 'on' : 'off'}</span>
          </button>
        </div>
      </div>
      <div aria-hidden="true" ref={vinyl} className="vinyl grid aspect-square w-[min(43vw,626px)] shrink-0 place-items-center rounded-full max-[821px]:w-[min(65vw,340px)]">
        <svg viewBox="0 0 200 200" className="w-2/5 rounded-full bg-amber fill-walnut text-center font-black">
          <circle cx="100" cy="100" r="93" fill="none" className="stroke-walnut" />
          <path id="imprint" d="M 21 100 A 79 79 0 0 1 179 100" fill="none" />
          <text fontSize="12" letterSpacing="3" textAnchor="middle">
            <textPath href="#imprint" startOffset="50%">STUDIO EIGHTY7</textPath>
          </text>
          <text x="94" y="139" fontSize="110" letterSpacing="-12" textAnchor="middle">87</text>
          <circle cx="100" cy="100" r="5" className="fill-bone stroke-walnut" />
          <text x="100" y="171" fontSize="11" letterSpacing="2" textAnchor="middle">SIDE A</text>
        </svg>
      </div>
    </section>
  );
};

export default Hero;
