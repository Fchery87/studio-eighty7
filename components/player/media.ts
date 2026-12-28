type MediaState = Pick<HTMLAudioElement, 'src' | 'currentSrc' | 'paused' | 'ended' | 'error' | 'readyState'>;

export const acceptsEvent = (audio: MediaState, event: 'play' | 'pause' | 'playing' | 'waiting' | 'error' | 'ended') => {
  if (!audio.src || audio.currentSrc !== audio.src) return false;
  if (event === 'error') return Boolean(audio.error);
  if (audio.error) return false;
  if (event === 'ended') return audio.ended;
  if (event === 'pause') return audio.paused && !audio.ended;
  if (audio.paused || audio.ended) return false;
  if (event === 'play') return true;
  // HAVE_FUTURE_DATA is the first readiness level that allows playback to advance.
  return event === 'playing' ? audio.readyState >= 3 : audio.readyState < 3;
};
