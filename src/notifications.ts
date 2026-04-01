import type { Movie } from './types';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

/** 公開済み（公開日が今日以前）でまだ残っている映画の数 */
export function countOverdue(movies: Movie[]): number {
  const today = todayStr();
  return movies.filter(
    m => !m.isUndecided && m.releaseDate && m.releaseDate <= today,
  ).length;
}

/** アプリアイコンのバッジを更新 */
export function updateAppBadge(count: number): void {
  if (!('setAppBadge' in navigator)) return;
  if (count > 0) {
    (navigator as Navigator & { setAppBadge: (n: number) => void }).setAppBadge(count);
  } else {
    (navigator as Navigator & { clearAppBadge: () => void }).clearAppBadge();
  }
}

/** 今週（今日〜7日後）公開の映画を返す */
function getThisWeekMovies(movies: Movie[]): Movie[] {
  const today = todayStr();
  const limit = new Date();
  limit.setDate(limit.getDate() + 7);
  const limitStr = limit.toISOString().slice(0, 10);
  return movies.filter(
    m => !m.isUndecided && m.releaseDate > today && m.releaseDate <= limitStr,
  );
}

const NOTIFY_KEY = 'cinePlot_lastWeeklyNotify';

/**
 * 日曜21時以降に1回だけ「今週の公開作品」を通知する。
 * アプリが開いているときのみ動作。
 */
export function checkSundayNotification(movies: Movie[]): void {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const now = new Date();
  if (now.getDay() !== 0 || now.getHours() < 21) return;

  // 今週すでに通知済みか確認
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const last = localStorage.getItem(NOTIFY_KEY);
  if (last && new Date(last) >= weekStart) return;

  const targets = getThisWeekMovies(movies);
  if (targets.length === 0) return;

  new Notification('今週公開の作品', {
    body: targets.map(m => `・${m.title}（${m.releaseDate}）`).join('\n'),
    icon: '/favicon.ico',
  });
  localStorage.setItem(NOTIFY_KEY, now.toISOString());
}

/** 通知許可をリクエスト（初回のみ） */
export async function requestNotificationPermission(): Promise<void> {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }
}
