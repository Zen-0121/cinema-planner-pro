import { useState, useEffect } from 'react';
import type { Movie, Category } from './types';
import { fetchMovies, upsertMovie, deleteMovie } from './utils';
import {
  countOverdue,
  updateAppBadge,
  checkSundayNotification,
  requestNotificationPermission,
} from './notifications';
import MovieCard from './components/MovieCard';
import MovieModal from './components/MovieModal';
import MovieDetailModal from './components/MovieDetailModal';

const CATEGORIES: Category[] = ['新作', 'リバイバル', '午前十時の映画祭'];

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function sortMovies(movies: Movie[]): Movie[] {
  return [...movies].sort((a, b) => {
    if (a.isUndecided && b.isUndecided) return 0;
    if (a.isUndecided) return 1;
    if (b.isUndecided) return -1;
    if (!a.releaseDate && !b.releaseDate) return 0;
    if (!a.releaseDate) return 1;
    if (!b.releaseDate) return -1;
    return a.releaseDate.localeCompare(b.releaseDate);
  });
}

export default function App() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Movie | null>(null);
  const [viewTarget, setViewTarget] = useState<Movie | null>(null);
  const [filterCategory, setFilterCategory] = useState<Category | null>(null);

  const loadMovies = () => {
    setLoading(true);
    setError(null);
    fetchMovies()
      .then(setMovies)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    requestNotificationPermission();
    loadMovies();
  }, []);

  // バッジ & 日曜通知チェック
  useEffect(() => {
    if (loading) return;
    updateAppBadge(countOverdue(movies));
    checkSundayNotification(movies);
  }, [movies, loading]);

  const openAdd = () => { setEditTarget(null); setModalOpen(true); };
  const openEdit = (movie: Movie) => { setViewTarget(null); setEditTarget(movie); setModalOpen(true); };
  const openView = (movie: Movie) => setViewTarget(movie);

  const handleSave = async (movie: Movie) => {
    await upsertMovie(movie);
    setMovies(prev => {
      const exists = prev.find(m => m.id === movie.id);
      return exists ? prev.map(m => m.id === movie.id ? movie : m) : [...prev, movie];
    });
    setModalOpen(false);
  };

  const handleDelete = async (id: number) => {
    await deleteMovie(id);
    setMovies(prev => prev.filter(m => m.id !== id));
    setModalOpen(false);
    setViewTarget(null);
  };

  const filtered = filterCategory ? movies.filter(m => m.category === filterCategory) : movies;
  const today = todayStr();
  const showing = sortMovies(
    filtered.filter(m => !m.isUndecided && m.releaseDate && m.releaseDate <= today)
  );
  const upcoming = sortMovies(
    filtered.filter(m => m.isUndecided || !m.releaseDate || m.releaseDate > today)
  );

  return (
    <div className="min-h-screen bg-app-bg text-gray-100">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-app-bg/90 backdrop-blur border-b border-app-border px-4 py-3 flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">
          CinePlot
        </h1>
        <button
          onClick={openAdd}
          className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm px-4 py-2 rounded-xl transition-colors"
        >
          ＋ 作品を追加
        </button>
      </header>

      {/* Category filter tabs */}
      <div className="px-4 pt-3 pb-0 flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        <button
          onClick={() => setFilterCategory(null)}
          className={`flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
            filterCategory === null
              ? 'bg-amber-500 text-black'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          すべて
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat === filterCategory ? null : cat)}
            className={`flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
              filterCategory === cat
                ? 'bg-amber-500 text-black'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main */}
      <main className="p-4 md:p-6">
        {loading ? (
          <div className="flex items-center justify-center mt-24 text-gray-500 gap-3">
            <span className="animate-spin text-2xl">⏳</span>
            <span>読み込み中…</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center mt-24 text-red-400 gap-3">
            <span className="text-4xl">⚠️</span>
            <p className="font-semibold">データベースに接続できません</p>
            <p className="text-xs text-gray-400 max-w-sm text-center break-all">{error}</p>
            <button
              onClick={loadMovies}
              className="mt-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm px-5 py-2 rounded-xl transition-colors"
            >
              再試行
            </button>
          </div>
        ) : showing.length === 0 && upcoming.length === 0 ? (
          <div className="flex flex-col items-center justify-center mt-24 text-gray-500 gap-3">
            <span className="text-5xl">🎞</span>
            <p className="text-lg">まだ作品が登録されていません</p>
            <button
              onClick={openAdd}
              className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm px-5 py-2 rounded-xl transition-colors mt-2"
            >
              ＋ 最初の作品を追加
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {showing.length > 0 && (
              <section>
                <h2 className="text-sm font-bold text-amber-400 uppercase tracking-widest mb-3">
                  公開中
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {showing.map(movie => (
                    <MovieCard key={movie.id} movie={movie} onView={openView} />
                  ))}
                </div>
              </section>
            )}

            {showing.length > 0 && upcoming.length > 0 && (
              <hr className="border-app-border" />
            )}

            {upcoming.length > 0 && (
              <section>
                <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">
                  公開予定
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {upcoming.map(movie => (
                    <MovieCard key={movie.id} movie={movie} onView={openView} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Detail modal */}
      {viewTarget && (
        <MovieDetailModal
          movie={viewTarget}
          onEdit={openEdit}
          onDelete={handleDelete}
          onClose={() => setViewTarget(null)}
        />
      )}

      {/* Edit modal */}
      {modalOpen && (
        <MovieModal
          movie={editTarget}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
}
