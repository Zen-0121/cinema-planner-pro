import type { Movie } from '../types';
import { getDaysRemaining } from '../utils';

const CATEGORY_BADGE: Record<Movie['category'], string> = {
  '新作': 'bg-blue-600 text-white',
  'リバイバル': 'bg-purple-600 text-white',
  '午前十時の映画祭': 'bg-amber-500 text-black',
};

type Props = {
  movie: Movie;
  onView: (movie: Movie) => void;
};

export default function MovieCard({ movie, onView }: Props) {
  const days = movie.isUndecided ? null : getDaysRemaining(movie.releaseDate);

  return (
    <div
      className="group bg-app-card rounded-xl border border-app-border hover:border-amber-400 transition-colors duration-200 overflow-hidden flex flex-col cursor-pointer"
      onClick={() => onView(movie)}
    >
      {/* Poster area */}
      <div className="relative overflow-hidden" style={{ aspectRatio: '2/3' }}>
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-500 text-sm">
            <span className="text-center px-2">ポスターなし</span>
          </div>
        )}

        {/* Category badge */}
        <span className={`absolute top-2 left-2 text-xs font-bold px-2 py-0.5 rounded-full ${CATEGORY_BADGE[movie.category]}`}>
          {movie.category}
        </span>

        {/* Countdown badge */}
        {days !== null && days >= 0 && (
          <span className="absolute bottom-2 right-2 bg-black/70 text-amber-400 text-xs font-bold px-2 py-1 rounded-lg">
            あと{days}日
          </span>
        )}
      </div>

      {/* Title */}
      <div className="p-3">
        <h3 className="text-sm font-semibold text-gray-100 line-clamp-2 leading-snug">
          {movie.title}
        </h3>
      </div>
    </div>
  );
}
