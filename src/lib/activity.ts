export type ActivityAction = 'hide' | 'reveal' | 'analyse';
export type ActivityStatus = 'success' | 'error';

export interface ActivityEntry {
  id: string;
  action: ActivityAction;
  summary: string;
  status: ActivityStatus;
  timestamp: number;
}

const STORAGE_KEY = 'hips_recent_activity_v1';
const MAX_ITEMS = 5;

export function loadRecentActivity(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ActivityEntry =>
          item &&
          typeof item.id === 'string' &&
          (item.action === 'hide' || item.action === 'reveal' || item.action === 'analyse') &&
          typeof item.summary === 'string' &&
          (item.status === 'success' || item.status === 'error') &&
          typeof item.timestamp === 'number'
      )
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveRecentActivity(entries: ActivityEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ITEMS)));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function clearRecentActivity(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
