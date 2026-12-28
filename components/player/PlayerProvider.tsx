import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { fetchTracks } from '@/services/wordpressService';
import type { Remote, Track } from '@/types';
import { formatTime } from './formatTime';
import { acceptsEvent } from './media';
import { useRemote } from '../useRemote';

import { initialState, isPlayable, playbackError, reducer, type PlayerState } from './playback';

interface PlayerContextValue extends Omit<PlayerState, 'attempt'> {
  loadStatus: Remote<Track[]>['status'];
  retryTracks: () => void;
  retryPlayback: () => void;
  toggleMotion: () => void;
  playbackError: string | null;
  track: Track | undefined;
  duration: number;
  muted: boolean;
  durations: Record<string, string>;
  select: (index: number) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName));

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { tracks, index, status, attempt, wantsPlay, volume } = state;
  const [remoteTracks, retryTracks] = useRemote(fetchTracks);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [durations, setDurations] = useState<Record<string, string>>({});

  const audioRef = useRef<HTMLAudioElement>(null);
  const failedSource = useRef('');
  const failed = status === 'error';
  const track = tracks[index];

  // Layout effect so the list never paints as "ready" with zero tracks
  useLayoutEffect(() => {
    if (remoteTracks.status === 'ready') dispatch({ type: 'loaded', tracks: remoteTracks.data });
  }, [remoteTracks]);

  // Read every track's length in the background so the list shows real times
  useEffect(() => {
    const probes = tracks
      .filter(isPlayable)
      .map((t) => {
        const probe = new Audio();
        probe.preload = 'metadata';
        probe.onloadedmetadata = () =>
          setDurations((prev) => ({ ...prev, [t.id]: formatTime(probe.duration) }));
        probe.src = t.audioUrl;
        return probe;
      });
    return () => {
      probes.forEach((probe) => {
        probe.onloadedmetadata = null;
        probe.removeAttribute('src');
      });
    };
  }, [tracks]);

  useLayoutEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!wantsPlay) {
      failedSource.current = failed ? audio.src : '';
      audio.pause();
      return;
    }
    if (failedSource.current === audio.src) audio.load();
    failedSource.current = '';
    if (audio.ended) audio.currentTime = 0;
    audio.play().then(
      () => {
        if (acceptsEvent(audio, 'playing')) dispatch({ type: 'playing', attempt });
      },
      () => dispatch({ type: 'failed', attempt })
    );
    // Buffering and confirmation change status within the same play attempt.
  }, [attempt, wantsPlay, failed]);

  useEffect(() => {
    setDuration(0);
  }, [track?.id]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (status === 'idle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || isTypingTarget(e.target)) return;
      e.preventDefault();
      dispatch({ type: 'toggle' });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status]);

  const select = useCallback((i: number) => dispatch({ type: 'select', index: i }), []);
  const toggle = useCallback(() => dispatch({ type: 'toggle' }), []);
  const retryPlayback = useCallback(() => dispatch({ type: 'retryPlayback' }), []);
  const toggleMotion = useCallback(() => dispatch({ type: 'toggleMotion' }), []);
  const next = useCallback(() => dispatch({ type: 'next' }), []);
  const prev = useCallback(() => dispatch({ type: 'prev' }), []);

  const seek = useCallback((time: number) => {
    if (!Number.isFinite(time)) return;
    dispatch({ type: 'time', seconds: time });
    if (audioRef.current) audioRef.current.currentTime = time;
  }, []);

  const setVolume = useCallback((value: number) => {
    if (!Number.isFinite(value)) return;
    dispatch({ type: 'volume', value });
    if (value > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((prevMuted) => !prevMuted), []);

  const value = useMemo<PlayerContextValue>(
    () => ({
      tracks,
      loadStatus: remoteTracks.status,
      retryTracks,
      retryPlayback,
      toggleMotion,
      motionEnabled: state.motionEnabled,
      wantsPlay,
      playbackError: playbackError(status),
      index,
      track,
      status,
      currentTime: state.currentTime,
      duration,
      volume,
      muted,
      durations,
      select,
      toggle,
      next,
      prev,
      seek,
      setVolume,
      toggleMute,
    }),
    [
      state,
      remoteTracks.status,
      retryTracks,
      retryPlayback,
      toggleMotion,
      track,
      duration,
      muted,
      durations,
      select,
      toggle,
      next,
      prev,
      seek,
      setVolume,
      toggleMute,
    ]
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        src={track?.audioUrl.trim() || undefined}
        preload="metadata"
        onTimeUpdate={({ currentTarget: audio }) => {
          if (audio.currentSrc === audio.src && !audio.ended) dispatch({ type: 'time', seconds: audio.currentTime });
        }}
        onLoadedMetadata={({ currentTarget: audio }) => {
          if (audio.currentSrc === audio.src && Number.isFinite(audio.duration)) setDuration(audio.duration);
        }}
        onPause={({ currentTarget: audio }) => {
          if (wantsPlay && acceptsEvent(audio, 'pause')) dispatch({ type: 'paused', attempt });
        }}
        onPlay={({ currentTarget: audio, isTrusted }) => {
          // A fresh browser play command can resume a paused session. A late
          // playing event alone must never undo cancellation.
          if (isTrusted && status === 'paused' && acceptsEvent(audio, 'play')) toggle();
        }}
        onPlaying={({ currentTarget: audio }) => {
          if (!wantsPlay) audio.pause();
          else if (acceptsEvent(audio, 'playing')) dispatch({ type: 'playing', attempt });
        }}
        onWaiting={({ currentTarget: audio }) => {
          if (acceptsEvent(audio, 'waiting')) dispatch({ type: 'waiting', attempt });
        }}
        onError={({ currentTarget: audio }) => {
          if (acceptsEvent(audio, 'error')) dispatch({ type: 'failed', attempt });
        }}
        onEnded={({ currentTarget: audio }) => {
          if (acceptsEvent(audio, 'ended')) dispatch({ type: 'ended', attempt });
        }}
      />
    </PlayerContext.Provider>
  );
};

export const usePlayer = (): PlayerContextValue => {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used inside PlayerProvider');
  return context;
};
