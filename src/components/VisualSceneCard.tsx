import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { VocabItem } from '../data/vocabData';
import { getVisualScene } from '../data/visualScenes';
import {
  clearPhotoCacheForItem,
  fetchVocabPhoto,
  getCachedVocabPhoto,
  isVisualQuizFriendly,
} from '../utils/wikiImage';

interface VisualSceneCardProps {
  item: VocabItem;
  size?: 'sm' | 'md' | 'lg';
  showHint?: boolean;
  className?: string;
}

type LoadStatus = 'loading' | 'ready' | 'empty';

export const VisualSceneCard: React.FC<VisualSceneCardProps> = ({
  item,
  size = 'lg',
  showHint = true,
  className = '',
}) => {
  const scene = getVisualScene(item);
  const canFetch = isVisualQuizFriendly(item);

  const [photoUrl, setPhotoUrl] = useState<string | null>(() => {
    if (!canFetch) return null;
    const cached = getCachedVocabPhoto(item);
    return typeof cached === 'string' ? cached : null;
  });
  const [status, setStatus] = useState<LoadStatus>(() => {
    if (!canFetch) return 'empty';
    const cached = getCachedVocabPhoto(item);
    if (typeof cached === 'string') return 'ready';
    if (cached === null) return 'empty';
    return 'loading';
  });

  const loadPhoto = useCallback(
    (forceRetry = false) => {
      if (!canFetch) {
        setPhotoUrl(null);
        setStatus('empty');
        return () => {};
      }
      if (forceRetry) {
        clearPhotoCacheForItem(item);
      } else {
        const cached = getCachedVocabPhoto(item);
        if (typeof cached === 'string') {
          setPhotoUrl(cached);
          setStatus('ready');
          return () => {};
        }
        if (cached === null) {
          setPhotoUrl(null);
          setStatus('empty');
          return () => {};
        }
      }

      let active = true;
      setStatus('loading');
      setPhotoUrl(null);

      fetchVocabPhoto(item).then((url) => {
        if (!active) return;
        if (url) {
          setPhotoUrl(url);
          setStatus('ready');
        } else {
          setPhotoUrl(null);
          setStatus('empty');
        }
      });

      return () => {
        active = false;
      };
    },
    [canFetch, item]
  );

  useEffect(() => {
    return loadPhoto(false);
  }, [loadPhoto]);

  const dimensions =
    size === 'sm'
      ? 'h-28 rounded-xl'
      : size === 'md'
        ? 'h-40 rounded-2xl'
        : 'h-56 sm:h-64 rounded-2xl';

  return (
    <div
      className={`relative overflow-hidden border-2 border-slate-200 bg-slate-100 flex flex-col items-center justify-center select-none ${dimensions} ${className}`}
    >
      {status === 'ready' && photoUrl ? (
        <>
          <img
            src={photoUrl}
            alt="イメージ写真"
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            onError={() => {
              setPhotoUrl(null);
              setStatus('empty');
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />
          {showHint && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent px-3 pb-2.5 pt-6 text-center">
              <span className={`${size === 'sm' ? 'text-[11px]' : 'text-xs'} font-bold text-white drop-shadow-sm`}>
                {scene.label}
                {scene.badge ? (
                  <>
                    <span className="mx-1.5 text-white/60" aria-hidden="true">·</span>
                    <span className="text-white/90">{scene.badge}</span>
                  </>
                ) : null}
              </span>
            </div>
          )}
        </>
      ) : status === 'loading' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500 animate-pulse">
          <Loader2 className={`${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} animate-spin text-sky-600`} />
          <span className="text-[11px] font-bold">関連写真を取得中...</span>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1.5 px-4 text-center text-slate-500">
          <span className={`${size === 'sm' ? 'text-xs' : 'text-sm'} font-bold text-slate-600`}>
            {canFetch ? '関連写真が見つかりません' : 'ヒントで推測しよう'}
          </span>
          {showHint && (
            <span className="text-[11px] font-medium text-slate-500">
              {scene.label}
              {scene.badge ? ` · ${scene.badge}` : ''}
            </span>
          )}
          {canFetch && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                loadPhoto(true);
              }}
              className="mt-1 inline-flex items-center gap-1 rounded-lg border-2 border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              再読み込み
            </button>
          )}
        </div>
      )}
    </div>
  );
};
