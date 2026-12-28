import React from 'react';
import PlaybackButton from './player/PlaybackButton';
import { isPlayable } from './player/playback';
import { usePlayer } from './player/PlayerProvider';

const PHOTO = 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&q=70';

const Hero: React.FC = () => {
  const { track, loadStatus, status, playbackError } = usePlayer();
  const message = loadStatus === 'loading' ? 'Loading tracks…'
    : loadStatus === 'error' ? 'Couldn’t load tracks. Try again.'
    : !isPlayable(track) ? 'No playable tracks available.'
    : status === 'idle' ? track.title
    : `${status === 'loading' ? 'Loading' : status === 'playing' ? 'Playing' : 'Paused'}: ${track.title}`;

  return (
    <section className="relative isolate flex min-h-[calc(100svh-64px)] max-h-[860px] items-end overflow-hidden">
      <img
        src={`${PHOTO}&w=1600`}
        srcSet={`${PHOTO}&w=800 800w, ${PHOTO}&w=1600 1600w, ${PHOTO}&w=2400 2400w`}
        sizes="100vw"
        alt="Recording studio control room with guitars on the wall"
        fetchPriority="high"
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_center]"
      />
      {/* Keeps the copy legible over the brightest parts of the photo */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-walnut from-25% via-walnut/80 via-55% to-walnut/10 md:bg-gradient-to-r md:from-walnut md:from-0% md:via-walnut/70 md:via-45% md:to-transparent"
      />

      <div className="mx-auto w-full max-w-[1200px] px-6 pb-16 pt-40 md:pb-24">
        <h1 className="display max-w-[14ch] text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.95] text-bone">
          Records made right here.
        </h1>
        <p className="mt-6 max-w-[38ch] text-lg text-bone/80">
          Production, mixing and mastering for hip-hop, trap, R&B, kompa and afro artists.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PlaybackButton placement="hero" />
          <a
            href="#book"
            className="inline-flex items-center rounded-md border border-bone bg-walnut/40 px-6 py-3 font-semibold text-bone backdrop-blur-sm"
          >
            Book a session
          </a>
        </div>
        <div className="mt-3 w-fit max-w-full break-words rounded bg-walnut px-2 text-amber">
          <p role="status">{!playbackError && message}</p>
          <p role="alert">{playbackError && `This track couldn’t play. Try again. ${track.title}`}</p>
        </div>
      </div>
    </section>
  );
};

export default Hero;
