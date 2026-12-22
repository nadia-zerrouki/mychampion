// Data wrapper (OPN-06): the only part of the app that knows where data is stored.
// Phase 2 stores everything on this device (ARC-07). A later sync version replaces this file only.

const DB_NAME = 'mychampion';
const DB_VERSION = 1;
let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('matches')) db.createObjectStore('matches', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return openDb().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let result;
    Promise.resolve(fn(s)).then(r => { result = r; });
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

function reqP(r) {
  return new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
}

async function kvGet(key) { return tx('kv', 'readonly', s => reqP(s.get(key))); }
async function kvSet(key, value) { return tx('kv', 'readwrite', s => { s.put(value, key); }); }
async function kvDel(key) { return tx('kv', 'readwrite', s => { s.delete(key); }); }

export const DEFAULT_TYPES = [
  { id: 1, letter: 'T', meaning: 'Training' },
  { id: 2, letter: 'C', meaning: 'Club competition' },
  { id: 3, letter: 'O', meaning: 'Open event' },
  { id: 4, letter: 'S', meaning: 'State championship' },
  { id: 5, letter: 'N', meaning: 'National championship' },
  { id: 6, letter: 'I', meaning: 'International' },
];

export async function getProfile() {
  const p = (await kvGet('profile')) || {};
  return { ...p, nickname: p.nickname || 'Champion', target: p.target || 400, typeMeanings: p.typeMeanings || {}, joinDate: p.joinDate || '', licenceDate: p.licenceDate || '', msDone: p.msDone || {} };
}
export async function saveProfile(p) { await kvSet('profile', p); }

export async function listMatches() {
  const all = await tx('matches', 'readonly', s => reqP(s.getAll()));
  return all.sort((a, b) => (b.date.localeCompare(a.date)) || (b.createdAt || '').localeCompare(a.createdAt || ''));
}
export async function getMatch(id) { return tx('matches', 'readonly', s => reqP(s.get(id))); }
export async function saveMatch(m) {
  const now = new Date().toISOString();
  const rec = { ...m, createdAt: m.createdAt || now, updatedAt: now };
  await tx('matches', 'readwrite', s => { s.put(rec); });
  askPersist();
  return rec;
}
export async function deleteMatch(id) {
  await tx('matches', 'readwrite', s => { s.delete(id); });
  await tx('photos', 'readwrite', s => { s.delete(id); });
}

export async function getPhoto(id) { return tx('photos', 'readonly', s => reqP(s.get(id))); }
export async function setPhoto(id, blob) { await tx('photos', 'readwrite', s => { s.put(blob, id); }); }
export async function deletePhoto(id) { await tx('photos', 'readwrite', s => { s.delete(id); }); }

// Draft: one unsaved scorecard at a time (UX-24)
export async function getDraft() { return kvGet('draft'); }
export async function saveDraft(d) { await kvSet('draft', { ...d, savedAt: new Date().toISOString() }); }
export async function clearDraft() { await kvDel('draft'); }

export async function getMeta() { return (await kvGet('meta')) || {}; }
export async function setMeta(patch) { const m = await getMeta(); await kvSet('meta', { ...m, ...patch }); }

// Ask the browser to keep this app's storage permanently
export async function askPersist() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* not supported */ }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
}
async function dataUrlToBlob(url) { return (await fetch(url)).blob(); }

// Backup file (CMP-04): everything, photos included
export async function exportAll() {
  const profile = await getProfile();
  const matches = await listMatches();
  const out = [];
  for (const m of matches) {
    const photo = await getPhoto(m.id);
    out.push({ ...m, photo: photo ? await blobToDataUrl(photo) : null });
  }
  const file = { app: 'MyChampion', format: 1, exportedAt: new Date().toISOString(), profile, matches: out };
  await setMeta({ lastExport: file.exportedAt });
  return new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
}

// Restore: adds matches from the file; a match already here is replaced only if the file's copy is newer
export async function importAll(text) {
  let file;
  try { file = JSON.parse(text); } catch (e) { throw new Error('This file isn\'t a MyChampion backup.'); }
  if (!file || file.app !== 'MyChampion' || !Array.isArray(file.matches)) throw new Error('This file isn\'t a MyChampion backup.');
  let added = 0, updated = 0, skipped = 0;
  for (const m of file.matches) {
    if (!validMatch(m)) { skipped++; continue; }
    const existing = await getMatch(m.id);
    if (existing && (existing.updatedAt || '') >= (m.updatedAt || '')) { skipped++; continue; }
    const { photo, ...rec } = m;
    rec.innerTens = cleanInner(m);
    await tx('matches', 'readwrite', s => { s.put(rec); });
    if (photo) await setPhoto(m.id, await dataUrlToBlob(photo));
    existing ? updated++ : added++;
  }
  const current = await kvGet('profile');
  if (!current && file.profile) await saveProfile(file.profile);
  askPersist();
  return { added, updated, skipped };
}

function validMatch(m) {
  return m && typeof m.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.date) && Array.isArray(m.shots) && m.shots.length === 60
    && m.shots.every(v => Number.isInteger(v) && v >= 0 && v <= 10);
}
// Inner 10s (10x): positions 0-59 of shots scored 10; counts as 10 in totals, kept for tie-breaks
function cleanInner(m) {
  const a = Array.isArray(m.innerTens) ? m.innerTens : [];
  return [...new Set(a.filter(i => Number.isInteger(i) && i >= 0 && i < 60 && m.shots[i] === 10))].sort((x, y) => x - y);
}

export async function deleteEverything() {
  const db = await openDb();
  db.close(); dbPromise = null;
  await new Promise((resolve) => { const r = indexedDB.deleteDatabase(DB_NAME); r.onsuccess = r.onerror = r.onblocked = () => resolve(); });
}
