import type { Movie } from '../types';
import { getDaysRemaining, getTrailerSearchUrl, downloadCalendarEvent } from '../utils';

const CATEGORY_BADGE: Record<Movie['category'], string> = {
  '新作': 'bg-blue-600 text-white',
  'リバイバル': 'bg-purple-600 text-white',
  '午前十時の映画祭': 'bg-amber-500 text-black',
};

type Props = {
  movie: Movie;
  onEdit: (movie: Movie) => void;
  onDelete: (id: number) => void;
  onClose: () => void;
};

export default function MovieDetailModal({ movie, onEdit, onDelete, onClose }: Props) {
  const days = movie.isUndecided ? null : getDaysRemaining(movie.releaseDate);

  const handleDelete = () => {
    if (window.confirm(`「${movie.title}」を削除しますか？`)) {
      onDelete(movie.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-app-card border border-app-border rounded-2xl w-full max-w-sm max-h-[92vh] overflow-y-auto">

        {/* Poster */}
        <div className="relative w-full" style={{ aspectRatio: '2/3' }}>
          {movie.posterUrl ? (
            <img
              src={movie.posterUrl}
              alt={movie.title}
              className="w-full h-full object-cover rounded-t-2xl"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-500 rounded-t-2xl">
              ポスターなし
            </div>
          )}

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 bg-black/60 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg leading-none hover:bg-black/80 transition-colors"
          >
            ×
          </button>

          {/* Category badge */}
          <span className={`absolute top-3 left-3 text-xs font-bold px-2 py-1 rounded-full ${CATEGORY_BADGE[movie.category]}`}>
            {movie.category}
          </span>

          {/* Countdown */}
          {days !== null && days >= 0 && (
            <span className="absolute bottom-3 right-3 bg-black/70 text-amber-400 text-sm font-bold px-3 py-1 rounded-xl">
              あと{days}日
            </span>
          )}
          {days !== null && days < 0 && (
            <span className="absolute bottom-3 right-3 bg-black/70 text-gray-400 text-sm font-bold px-3 py-1 rounded-xl">
              公開済み
            </span>
          )}
        </div>

        {/* Info */}
        <div className="p-5 flex flex-col gap-3">
          <h2 className="text-xl font-bold text-gray-100 leading-snug">
            {movie.title}
          </h2>

          <p className="text-sm text-gray-400">
            {movie.isUndecided ? '公開日未定' : movie.releaseDate || '—'}
          </p>

          {movie.memo && (
            <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
              {movie.memo}
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-2 mt-2">
            <a
              href={getTrailerSearchUrl(movie.title)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center text-sm font-semibold bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-xl py-2.5 transition-colors"
            >
              ▶ 予告を見る
            </a>
            <button
              onClick={() => { onClose(); onEdit(movie); }}
              className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-xl transition-colors text-sm"
            >
              ✏️
            </button>
            <button
              onClick={handleDelete}
              className="px-4 py-2.5 bg-gray-700 hover:bg-red-900 text-gray-200 rounded-xl transition-colors text-sm"
            >
              🗑
            </button>
          </div>

          {!movie.isUndecided && movie.releaseDate && (
            <button
              onClick={() => downloadCalendarEvent(movie)}
              className="w-full text-sm font-semibold bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-xl py-2.5 transition-colors"
            >
              📅 カレンダーに追加
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
