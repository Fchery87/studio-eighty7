import type { Track } from '@/types';

export interface PlayerState {
  tracks: Track[];
  index: number;
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'error';
  attempt: number;
  wantsPlay: boolean;
  currentTime: number;
  volume: number;
  motionEnabled: boolean;
}

export const initialState: PlayerState = {
  tracks: [], index: 0, status: 'idle', attempt: 0, wantsPlay: false,
  currentTime: 0, volume: 0.8, motionEnabled: true,
};

type PlayerAction =
  | { type: 'loaded'; tracks: Track[] }
  | { type: 'select'; index: number }
  | { type: 'toggle' | 'retryPlayback' | 'next' | 'prev' }
  | { type: 'toggleMotion' }
  | { type: 'volume'; value: number }
  | { type: 'time'; seconds: number }
  | { type: 'playing' | 'paused' | 'waiting' | 'failed' | 'ended'; attempt: number };

export const isPlayable = (track: Track | undefined) => Boolean(track?.audioUrl.trim());

export const playbackError = (status: PlayerState['status']) =>
  status === 'error' ? 'Playback failed. Retry this track.' : null;

const start = (state: PlayerState, index = state.index): PlayerState => ({
  ...state, index, attempt: state.attempt + 1, wantsPlay: true, status: 'loading',
  currentTime: index === state.index ? state.currentTime : 0,
});

export const reducer = (state: PlayerState, action: PlayerAction): PlayerState => {
  if ('attempt' in action && (!state.wantsPlay || action.attempt !== state.attempt)) return state;
  switch (action.type) {
    case 'loaded':
      return {
        ...state, tracks: action.tracks, index: Math.max(0, action.tracks.findIndex(isPlayable)),
        attempt: state.attempt + 1, wantsPlay: false, status: 'idle', currentTime: 0,
      };
    case 'select':
      return Number.isInteger(action.index) && isPlayable(state.tracks[action.index])
        ? start(state, action.index) : state;
    case 'next':
    case 'prev': {
      const direction = action.type === 'next' ? 1 : -1;
      const count = state.tracks.length;
      for (let step = 1; step <= count; step++) {
        const index = (state.index + direction * step + count) % count;
        if (isPlayable(state.tracks[index])) return start(state, index);
      }
      return state;
    }
    case 'retryPlayback':
      return state.status === 'error' ? start(state) : state;
    case 'paused':
    case 'toggle':
      if (!isPlayable(state.tracks[state.index])) return state;
      return state.wantsPlay
        ? { ...state, attempt: state.attempt + 1, wantsPlay: false, status: 'paused' }
        : start(state);
    case 'time':
      return Number.isFinite(action.seconds) ? { ...state, currentTime: action.seconds } : state;
    case 'volume':
      return Number.isFinite(action.value)
        ? { ...state, volume: Math.max(0, Math.min(1, action.value)) } : state;
    case 'toggleMotion':
      return { ...state, motionEnabled: !state.motionEnabled };
    case 'ended': {
      const next = state.tracks.findIndex((track, i) => i > state.index && isPlayable(track));
      return next === -1
        ? { ...state, wantsPlay: false, status: 'paused', currentTime: 0 }
        : start(state, next);
    }
    case 'waiting':
      return { ...state, status: 'loading' };
    case 'playing':
      return { ...state, status: 'playing' };
    case 'failed':
      return { ...state, status: 'error', wantsPlay: false };
  }
};
