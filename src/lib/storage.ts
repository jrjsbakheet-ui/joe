import type { Work } from '../types';

const KEY = 'malayeen.works.v1';

export function loadWorks(): Work[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Work[]) : [];
  } catch {
    return [];
  }
}

export function saveWorks(works: Work[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(works.slice(0, 60)));
  } catch {
    // مساحة التخزين قد تمتلئ؛ المكتبة تبقى في الذاكرة لهذه الجلسة.
  }
}

export function addWorks(works: Work[], incoming: Work[]): Work[] {
  const byId = new Map<string, Work>();
  for (const w of [...incoming, ...works]) {
    if (!byId.has(w.id)) byId.set(w.id, w);
  }
  return [...byId.values()].slice(0, 60);
}
