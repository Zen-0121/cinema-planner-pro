import { supabase } from './lib/supabase';
import type { Movie } from './types';

export function getDaysRemaining(dateStr: string): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function getTrailerSearchUrl(title: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' 予告編')}`;
}

export const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w342';

// DB行 → Movie型
function rowToMovie(row: Record<string, unknown>): Movie {
  return {
    id: row.id as number,
    title: row.title as string,
    releaseDate: (row.release_date as string) ?? '',
    isUndecided: row.is_undecided as boolean,
    category: row.category as Movie['category'],
    posterUrl: (row.poster_url as string) ?? '',
    memo: (row.memo as string) ?? '',
  };
}

function toUserFacingError(e: unknown): Error {
  if (e instanceof TypeError && (e.message === 'Load failed' || e.message === 'Failed to fetch')) {
    return new Error('ネットワークに接続できません。インターネット接続を確認してください。');
  }
  if (e instanceof Error) return e;
  return new Error(String(e));
}

export async function fetchMovies(): Promise<Movie[]> {
  try {
    const { data, error } = await supabase.from('movies').select('*');
    if (error) throw error;
    return (data ?? []).map(rowToMovie);
  } catch (e) {
    throw toUserFacingError(e);
  }
}

export async function upsertMovie(movie: Movie): Promise<void> {
  const { error } = await supabase.from('movies').upsert({
    id: movie.id,
    title: movie.title,
    release_date: movie.releaseDate || null,
    is_undecided: movie.isUndecided,
    category: movie.category,
    poster_url: movie.posterUrl || null,
    memo: movie.memo || null,
  });
  if (error) throw error;
}

export async function deleteMovie(id: number): Promise<void> {
  const { error } = await supabase.from('movies').delete().eq('id', id);
  if (error) throw error;
}
