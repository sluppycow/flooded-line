// v9: chapter list for the campaign after the Harlow Line. Level geometry lives in level.js (chapter 1) and levels2.js (chapters 2-5).
export const CHAPTERS = [
  { n: 1, id: 'harlow', name: 'HARLOW LINE', sub: 'FBI FIELD RECOVERY · HARLOW LINE', tag: '02:41 — station flooded · three survivors unaccounted for' },
  { n: 2, id: 'yard', name: 'CALDER YARD', sub: 'FBI FIELD RECOVERY · CALDER YARD DEPOT', tag: 'maintenance depot flooded · one yard worker trapped' },
  { n: 3, id: 'pump', name: 'DEEP PUMP STATION', sub: 'FBI FIELD RECOVERY · EASTSIDE INTERCEPTOR', tag: 'storm-drain interceptor · pumps dead · one engineer below' },
  { n: 4, id: 'mercer', name: 'OLD MERCER ST', sub: 'FBI FIELD RECOVERY · MERCER ST (CLOSED 1978)', tag: 'abandoned station · one squatter hiding' },
  { n: 5, id: 'outfall', name: 'OUTFALL', sub: 'FBI FIELD RECOVERY · OUTFALL SERVICE TUNNEL', tag: 'service tunnel to the surface · daylight ahead' },
];
export const chapterInfo = (n) => CHAPTERS.find((c) => c.n === n) || CHAPTERS[0];
const KU = 'hp.unlocked', KC = 'hp.chapter';
export const unlockedChapter = () => { try { return Math.max(1, Math.min(CHAPTERS.length, +localStorage.getItem(KU) || 1)); } catch { return 1; } };
export const unlockChapter = (n) => { try { if (n > unlockedChapter()) localStorage.setItem(KU, String(Math.min(CHAPTERS.length, n))); } catch { } };
export const savedChapter = () => { try { return Math.max(1, +localStorage.getItem(KC) || 1); } catch { return 1; } };
export const setSavedChapter = (n) => { try { localStorage.setItem(KC, String(n)); } catch { } };
