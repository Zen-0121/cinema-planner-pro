import { useState, useEffect } from 'react';
import type { Movie, Category, TmdbMovie } from '../types';
import { TMDB_IMAGE_BASE } from '../utils';

const CATEGORIES: Category[] = ['新作', 'リバイバル', '午前十時の映画祭'];

const EMPTY_FORM = {
  title: '',
  releaseDate: '',
  isUndecided: false,
  category: '新作' as Category,
  posterUrl: '',
  memo: '',
};

type TmdbPoster = { file_path: string; iso_639_1: string | null; vote_average: number };

type Props = {
  movie: Movie | null;
  onSave: (movie: Movie) => void;
  onDelete: (id: number) => void;
  onClose: () => void;
};

export default function MovieModal({ movie, onSave, onDelete, onClose }: Props) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TmdbMovie[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedTmdbId, setSelectedTmdbId] = useState<number | null>(null);
  const [posterCandidates, setPosterCandidates] = useState<string[]>([]);
  const [fetchingPosters, setFetchingPosters] = useState(false);
  const [fetchingDate, setFetchingDate] = useState(false);

  const apiKey = import.meta.env.VITE_TMDB_API_KEY as string | undefined;

  useEffect(() => {
    if (movie) {
      setForm({
        title: movie.title,
        releaseDate: movie.releaseDate,
        isUndecided: movie.isUndecided,
        category: movie.category,
        posterUrl: movie.posterUrl,
        memo: movie.memo,
      });
      setSearchQuery(movie.title);
    } else {
      setForm(EMPTY_FORM);
      setSearchQuery('');
    }
    setSearchResults([]);
    setSelectedTmdbId(null);
    setPosterCandidates([]);
  }, [movie]);

  // Step 1: 映画タイトルで検索
  const handleSearch = async () => {
    const query = searchQuery.trim() || form.title.trim();
    if (!query) return;
    if (!apiKey) { alert('VITE_TMDB_API_KEY が設定されていません。'); return; }
    setSearching(true);
    setSelectedTmdbId(null);
    setPosterCandidates([]);
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&query=${encodeURIComponent(query)}&language=ja&include_adult=false`
      );
      const data = await res.json();
      setSearchResults((data.results || []).slice(0, 8) as TmdbMovie[]);
    } catch {
      alert('TMDB検索に失敗しました。');
    } finally {
      setSearching(false);
    }
  };

  // Step 2: 映画を選択 → ポスター候補 & 公開日を並列取得
  const handleSelectMovie = async (r: TmdbMovie) => {
    setSelectedTmdbId(r.id);
    // タイトル未入力なら自動入力
    if (!form.title.trim()) {
      setForm(f => ({ ...f, title: r.title }));
    }
    if (!apiKey) return;

    setFetchingPosters(true);
    setFetchingDate(true);
    setPosterCandidates([]);

    const [imgData, dateData] = await Promise.allSettled([
      fetch(`https://api.themoviedb.org/3/movie/${r.id}/images?api_key=${apiKey}&include_image_language=en,null,ja`).then(res => res.json()),
      fetch(`https://api.themoviedb.org/3/movie/${r.id}/release_dates?api_key=${apiKey}`).then(res => res.json()),
    ]);

    // ポスター候補: en → null → ja の順で最大10枚
    if (imgData.status === 'fulfilled') {
      const all: TmdbPoster[] = imgData.value.posters ?? [];
      const sorted = [
        ...all.filter(p => p.iso_639_1 === 'en'),
        ...all.filter(p => p.iso_639_1 === null),
        ...all.filter(p => p.iso_639_1 === 'ja'),
      ].slice(0, 10);
      const urls = sorted.map(p => `${TMDB_IMAGE_BASE}${p.file_path}`);
      setPosterCandidates(urls);
      // 先頭を自動選択
      if (urls.length > 0) setForm(f => ({ ...f, posterUrl: urls[0] }));
    }
    setFetchingPosters(false);

    // 日本公開日
    if (dateData.status === 'fulfilled') {
      type ReleaseEntry = { iso_3166_1: string; release_dates: { type: number; release_date: string }[] };
      const jpEntry = (dateData.value.results as ReleaseEntry[])?.find(e => e.iso_3166_1 === 'JP');
      const dateEntry = jpEntry?.release_dates.find(d => d.type === 3) ?? jpEntry?.release_dates[0];
      if (dateEntry?.release_date) {
        setForm(f => ({ ...f, releaseDate: dateEntry.release_date.slice(0, 10), isUndecided: false }));
      }
    }
    setFetchingDate(false);
  };

  const handleSave = () => {
    if (!form.title.trim()) { alert('タイトルを入力してください。'); return; }
    onSave({
      id: movie ? movie.id : Date.now(),
      title: form.title.trim(),
      releaseDate: form.isUndecided ? '' : form.releaseDate,
      isUndecided: form.isUndecided,
      category: form.category,
      posterUrl: form.posterUrl,
      memo: form.memo,
    });
  };

  const handleDelete = () => {
    if (movie && window.confirm(`「${movie.title}」を削除しますか？`)) onDelete(movie.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-app-card border border-app-border rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-app-border">
          <h2 className="text-lg font-bold text-gray-100">
            {movie ? '作品を編集' : '作品を追加'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200 text-2xl leading-none">×</button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-5">

          {/* タイトル */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">タイトル *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => { setForm(f => ({ ...f, title: e.target.value })); setSearchQuery(e.target.value); }}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:border-amber-400"
              placeholder="例：ゴジラ-1.0"
            />
          </div>

          {/* TMDB検索 */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">TMDB で作品を検索</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:border-amber-400"
                placeholder="検索ワード"
              />
              <button
                onClick={handleSearch}
                disabled={searching}
                className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm px-4 rounded-lg transition-colors disabled:opacity-50"
              >
                {searching ? '…' : '検索'}
              </button>
            </div>

            {/* Step 1: 映画選択グリッド */}
            {searchResults.length > 0 && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 mb-2">作品をタップして選択</p>
                <div className="grid grid-cols-4 gap-2">
                  {searchResults.map(r => (
                    <button
                      key={r.id}
                      onClick={() => handleSelectMovie(r)}
                      className={`rounded-lg overflow-hidden border-2 transition-all text-left ${
                        selectedTmdbId === r.id
                          ? 'border-amber-400 ring-1 ring-amber-400/40'
                          : 'border-transparent hover:border-gray-500'
                      }`}
                      title={r.title}
                    >
                      {r.poster_path ? (
                        <img
                          src={`${TMDB_IMAGE_BASE}${r.poster_path}`}
                          alt={r.title}
                          className="w-full aspect-[2/3] object-cover"
                        />
                      ) : (
                        <div className="w-full aspect-[2/3] bg-gray-700 flex items-center justify-center text-gray-500 text-xs p-1 text-center">
                          {r.title}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: ポスターカルーセル */}
            {(fetchingPosters || posterCandidates.length > 0) && (
              <div className="mt-4">
                <p className="text-xs text-gray-400 mb-2">
                  ポスターを選択
                  {fetchingPosters && <span className="ml-2 text-amber-400">取得中…</span>}
                </p>
                <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
                  {posterCandidates.map(url => (
                    <button
                      key={url}
                      onClick={() => setForm(f => ({ ...f, posterUrl: url }))}
                      className={`flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                        form.posterUrl === url
                          ? 'border-amber-400 ring-2 ring-amber-400/30 scale-[1.03]'
                          : 'border-transparent hover:border-gray-500'
                      }`}
                      style={{ width: '96px' }}
                    >
                      <img
                        src={url}
                        alt=""
                        className="w-full aspect-[2/3] object-cover"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ポスターURL直接入力 */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">ポスターURL（直接入力）</label>
            {form.posterUrl && !posterCandidates.includes(form.posterUrl) && (
              <img
                src={form.posterUrl}
                alt="preview"
                className="w-16 aspect-[2/3] object-cover rounded-lg mb-2 border border-gray-700"
              />
            )}
            <input
              type="text"
              value={form.posterUrl}
              onChange={e => setForm(f => ({ ...f, posterUrl: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:border-amber-400"
              placeholder="https://..."
            />
          </div>

          {/* 公開日 */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">
              公開日
              {fetchingDate && <span className="ml-2 text-amber-400">日本公開日を取得中…</span>}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={form.releaseDate}
                onChange={e => setForm(f => ({ ...f, releaseDate: e.target.value }))}
                disabled={form.isUndecided}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:border-amber-400 disabled:opacity-40"
              />
              <label className="flex items-center gap-1.5 text-sm text-gray-300 whitespace-nowrap cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isUndecided}
                  onChange={e => setForm(f => ({ ...f, isUndecided: e.target.checked }))}
                  className="accent-amber-400"
                />
                公開日未定
              </label>
            </div>
          </div>

          {/* カテゴリ */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">カテゴリ</label>
            <select
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value as Category }))}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:border-amber-400"
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* メモ */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">メモ</label>
            <textarea
              value={form.memo}
              onChange={e => setForm(f => ({ ...f, memo: e.target.value }))}
              rows={3}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 text-sm focus:outline-none focus:border-amber-400 resize-none"
              placeholder="劇場情報・特典など"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 border-t border-app-border gap-3">
          {movie ? (
            <button onClick={handleDelete} className="text-sm text-red-400 hover:text-red-300 transition-colors">
              この映画を削除
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="text-sm px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors"
            >
              キャンセル
            </button>
            <button
              onClick={handleSave}
              className="text-sm px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg transition-colors"
            >
              保存する
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
