import React from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { isPlayable } from './playback';
import { usePlayer } from './PlayerProvider';

const PlaybackButton: React.FC<{ placement: 'hero' | 'header' | 'listen' }> = ({ placement }) => {
  const { status, loadStatus, track, toggle, retryPlayback, retryTracks } = usePlayer();
  const hero = placement === 'hero';
  const listFailed = loadStatus === 'error';
  const retry = listFailed || status === 'error';
  const loading = status === 'loading';
  const playing = status === 'playing';
  const Icon = retry ? RotateCcw : loading ? X : playing ? Pause : Play;
  const label = retry ? 'Retry' : loading ? 'Cancel' : playing ? 'Pause' : 'Play';
  const style = hero ? 'min-w-[clamp(8rem,14vw,11.5rem)] gap-2 px-4 py-3 font-bold hover:underline'
    : placement === 'header' ? 'size-11' : 'size-16';

  return (
    <button
      type="button"
      aria-label={loading ? 'Cancel loading' : listFailed ? 'Retry loading tracks' : label}
      title={loading ? 'Cancel loading' : label}
      onClick={listFailed ? retryTracks : retry ? retryPlayback : toggle}
      disabled={!listFailed && !isPlayable(track)}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-rec text-bone disabled:opacity-50 ${style}`}
    >
      <Icon aria-hidden="true" size={placement === 'listen' ? 28 : 18} />
      {hero && label}
    </button>
  );
};

export default PlaybackButton;
