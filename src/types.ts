export type Category = '新作' | 'リバイバル' | '午前十時の映画祭';

export type Movie = {
  id: number;
  title: string;
  releaseDate: string; // "YYYY-MM-DD" or ""
  isUndecided: boolean;
  category: Category;
  posterUrl: string;
  memo: string;
};

export type TmdbMovie = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
};
