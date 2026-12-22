import * as data from './data.js';

const $app = document.getElementById('app');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmtDate = s => { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const fmtShort = s => { const [, m, d] = s.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
const total = shots => shots.reduce((a, v) => a + (v ?? 0), 0);
const misses = shots => shots.filter(v => v === 0).length;
const filled = shots => shots.filter(v => v !== null && v !== undefined).length;
const missText = n => `${n} ${n === 1 ? 'miss' : 'misses'}`;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'm' + Date.now() + Math.random().toString(16).slice(2));
const idx = (s, r, p) => s * 10 + r * 5 + p;
const shotText = (v, x) => v === null || v === undefined ? '' : v === 0 ? '0' : v === 10 && x ? '10x' : String(v);
const innerCount = m => (m.innerTens || []).length;

const ICON = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
};
const icon = (name, size = 20) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;
const LAUREL = (() => {
  let s = '';
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const t = (side < 0 ? 112 + i * 21 : 68 - i * 21) * Math.PI / 180;
    const cx = 50 + 31 * Math.cos(t), cy = 52 + 31 * Math.sin(t);
    const ang = t * 180 / Math.PI + 90 + (side < 0 ? -38 : 38);
    s += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="7.5" ry="3.2" transform="rotate(${ang.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="currentColor"/>`;
  }
  return `<svg width="26" height="26" viewBox="0 0 100 100" aria-hidden="true">${s}<circle cx="50" cy="50" r="11" fill="#d4a72c"/></svg>`;
})();

function typeBadge(types, t) {
  const ty = types.find(x => x.id === t);
  return ty ? `<span class="tbadge" title="${esc(ty.meaning)}">${ty.letter}</span>` : `<span class="tbadge none" title="No match type">+</span>`;
}
function typesWithMeanings(profile) {
  return data.DEFAULT_TYPES.map(t => ({ ...t, meaning: profile.typeMeanings[t.id] || t.meaning }));
}

const MENU = [['#/', 'home', 'Home'], ['#/entry', 'plus', 'Add scorecard'], ['#/licence', 'flag', 'Licence milestones'], ['#/competition', 'trophy', 'Competition milestones'], ['#/attendance', 'cal', 'Attendance'], ['#/settings', 'gear', 'Settings']];
function header(back) {
  return `<header class="top"><button class="menu-btn" id="mnu" aria-label="Open menu" aria-expanded="false">${icon('menu', 22)}</button>
    <div class="brand">${LAUREL}<span>MyChampion</span></div>${back ? `<a class="back" href="${back}" aria-label="Back">${icon('back')}<span>Back</span></a>` : '<span class="back-space"></span>'}</header>`;
}
function openMenu() {
  const cur = location.hash || '#/';
  const d = document.createElement('div');
  d.className = 'drawer-back';
  d.innerHTML = `<nav class="drawer" aria-label="Menu"><div class="drawer-h"><div class="brand">${LAUREL}<span>MyChampion</span></div><button class="menu-btn" data-x aria-label="Close menu">${icon('close', 22)}</button></div>
    ${MENU.map(([h, ic, l]) => `<a href="${h}" class="${cur === h ? 'on' : ''}">${icon(ic)}<span>${l}</span></a>`).join('')}</nav>`;
  document.body.appendChild(d);
  document.getElementById('mnu')?.setAttribute('aria-expanded', 'true');
  const close = () => { d.remove(); document.getElementById('mnu')?.setAttribute('aria-expanded', 'false'); };
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]') || e.target.closest('a')) close(); });
  d.querySelector('a.on, a')?.focus();
}
function tabbar(active) {
  const item = (href, name, label, key) => `<a href="${href}" class="${active === key ? 'on' : ''}" ${active === key ? 'aria-current="page"' : ''}>${icon(name)}<span>${label}</span></a>`;
  return `<nav class="tabs">${item('#/', 'home', 'Home', 'home')}${item('#/entry', 'plus', 'Add scorecard', 'entry')}</nav>`;
}
function page(inner, { back = null, tab = 'other' } = {}) {
  document.querySelector('.drawer-back')?.remove();
  $app.innerHTML = `${header(back)}<main class="main">${inner}</main>${tab ? tabbar(tab) : ''}`;
  document.getElementById('mnu').onclick = openMenu;
  window.scrollTo(0, 0);
}

let toastTimer;
function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function confirmBox(title, body, okLabel, danger = false) {
  return new Promise(resolve => {
    const d = document.createElement('div');
    d.className = 'modal-back';
    d.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">${esc(title)}</h2><p>${esc(body)}</p>
      <div class="row2"><button class="btn sec" data-a="no">Cancel</button><button class="btn ${danger ? 'danger' : 'pri'}" data-a="yes">${esc(okLabel)}</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector('[data-a="yes"]').focus();
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a) { d.remove(); resolve(a === 'yes'); }
    });
  });
}

// ---------- photo shrink (UX-30) ----------
async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url; });
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(resolve => c.toBlob(resolve, 'image/jpeg', 0.75));
  } finally { URL.revokeObjectURL(url); }
}

// ---------- chart ----------
function chart(matches, target) {
  const pts = [...matches].reverse(); // oldest first
  if (pts.length === 0) return `<div class="card chart-empty">Your score chart appears after your first match</div>`;
  const W = 340, H = 170, L = 34, R = 10, T = 14, B = 26;
  const totals = pts.map(m => total(m.shots));
  const lo = Math.max(0, Math.floor((Math.min(...totals, target) - 20) / 50) * 50);
  const hi = Math.min(600, Math.ceil((Math.max(...totals, target) + 20) / 50) * 50);
  const x = i => pts.length === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (pts.length - 1);
  const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1));
  const line = totals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  let avg = '';
  if (pts.length >= 5) {
    const a = totals.map((_, i) => i < 4 ? null : totals.slice(i - 4, i + 1).reduce((p, q) => p + q, 0) / 5);
    avg = `<path d="${a.map((v, i) => v === null ? '' : `${a[i - 1] === null || i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')}" fill="none" style="stroke:var(--gold)" stroke-width="2.5" stroke-dasharray="1 0"/>`;
  }
  const dots = totals.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5" style="fill:var(--ink)"/>`).join('');
  const lab = (i) => `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${pts.length > 1 && i === pts.length - 1 ? 'end' : pts.length > 1 && i === 0 ? 'start' : 'middle'}" class="cl">${fmtShort(pts[i].date)}</text>`;
  const labels = pts.length <= 4 ? pts.map((_, i) => lab(i)).join('') : [0, pts.length - 1].map(lab).join('');
  return `<div class="card"><div class="card-h"><strong>Score progression</strong></div>
    <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Match totals over time, target ${target}">
      <line x1="${L}" x2="${W - R}" y1="${y(hi)}" y2="${y(hi)}" class="grid"/><line x1="${L}" x2="${W - R}" y1="${y(lo)}" y2="${y(lo)}" class="grid"/>
      <text x="${L - 6}" y="${y(hi) + 4}" text-anchor="end" class="cl">${hi}</text><text x="${L - 6}" y="${y(lo) + 4}" text-anchor="end" class="cl">${lo}</text>
      <line x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}" style="stroke:var(--mute)" stroke-dasharray="5 4"/>
      <text x="${W - R}" y="${y(target) - 5}" text-anchor="end" class="cl">Target ${target}</text>
      ${avg}<path d="${line}" fill="none" style="stroke:var(--ink)" stroke-width="2"/>${dots}${labels}</svg>
    <p class="hint">${pts.length >= 5 ? '<span class="key gold"></span> Rolling average of the last 5 matches' : 'Rolling average line shows after 5 matches'}</p></div>`;
}

// ---------- screens ----------
async function home() {
  const [profile, matches, draft, meta] = await Promise.all([data.getProfile(), data.listMatches(), data.getDraft(), data.getMeta()]);
  const types = typesWithMeanings(profile);
  const latest = matches[0] ? total(matches[0].shots) : null;
  const best = matches.length ? Math.max(...matches.map(m => total(m.shots))) : null;
  const gap = latest === null ? null : profile.target - latest;
  const tile = (label, val, cls = '') => `<div class="tile ${cls}"><span>${label}</span><strong>${val}</strong></div>`;
  const gapTxt = gap === null ? '–' : gap > 0 ? gap : gap === 0 ? 'On target' : `+${-gap}`;

  const lastExport = meta.lastExport ? new Date(meta.lastExport) : null;
  const needBackup = matches.length > 0 && (!lastExport || (Date.now() - lastExport.getTime()) > 30 * 864e5);
  const backupCard = needBackup ? `<div class="card warn"><strong>Back up your matches</strong>
    <p>They're stored only on this device. Last backup: ${lastExport ? fmtDate(lastExport.toISOString().slice(0, 10)) : 'never'}.</p>
    <button class="btn sec" id="bk">${icon('download')} Download backup</button></div>` : '';

  const draftRow = draft ? `<a class="mrow draft" href="${draft.editId ? `#/entry/${draft.editId}` : '#/entry'}"><span class="l"><span class="tbadge dash">…</span>${fmtDate(draft.date)}</span><span class="r"><span class="pill">Draft</span>${filled(draft.shots)} of 60 shots ${icon('chev', 16)}</span></a>` : '';
  const rows = matches.map(m => `<a class="mrow" href="#/match/${m.id}"><span class="l">${typeBadge(types, m.type)}${fmtDate(m.date)}</span>
    <span class="r"><strong>${total(m.shots)}</strong>${innerCount(m) ? `&nbsp;· ${innerCount(m)}x` : ''}&nbsp;· ${(total(m.shots) / 60).toFixed(1)}/shot · ${missText(misses(m.shots))}</span></a>`).join('');
  const list = (draftRow || rows)
    ? `<details class="card fold session"><summary><strong>Score session</strong><span class="hint">${matches.length} ${matches.length === 1 ? 'match' : 'matches'}</span></summary>
        <p class="hint">Pistol Club · 10m Air Pistol. Tap a match to see its scorecard.</p><div class="list">${draftRow}${rows}</div></details>`
    : `<div class="card empty"><strong>No matches yet</strong><p>Shot a scorecard? Enter it here.</p></div>`;

  page(`<h1>Hi, ${esc(profile.nickname)}</h1>
    <a class="btn pri big" href="#/entry">${icon('plus')} ${matches.length || draft ? 'Add scorecard' : 'Add your first scorecard'}</a>
    <div class="tiles">${tile('Latest', latest ?? '–')}${tile(gap !== null && gap < 0 ? 'Above target' : 'Gap to target', gapTxt, 'acc ' + (gap === null ? '' : gap > 0 ? 'bad' : gap === 0 ? 'zero' : 'ok'))}${tile('Best', best ?? '–')}${tile('Matches', matches.length)}</div>
    ${chart(matches, profile.target)}
    ${list}
    <details class="card fold"><summary><strong>My target</strong><span class="hint">${profile.target} / 600</span></summary>
      <label for="tg" class="hint">Target score out of 600</label>
      <div class="row"><input id="tg" class="inp num" inputmode="numeric" value="${profile.target}" aria-describedby="tgh"> <span class="of">/ 600</span><button class="btn pri sm" id="tgs">Save</button></div>
      <p class="hint" id="tgh">Sets the chart's target line and the Gap tile.</p><p class="err" id="tge" hidden></p></details>
    ${backupCard}`, { tab: 'home' });

  document.getElementById('tgs').onclick = async () => {
    const v = Number(document.getElementById('tg').value.trim());
    const e = document.getElementById('tge');
    if (!Number.isInteger(v) || v < 1 || v > 600) { e.textContent = 'Enter a whole number from 1 to 600.'; e.hidden = false; return; }
    await data.saveProfile({ ...profile, target: v }); toast('Target saved'); home();
  };
  document.getElementById('bk')?.addEventListener('click', downloadBackup);
}

async function downloadBackup() {
  const blob = await data.exportAll();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `MyChampion backup ${todayStr()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Backup downloaded');
  if (location.hash === '' || location.hash === '#/') home();
}

// Score entry: new card (draft) or editing an existing match
async function entry(editId) {
  const profile = await data.getProfile();
  const types = typesWithMeanings(profile);
  let st, existing = null;
  const draft = await data.getDraft();
  if (editId) {
    existing = await data.getMatch(editId);
    if (!existing) { location.hash = '#/'; return; }
    st = draft && draft.editId === editId ? draft : { editId, date: existing.date, type: existing.type ?? null, shots: [...existing.shots], inner: (existing.innerTens || []).slice(), cursor: 0, hasPhoto: false };
  } else {
    st = draft && !draft.editId ? draft : { editId: null, date: todayStr(), type: null, shots: Array(60).fill(null), inner: [], cursor: 0, hasPhoto: false };
    if (draft && draft.editId) { // another match is mid-edit; keep it and start a new card only after confirmation
      const ok = await confirmBox('Unsaved changes', 'You have unsaved changes to another match. Discard them and start a new scorecard?', 'Discard', true);
      if (!ok) { location.hash = `#/entry/${draft.editId}`; return; }
      await data.clearDraft();
    }
  }
  let photoBlob = st.photoBlob || null;
  st.inner = st.inner || [];
  const isX = i => st.inner.includes(i);
  const setX = (i, on) => { st.inner = st.inner.filter(j => j !== i); if (on) st.inner.push(i); st.inner.sort((a, b) => a - b); };

  const persist = () => data.saveDraft({ editId: st.editId, date: st.date, type: st.type, shots: st.shots, inner: st.inner, cursor: st.cursor, photoBlob });

  const render = () => {
    const keepY = window.scrollY;
    const n = filled(st.shots), tot = total(st.shots), ms = misses(st.shots);
    let grid = '';
    for (let s = 0; s < 6; s++) {
      let rowsH = '';
      let sTot = 0;
      for (let r = 0; r < 2; r++) {
        let cells = '', rTot = 0;
        for (let p = 0; p < 5; p++) {
          const i = idx(s, r, p), v = st.shots[i];
          rTot += v ?? 0;
          cells += `<button class="cell${i === st.cursor ? ' cur' : ''}${v === 0 ? ' miss' : ''}" data-i="${i}" aria-label="Series ${s + 1}, row ${r + 1}, shot ${p + 1}: ${v === null ? 'empty' : v === 0 ? 'miss' : v === 10 && isX(i) ? 'inner 10' : v}">${shotText(v, isX(i))}</button>`;
        }
        sTot += rTot;
        rowsH += `<div class="grow">${cells}<span class="rt">${rTot || ''}</span></div>`;
      }
      grid += `<div class="series"><span class="sl">S${s + 1}</span><div class="srows">${rowsH}</div><span class="stot">${sTot || ''}</span></div>`;
    }
    const keys = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => `<button class="key" data-k="${k}"${k === 0 ? ' aria-label="0, miss"' : ''}>${k}</button>`).join('') +
      `<button class="key x" data-k="x" aria-label="10x, inner 10">10x</button><button class="key del" data-k="del" aria-label="Delete shot">⌫</button>`;
    page(`<div class="eh"><div><h1>${existing ? 'Edit scorecard' : 'New scorecard'}</h1><span class="hint">Saved on this phone as you go</span></div></div>
      <div class="row2 f">
        <label class="fld">Date<input type="date" id="dt" class="inp" value="${st.date}" max="${todayStr()}"></label>
        <label class="fld">Match type (optional)<select id="ty" class="inp"><option value="">None yet</option>${types.map(t => `<option value="${t.id}"${st.type === t.id ? ' selected' : ''}>${t.letter} · ${esc(t.meaning)}</option>`).join('')}</select></label>
      </div>
      <p class="err" id="dte" hidden></p>
      <div class="counters"><span>Shot ${Math.min(n + 1, 60)} of 60</span><span>Total <strong>${tot}</strong> / 600</span><span>${missText(ms)}${st.inner.length ? ` · ${st.inner.length}x` : ''}</span></div>
      <div class="grid">${grid}</div>
      <div class="keypad">${keys}</div>
      <label class="photo-add">${icon('camera')} <span>${photoBlob || (existing && st.hasPhoto) ? 'Replace the scorecard photo (kept as a record)' : 'Attach a photo of the scorecard (kept as a record)'}</span><input type="file" id="ph" accept="image/*" hidden></label>
      ${photoBlob ? '<p class="hint">Photo attached. It is saved with the match.</p>' : ''}
      <p class="hint">Photos are stored exactly as taken and may show identifying details, such as people's names, club names and reference numbers.</p>
      ${n < 60 ? `<p class="hint c">${60 - n} shots missing. Fill in every shot to save.</p>` : ''}
      <div class="row2"><button class="btn sec" id="cancel">Cancel</button><button class="btn pri" id="save" ${n < 60 ? 'disabled' : ''}>Save match</button></div>`,
      { back: existing ? `#/match/${existing.id}` : '#/', tab: existing ? 'other' : 'entry' });
    window.scrollTo(0, keepY);

    // Keep the whole keypad visible just above the bottom bar, and the current box in view above the keypad
    const tabs = document.querySelector('nav.tabs'), kp = document.querySelector('.keypad');
    const tabH = tabs ? tabs.offsetHeight : 0;
    kp.style.bottom = tabH + 'px';
    document.documentElement.style.setProperty('--kp', (kp.offsetHeight + tabH + 8) + 'px');
    const cur = document.querySelector('.cell.cur');
    if (cur) { const r = cur.getBoundingClientRect(), limit = window.innerHeight - kp.offsetHeight - tabH - 8; if (r.bottom > limit || r.top < 64) cur.scrollIntoView({ block: 'nearest' }); }
    document.querySelectorAll('.cell').forEach(b => b.onclick = () => { st.cursor = Number(b.dataset.i); render(); persist(); });
    document.querySelectorAll('.key').forEach(b => b.onclick = () => press(b.dataset.k));
    document.getElementById('dt').onchange = e => {
      const v = e.target.value, err = document.getElementById('dte');
      if (!v || v > todayStr()) { err.textContent = "This date can't be in the future."; err.hidden = false; e.target.value = st.date; return; }
      err.hidden = true; st.date = v; persist();
    };
    document.getElementById('ty').onchange = e => { st.type = e.target.value ? Number(e.target.value) : null; persist(); };
    document.getElementById('ph').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      if (!f.type.startsWith('image/')) { toast("This file isn't a photo we can use."); return; }
      try { photoBlob = await shrinkPhoto(f); persist(); render(); } catch { toast("This photo couldn't be read. Try a JPEG or PNG photo."); }
    };
    document.getElementById('cancel').onclick = cancel;
    document.getElementById('save').onclick = save;
  };

  const nextEmpty = from => { for (let k = 1; k <= 60; k++) { const j = (from + k) % 60; if (st.shots[j] === null) return j; } return Math.min(from + 1, 59); };
  const press = k => {
    if (k === 'del') {
      if (st.shots[st.cursor] !== null) { st.shots[st.cursor] = null; setX(st.cursor, false); }
      else if (st.cursor > 0) { st.cursor--; st.shots[st.cursor] = null; setX(st.cursor, false); }
    } else {
      st.shots[st.cursor] = k === 'x' ? 10 : Number(k);
      setX(st.cursor, k === 'x');
      st.cursor = nextEmpty(st.cursor);
    }
    render(); persist();
  };
  const onKey = e => {
    if (!location.hash.startsWith('#/entry') || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key.toLowerCase() === 't') press('10');
    else if (e.key.toLowerCase() === 'x') press('x');
    else if (e.key === '-' || e.key.toLowerCase() === 'm') press('0');
    else if (e.key === 'Backspace') press('del');
    else if (e.key === 'ArrowRight') { st.cursor = Math.min(59, st.cursor + 1); render(); }
    else if (e.key === 'ArrowLeft') { st.cursor = Math.max(0, st.cursor - 1); render(); }
  };
  document.onkeydown = onKey;

  const cancel = async () => {
    const changed = existing ? JSON.stringify(st.shots) !== JSON.stringify(existing.shots) || JSON.stringify(st.inner) !== JSON.stringify(existing.innerTens || []) || st.date !== existing.date || st.type !== (existing.type ?? null) || photoBlob : filled(st.shots) > 0 || photoBlob;
    if (changed && !(await confirmBox(existing ? 'Discard your changes?' : 'Discard this scorecard?', existing ? 'The match stays as it was.' : "The shots you've entered will be lost.", 'Discard', true))) return;
    await data.clearDraft();
    location.hash = existing ? `#/match/${existing.id}` : '#/';
  };
  const save = async () => {
    if (filled(st.shots) < 60) return;
    const rec = await data.saveMatch({ ...(existing || {}), id: existing ? existing.id : uid(), date: st.date, type: st.type, shots: st.shots, innerTens: st.inner.filter(i => st.shots[i] === 10), reviewNotes: existing?.reviewNotes || [] });
    if (photoBlob) await data.setPhoto(rec.id, photoBlob);
    await data.clearDraft();
    toast(existing ? 'Match updated' : 'Match saved');
    location.hash = existing ? `#/match/${rec.id}` : '#/';
  };

  render(); persist();
}

async function matchDetail(id) {
  const [m, profile, photo] = await Promise.all([data.getMatch(id), data.getProfile(), data.getPhoto(id)]);
  if (!m) { location.hash = '#/'; return; }
  const types = typesWithMeanings(profile);
  const tot = total(m.shots);
  let table = '';
  for (let s = 0; s < 6; s++) {
    let st = 0; let rows = '';
    for (let r = 0; r < 2; r++) {
      const ids = [0, 1, 2, 3, 4].map(p => idx(s, r, p)), vals = ids.map(i => m.shots[i]); st += vals.reduce((a, b) => a + b, 0);
      rows += `<div class="trow">${ids.map(i => { const v = m.shots[i], x = (m.innerTens || []).includes(i); return `<span class="${v === 0 ? 'miss' : x ? 'inx' : ''}">${shotText(v, x)}</span>`; }).join('')}</div>`;
    }
    table += `<div class="tser"><span class="sl">S${s + 1}</span><div>${rows}</div><strong>${st}</strong></div>`;
  }
  const photoUrl = photo ? URL.createObjectURL(photo) : null;
  page(`<h1>Match · ${fmtDate(m.date)}</h1>
    <div class="tiles"><div class="tile acc"><span>of 600</span><strong>${tot}</strong></div><div class="tile"><span>per shot</span><strong>${(tot / 60).toFixed(1)}</strong></div><div class="tile"><span>${misses(m.shots) === 1 ? 'miss' : 'misses'}</span><strong>${misses(m.shots)}</strong></div><div class="tile"><span>inner 10s</span><strong>${innerCount(m)}</strong></div></div>
    <label class="fld">Match type<select id="ty" class="inp"><option value="">None yet</option>${types.map(t => `<option value="${t.id}"${m.type === t.id ? ' selected' : ''}>${t.letter} · ${esc(t.meaning)}</option>`).join('')}</select></label>
    <div class="card"><div class="card-h"><strong>Shots</strong><a class="icon-btn" href="#/entry/${m.id}" aria-label="Edit shots">${icon('pen')}</a></div><div class="stable">${table}</div></div>
    ${m.reviewNotes && m.reviewNotes.length ? `<div class="card"><strong>Review notes</strong>${m.reviewNotes.map(n => `<p class="hint">${esc(n)}</p>`).join('')}</div>` : ''}
    <div class="card"><div class="card-h"><strong>Scorecard photo</strong></div>
      ${photoUrl ? `<img class="photo" src="${photoUrl}" alt="Scorecard photo for ${fmtDate(m.date)}">` : '<p class="hint">No photo. Add one by editing the shots.</p>'}
      <button class="btn sec" id="dph" ${photoUrl ? '' : 'disabled'}>${icon('bin', 18)} Delete photo</button></div>
    <button class="btn danger-out" id="dm">${icon('bin', 18)} Delete match</button>`, { back: '#/', tab: 'other' });

  document.getElementById('ty').onchange = async e => { await data.saveMatch({ ...m, type: e.target.value ? Number(e.target.value) : null }); toast('Match type saved'); };
  document.getElementById('dph').onclick = async () => {
    if (await confirmBox('Delete this photo?', 'The match and its scores stay.', 'Delete photo', true)) { await data.deletePhoto(id); toast('Photo deleted'); matchDetail(id); }
  };
  document.getElementById('dm').onclick = async () => {
    if (await confirmBox('Delete this match?', "Its scores and photo go too. This can't be undone.", 'Delete match', true)) { await data.deleteMatch(id); toast('Match deleted'); location.hash = '#/'; }
  };
}

async function settings() {
  const [profile, meta, matches] = await Promise.all([data.getProfile(), data.getMeta(), data.listMatches()]);
  const types = typesWithMeanings(profile);
  page(`<h1>Settings</h1>
    <h2 class="sec">You</h2>
    <div class="card"><label class="fld">Champion's nickname<input id="nn" class="inp" maxlength="30" value="${esc(profile.nickname)}"></label>
      <p class="hint">This is your custom name, shown across MyChampion. Pick a nickname; it doesn't need to be your real name.</p>
      <label class="fld">Target score<input id="tg" class="inp num" inputmode="numeric" value="${profile.target}"></label>
      <p class="err" id="pe" hidden></p><button class="btn pri" id="ps">Save</button></div>
    <h2 class="sec">Pathway</h2>
    <div class="card"><label class="fld">Date you joined the club<input type="date" id="jd" class="inp" value="${profile.joinDate}" max="${todayStr()}"></label>
      <label class="fld">Probationary Pistol Licence issue date (once you have it)<input type="date" id="ld" class="inp" value="${profile.licenceDate}" max="${todayStr()}"></label>
      <p class="hint">Your milestone dates are worked out from these. You can correct them any time.</p><button class="btn pri" id="pws">Save pathway dates</button></div>
    <h2 class="sec">What match types mean</h2>
    <div class="card">${types.map(t => `<label class="fld trow2">${typeBadge(types, t.id)}<input class="inp" data-t="${t.id}" maxlength="40" value="${esc(profile.typeMeanings[t.id] || '')}" placeholder="${esc(data.DEFAULT_TYPES[t.id - 1].meaning)}"></label>`).join('')}
      <p class="hint">Leave a box empty to use the standard meaning.</p><button class="btn pri" id="ts">Save meanings</button></div>
    <h2 class="sec">Your data</h2>
    <div class="card"><p>Your matches and photos are stored only on this device. Nothing is sent anywhere, and no one else, including the app's owner, can see them.</p>
      <p class="hint">If this device is lost or reset, anything not in a backup is gone. Download a backup at least once a month, and keep it somewhere safe, such as your cloud storage.</p>
      <p><strong>Last backup:</strong> ${meta.lastExport ? fmtDate(meta.lastExport.slice(0, 10)) : 'never'} · ${matches.length} ${matches.length === 1 ? 'match' : 'matches'} on this device</p>
      <button class="btn pri" id="ex">${icon('download')} Download backup</button>
      <label class="btn sec">${icon('upload')} Restore from a backup file<input type="file" id="im" accept="application/json,.json" hidden></label>
      <p class="hint">Restoring adds the matches from the file. A match already on this device is replaced only if the file's copy is newer. Use this to move your matches to another device.</p></div>
    <div class="card"><strong>Delete everything on this device</strong><p class="hint">Removes all matches, photos and settings from this device. Download a backup first if you want to keep them.</p>
      <button class="btn danger-out" id="del">${icon('bin', 18)} Delete everything</button></div>
    <p class="hint c">MyChampion · personal release · version ${window.MC_VERSION}</p>`, { tab: 'other' });

  document.getElementById('ps').onclick = async () => {
    const nn = document.getElementById('nn').value.trim(), tg = Number(document.getElementById('tg').value.trim()), e = document.getElementById('pe');
    if (nn.length < 1 || nn.length > 30) { e.textContent = 'Choose a nickname of 1 to 30 characters.'; e.hidden = false; return; }
    if (!Number.isInteger(tg) || tg < 1 || tg > 600) { e.textContent = 'Enter a whole number from 1 to 600.'; e.hidden = false; return; }
    await data.saveProfile({ ...profile, nickname: nn, target: tg }); toast('Saved'); settings();
  };
  document.getElementById('pws').onclick = async () => {
    await data.saveProfile({ ...profile, joinDate: document.getElementById('jd').value, licenceDate: document.getElementById('ld').value }); toast('Pathway dates saved'); settings();
  };
  document.getElementById('ts').onclick = async () => {
    const tm = {};
    document.querySelectorAll('[data-t]').forEach(i => { const v = i.value.trim(); if (v) tm[i.dataset.t] = v.slice(0, 40); });
    await data.saveProfile({ ...profile, typeMeanings: tm }); toast('Meanings saved'); settings();
  };
  document.getElementById('ex').onclick = async () => { await downloadBackup(); settings(); };
  document.getElementById('im').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const r = await data.importAll(await f.text());
      toast(`Restored: ${r.added} added, ${r.updated} updated${r.skipped ? `, ${r.skipped} already up to date` : ''}`);
      settings();
    } catch (err) { toast(err.message || "This file isn't a MyChampion backup."); }
  };
  document.getElementById('del').onclick = async () => {
    if (!(await confirmBox('Delete everything on this device?', "All matches, photos and settings on this device are removed. This can't be undone.", 'Delete everything', true))) return;
    await data.deleteEverything(); toast('Everything deleted'); location.hash = '#/'; route();
  };
}


// ---------- pathway (licence and competition milestones, attendance) ----------
// base: 'join' = date joined the club, 'lic' = Probationary Pistol Licence issue date. ongoing: open from the start.
const MILESTONES = [
  { id: 'L1', track: 'licence', base: 'join', mo: 0, goal: 'Joined the club: probation starts', who: 'Pistol Club', rule: 'Club rule', auto: true, note: 'Done automatically from the date you joined, set in Settings' },
  { id: 'L2', track: 'licence', base: 'join', mo: 6, ongoing: true, goal: 'Supervised club training, at least monthly', who: 'Pistol Club', rule: 'Club rule' },
  { id: 'L3', track: 'licence', base: 'join', mo: 5, goal: 'Safe Handling Certificate', who: 'Pistol Club', rule: 'Club rule', note: 'Date estimated; confirm with the club' },
  { id: 'L4', track: 'licence', base: 'join', mo: 6, goal: 'Club sign-off and licence application', who: 'Pistol Club, then Firearms Registry', rule: 'Club rule', note: '6-month probation; confirm with the club' },
  { id: 'L5', track: 'licence', base: 'lic', mo: 0, goal: 'Probationary Pistol Licence issued, 12 months', who: 'Firearms Registry', rule: 'Law', note: 'Add the issue date in Settings once you have it' },
  { id: 'L6', track: 'licence', base: 'lic', mo: 6, goal: 'Pistol safety course and 3 recorded competition shoots', who: 'Pistol Club, then Firearms Registry', rule: 'Law' },
  { id: 'L7', track: 'licence', base: 'lic', mo: 6, goal: 'Safe storage inspection', who: 'Local police', rule: 'Law' },
  { id: 'L8', track: 'licence', base: 'lic', mo: 9, goal: 'Apply for the full Category H licence', who: 'Firearms Registry', rule: 'Law' },
  { id: 'L9', track: 'licence', base: 'lic', mo: 12, goal: 'Full Category H licence, 5 years', who: 'Firearms Registry', rule: 'Law' },
  { id: 'C1', track: 'competition', base: 'join', mo: 6, ongoing: true, goal: 'Average your target score per match', who: 'Your target', rule: 'Personal' },
  { id: 'C2', track: 'competition', base: 'lic', mo: 6, goal: 'Permit to Acquire, up to 2 pistols', who: 'Firearms Registry', rule: 'Law' },
  { id: 'C3', track: 'competition', base: 'lic', mo: 7, goal: 'Own air pistol registered', who: 'Firearms Registry', rule: 'Law' },
  { id: 'C4', track: 'competition', base: 'year', ongoing: true, goal: '6 competition matches a year, reported at the end of June', who: 'Pistol Club, then Firearms Registry', rule: 'Law' },
];
const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`; };
function yearStart() { const t = todayStr(); const y = Number(t.slice(0, 4)); return t.slice(5) >= '07-01' ? `${y}-07-01` : `${y - 1}-07-01`; }
function msState(profile) {
  const today = todayStr();
  const done = profile.msDone || {};
  const rows = MILESTONES.map(x => {
    const baseDate = x.base === 'join' ? profile.joinDate : x.base === 'lic' ? profile.licenceDate : null;
    const due = baseDate ? addMonths(baseDate, x.mo) : null;
    const when = x.base === 'year' ? 'Every year' : due ? fmtDate(due) : x.base === 'lic' ? (x.mo ? `Licence +${x.mo} mo` : 'To confirm') : 'Set your club date';
    return { ...x, due, when, doneOn: x.auto ? (baseDate || null) : (done[x.id] || null) };
  });
  for (const track of ['licence', 'competition']) {
    const t = rows.filter(r => r.track === track);
    const waiting = r => r.base === 'lic' && !profile.licenceDate && r.id !== 'L5';
    const firstOpen = t.find(r => !r.doneOn && !r.ongoing && !waiting(r));
    for (const r of t) {
      if (r.doneOn) r.status = 'done';
      else if (r.due && r.due < today && r.base !== 'year') r.status = 'behind';
      else if (!waiting(r) && (r.ongoing || r === firstOpen)) r.status = 'now';
      else r.status = 'later';
    }
  }
  return rows;
}
const COMP_TYPES = [2, 3, 4, 5, 6];
async function milestonesPage(track) {
  const [profile, matches] = await Promise.all([data.getProfile(), data.listMatches()]);
  const rows = msState(profile).filter(r => r.track === track);
  const nDone = rows.filter(r => r.doneOn).length;
  const label = { done: 'Done', now: 'Open now', behind: 'Behind', later: 'Not open yet' };
  const extra = r => {
    if (r.id === 'C1') { const last = matches.slice(0, 5); return last.length ? `<span class="ms-x">Your average over the last ${last.length} ${last.length === 1 ? 'match' : 'matches'}: ${Math.round(last.reduce((a, m) => a + total(m.shots), 0) / last.length)} / 600 · target ${profile.target}</span>` : ''; }
    if (r.id === 'C4') { const ys = yearStart(); const n = matches.filter(m => m.date >= ys && COMP_TYPES.includes(m.type)).length; const untagged = matches.filter(m => m.date >= ys && !m.type).length;
      return `<span class="ms-x">${n} of 6 since ${fmtDate(ys)}${untagged ? ` · ${untagged} ${untagged === 1 ? 'match has' : 'matches have'} no match type yet` : ''}</span>`; }
    return r.note ? `<span class="ms-x">${esc(r.note)}</span>` : '';
  };
  const list = rows.map(r => `<li class="ms ${r.status}">
      <span class="ms-w">${r.doneOn ? `${icon('check', 14)} ${fmtDate(r.doneOn)}` : esc(r.when)}<em>${label[r.status]}</em></span>
      <span class="ms-g">${esc(r.goal)}<span class="ms-o">${esc(r.who)} · <span class="rule">${r.rule}</span></span>${extra(r)}</span>
      ${r.auto ? '<span class="ms-t"></span>' : `<label class="ms-t" aria-label="Done: ${esc(r.goal)}"><input type="checkbox" data-ms="${r.id}"${r.doneOn ? ' checked' : ''}></label>`}</li>`).join('');
  const needDate = !profile.joinDate ? `<div class="card warn"><strong>Add the date you joined the club</strong><p class="hint">Milestone dates are worked out from it.</p><a class="btn sec" href="#/settings">Go to Settings</a></div>` : '';
  page(`<h1>${track === 'licence' ? 'Licence milestones' : 'Competition milestones'}</h1>
    <p class="hint">${nDone} of ${rows.length} done · tick a step when it's done</p>
    ${needDate}
    <div class="card"><ul class="mslist">${list}</ul></div>
    <p class="hint">Law steps follow NSW firearms rules; Club rule steps follow Pistol Club's handout. This tracker is a guide only: check dates with the club and the Firearms Registry.</p>`);
  document.querySelectorAll('[data-ms]').forEach(cb => cb.onchange = async () => {
    const p = await data.getProfile(); const md = { ...(p.msDone || {}) };
    const r = rows.find(x => x.id === cb.dataset.ms);
    if (cb.checked) md[cb.dataset.ms] = r.due && r.due <= todayStr() && !r.ongoing ? r.due : todayStr(); else delete md[cb.dataset.ms];
    await data.saveProfile({ ...p, msDone: md }); milestonesPage(track);
  });
}
async function attendancePage() {
  const [profile, matches] = await Promise.all([data.getProfile(), data.listMatches()]);
  const now = todayStr().slice(0, 7);
  const first = [profile.joinDate, ...matches.map(m => m.date)].filter(Boolean).sort()[0];
  let months = [];
  if (first) { let k = first.slice(0, 7); while (k <= now) { months.push(k); k = addMonths(k + '-01', 1).slice(0, 7); } }
  const has = new Set(matches.map(m => m.date.slice(0, 7)));
  const count = k => matches.filter(m => m.date.startsWith(k)).length;
  const years = [...new Set(months.map(k => k.slice(0, 4)))];
  const body = months.length ? years.map(y => `<h2 class="sec">${y}</h2><div class="months">${months.filter(k => k.startsWith(y)).map(k => {
      const on = has.has(k), cur = k === now; const c = count(k);
      return `<span class="month ${on ? 'on' : cur ? 'cur' : 'off'}" title="${c} ${c === 1 ? 'match' : 'matches'}">${MONTHS[Number(k.slice(5)) - 1]}${on ? ` · ${c}` : ''}</span>`; }).join('')}</div>`).join('')
    : `<p class="hint">Your months appear after your first match, or once you add the date you joined the club in Settings.</p>`;
  const past = months.filter(k => k < now), missed = past.filter(k => !has.has(k)).length;
  page(`<h1>Attendance</h1>
    <p class="hint">${months.filter(k => has.has(k)).length} of ${months.length} ${months.length === 1 ? 'month' : 'months'} with a match${missed ? ` · ${missed} missed` : ''}</p>
    <div class="card">${body}<p class="hint" style="margin-top:12px"><span class="month on">Blue</span> a month with a match · <span class="month off">Red</span> a past month without one · Club rule: practise at least once a month.</p></div>`);
}


// ---------- key dates pop-up: shown once when the club date is missing ----------
async function keyDatesPrompt() {
  const [profile, meta] = await Promise.all([data.getProfile(), data.getMeta()]);
  if (profile.joinDate || meta.keyDatesAsked || document.querySelector('.modal-back')) return;
  const d = document.createElement('div');
  d.className = 'modal-back';
  d.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="kdt"><h2 id="kdt">Your key dates</h2>
    <p class="hint">Your licence and competition milestones are worked out from these dates. You can change them any time in Settings.</p>
    <label class="fld">Date you joined the club<input type="date" id="kj" class="inp" max="${todayStr()}"></label>
    <label class="fld">Probationary Pistol Licence issue date<input type="date" id="kl" class="inp" max="${todayStr()}"></label>
    <p class="hint">Leave the licence date empty if you don't have your licence yet.</p><p class="err" id="kde" hidden></p>
    <div class="row2"><button class="btn sec" data-a="skip">Later</button><button class="btn pri" data-a="save">Save dates</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector('#kj').focus();
  d.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'save') {
      const j = d.querySelector('#kj').value, l = d.querySelector('#kl').value;
      if (!j) { const er = d.querySelector('#kde'); er.textContent = 'Add the date you joined the club, or tap Later.'; er.hidden = false; return; }
      const p = await data.getProfile(); await data.saveProfile({ ...p, joinDate: j, licenceDate: l || p.licenceDate });
      toast('Key dates saved');
    }
    await data.setMeta({ keyDatesAsked: true }); d.remove(); route();
  });
}

// ---------- router ----------
async function route() {
  document.onkeydown = null;
  const h = location.hash || '#/';
  let m;
  try {
    if (h === '#/' || h === '#') await home();
    else if (h === '#/entry') await entry(null);
    else if ((m = h.match(/^#\/entry\/(.+)$/))) await entry(decodeURIComponent(m[1]));
    else if ((m = h.match(/^#\/match\/(.+)$/))) await matchDetail(decodeURIComponent(m[1]));
    else if (h === '#/settings') await settings();
    else if (h === '#/licence') await milestonesPage('licence');
    else if (h === '#/competition') await milestonesPage('competition');
    else if (h === '#/attendance') await attendancePage();
    else location.hash = '#/';
    if (!/^#\/entry/.test(location.hash || '#/')) await keyDatesPrompt();
  } catch (err) {
    console.error(err);
    $app.innerHTML = `<main class="main"><h1>Something went wrong</h1><p>${esc(err.message)}</p><a class="btn pri" href="#/">Back to the main page</a></main>`;
  }
}
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js');
