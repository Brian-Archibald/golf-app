// Swing section. Photos live in IndexedDB on this device, apart from the round data.
(() => {
  const $ = i => document.getElementById(i), POS = ['P1','P2','P3','P4','P5','P6','P7','P8','P9','P10'];
  const FULL = { P1:'Setup', P2:'Shaft level, back', P3:'Lead arm level, back', P4:'Top', P5:'Lead arm level, down', P6:'Shaft level, down', P7:'Impact', P8:'Shaft level, through', P9:'Lead arm level, through', P10:'Finish' };
  const CHIP = { P1:'Setup', P4:'Top', P7:'Impact', P8:'Just after' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const pad = n => String(n).padStart(2, '0'), iso = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const nice = s => new Date(s + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const say = t => { $('swmsg').textContent = t; };
  let all = [], pick = { a: '', b: '', p: 'P1' }, draw = '', stacked = false, pending = [];
  const urls = new Map(), url = (s, p) => { const k = s.id + p; if (!urls.has(k)) urls.set(k, URL.createObjectURL(s.photos[p])); return urls.get(k); };

  const open = new Promise((ok, no) => {
    const r = indexedDB.open('golf-swings', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('swings', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const run = async (mode, f) => { const db = await open; return new Promise((ok, no) => { const t = db.transaction('swings', mode), q = f(t.objectStore('swings')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  const save = async s => { try { await run('readwrite', o => o.put(s)); say(''); return true; } catch (e) { say('That did not save. Your phone may be out of space.'); return false; } };

  // Every picture is redrawn as a JPEG of at most 1400 px, which also rejects anything that is not an image.
  async function shrink(blob) {
    const u = URL.createObjectURL(blob);
    try {
      const im = new Image(); im.src = u; await im.decode();
      const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('image')), 'image/jpeg', .85));
    } finally { URL.revokeObjectURL(u); }
  }
  const name = s => `${nice(s.date)}, ${s.club || 'club not set'}, ${s.angle}`;

  function choose() {
    const has = id => all.some(s => s.id === id);
    if (!has(pick.b)) pick.b = all[0]?.id || '';
    if (pick.a && !has(pick.a)) pick.a = '';
    if (!pick.a && !pick.touched) { const b = all.find(s => s.id === pick.b); pick.a = b && all.find(s => s.id !== b.id && s.angle === b.angle && s.kind === b.kind && s.date <= b.date)?.id || ''; }
  }
  function shapes(s, p) {
    return ((s.lines || {})[p] || []).map(l => {
      const at = `fill="none" stroke="#ffe14d" stroke-width="9" stroke-linecap="round"`;
      if (l.t === 'c') return `<circle cx="${+l.x1}" cy="${+l.y1}" r="${Math.hypot(l.x2 - l.x1, l.y2 - l.y1)}" ${at}/>`;
      const deg = Math.round(Math.atan2(Math.abs(l.x2 - l.x1), Math.abs(l.y2 - l.y1)) * 180 / Math.PI), top = l.y1 < l.y2 ? [l.x1, l.y1] : [l.x2, l.y2];
      return `<line x1="${+l.x1}" y1="${+l.y1}" x2="${+l.x2}" y2="${+l.y2}" ${at}/><text x="${Math.min(840, Math.max(10, top[0] + 16))}" y="${Math.max(80, top[1] - 10)}" font-size="80" font-weight="600" fill="#ffe14d" stroke="#000" stroke-width="8" paint-order="stroke">${deg}°</text>`;
    }).join('');
  }
  function view() {
    const get = id => all.find(s => s.id === id), a = get(pick.a), b = get(pick.b), on = [a, b].filter(Boolean);
    $('swcmp').hidden = !all.length; $('swnone').hidden = !!all.length; if (!all.length) return;
    const opt = (sel, none) => (none ? '<option value="">None</option>' : '') + all.map(s => `<option value="${esc(s.id)}" ${s.id === sel ? 'selected' : ''}>${esc(name(s))}</option>`).join('');
    $('swa').innerHTML = opt(pick.a, true); $('swb').innerHTML = opt(pick.b);
    const ps = POS.filter(p => on.some(s => s.photos[p])); if (!ps.includes(pick.p)) pick.p = ps[0];
    const chip = on.every(s => s.kind === 'chip');
    $('swpos').innerHTML = ps.map(p => `<button data-p="${p}" aria-pressed="${p === pick.p}">${chip ? CHIP[p] || p : p}</button>`).join('');
    $('swname').textContent = (chip ? CHIP : FULL)[pick.p] || '';
    $('swpics').style.gridTemplateColumns = on.length > 1 && !stacked ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)';
    $('swpics').innerHTML = on.map(s => `<figure><div class="pic" data-id="${esc(s.id)}">${s.photos[pick.p] ? `<img src="${url(s, pick.p)}" alt="${pick.p}, ${esc(name(s))}"><svg></svg>` : '<p class="m">No photo for this position</p>'}</div><figcaption>${nice(s.date)}<br><small>${esc(s.thought || '')}</small></figcaption></figure>`).join('');
    $('swpics').querySelectorAll('img').forEach(im => { const f = () => { const g = im.nextElementSibling, s = get(im.parentNode.dataset.id); g.setAttribute('viewBox', `0 0 1000 ${1000 * im.naturalHeight / im.naturalWidth}`); g.innerHTML = shapes(s, pick.p); g.style.touchAction = draw ? 'none' : 'auto'; g.style.pointerEvents = draw ? 'auto' : 'none'; }; im.complete && im.naturalWidth ? f() : im.onload = f; });
    for (const t of ['l', 'c']) $('sw' + t).setAttribute('aria-pressed', draw === t);
    $('swstack').hidden = on.length < 2; $('swstack').textContent = stacked ? 'Side by side' : 'Larger, stacked';
    $('swtip').textContent = draw ? 'Drag on a photo to draw. Tap the button again to scroll normally.' : '';
  }
  function list() {
    $('swlist').innerHTML = all.map(s => `<div style="padding:12px 0;border-top:1px solid var(--line)"><b>${esc(name(s))}</b>${s.kind === 'chip' ? ' (chip)' : ''}<br><small>${Object.keys(s.photos).length} photos</small><label style="margin:8px 0">Swing thought<input data-t="${esc(s.id)}" id="th-${esc(s.id)}" maxlength="120" value="${esc(s.thought || '')}"></label><div class="row"><button data-x="${esc(s.id)}">Save swing file</button><button data-d="${esc(s.id)}">Delete</button></div></div>`).join('');
  }
  async function load() {
    try { all = (await run('readonly', o => o.getAll())).sort((x, y) => x.date < y.date ? 1 : x.date > y.date ? -1 : y.at - x.at); } catch (e) { return say('Could not open your swing photos. Close the app and open it again.'); }
    choose(); view(); list();
  }

  /* add */
  const toData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  function fromData(d) { const m = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(d); if (!m) throw new Error('photo'); return new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt())], { type: 'image/' + m[1] }); }
  $('swfile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; say('Adding your swing');
    try {
      const d = JSON.parse(await f.text()), s = d.swing;
      if (d.type !== 'golf-swing' || !s || !/^[\w-]{1,60}$/.test(s.id) || !/^\d{4}-\d\d-\d\d$/.test(s.date)) throw new Error('file');
      const photos = {}; for (const p of POS) if (d.photos[p]) photos[p] = await shrink(fromData(d.photos[p]));
      if (!Object.keys(photos).length) throw new Error('file');
      const lines = {}; for (const p of POS) if (Array.isArray(s.lines?.[p])) lines[p] = s.lines[p].slice(0, 30).map(l => ({ t: l.t === 'c' ? 'c' : 'l', x1: +l.x1 || 0, y1: +l.y1 || 0, x2: +l.x2 || 0, y2: +l.y2 || 0 }));
      const o = { id: s.id, date: s.date, club: String(s.club || '').slice(0, 30), angle: s.angle === 'Face-on' ? 'Face-on' : 'Down the line', kind: s.kind === 'chip' ? 'chip' : 'full', thought: String(s.thought || '').slice(0, 120), at: Date.now(), photos, lines };
      forget(o.id); if (await save(o)) { pick = { a: '', b: o.id, p: 'P1' }; await load(); toast('Swing added'); }
    } catch (err) { say('That is not a swing file, or it is damaged.'); }
  };
  $('swphotos').onchange = async e => {
    const fs = [...e.target.files].slice(0, 10); e.target.value = ''; if (!fs.length) return; say('Reading photos'); pending.forEach(x => URL.revokeObjectURL(x.u)); pending = [];
    try { for (const f of fs) { const blob = await shrink(f), m = /^p0?(10|[1-9])\b/i.exec(f.name); pending.push({ blob, u: URL.createObjectURL(blob), p: m ? 'P' + m[1] : '' }); } } catch (err) { pending = []; return say('One of those photos could not be read.'); }
    const chip = $('swkind').value === 'chip', order = chip && pending.length <= 4 ? Object.keys(CHIP) : POS;
    pending.forEach((x, i) => { if (!x.p) x.p = order[i]; }); say(''); queue();
  };
  function queue() {
    $('swq').hidden = !pending.length;
    $('swthumbs').innerHTML = pending.map((x, i) => `<div><img src="${x.u}" alt="Photo ${i + 1}"><select data-i="${i}" aria-label="Position of photo ${i + 1}">${POS.map(p => `<option ${p === x.p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>`).join('');
  }
  $('swthumbs').onchange = e => { pending[+e.target.dataset.i].p = e.target.value; };
  $('swsave').onclick = async () => {
    if (new Set(pending.map(x => x.p)).size < pending.length) return toast('Two photos have the same position');
    const o = { id: 's' + Date.now().toString(36), date: $('swdate').value || iso(), club: $('swclub').value.trim(), angle: $('swangle').value, kind: $('swkind').value, thought: $('swthought').value.trim(), at: Date.now(), photos: Object.fromEntries(pending.map(x => [x.p, x.blob])), lines: {} };
    if (await save(o)) { pending.forEach(x => URL.revokeObjectURL(x.u)); pending = []; queue(); for (const i of ['swdate', 'swclub', 'swthought']) $(i).value = ''; pick = { a: '', b: o.id, p: 'P1' }; await load(); toast('Swing added'); }
  };
  const forget = id => { for (const [k, u] of urls) if (POS.some(p => k === id + p)) { URL.revokeObjectURL(u); urls.delete(k); } };

  /* list */
  $('swlist').onchange = e => { const s = all.find(x => x.id === e.target.dataset.t); if (s) { s.thought = e.target.value.trim(); save(s); view(); } };
  $('swlist').onclick = async e => {
    const { x, d } = e.target.dataset;
    if (d) { const s = all.find(q => q.id === d); try { await run('readwrite', o => o.delete(d)); } catch (err) { return say('That did not delete. Try again.'); } forget(d); await load(); toast('Swing deleted', async () => { await save(s); load(); }); }
    if (x) {
      const { photos, ...s } = all.find(q => q.id === x), out = {}; for (const p in photos) out[p] = await toData(photos[p]);
      const n = `swing-${s.date}-${[s.club, s.angle].filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`, f = new File([JSON.stringify({ type: 'golf-swing', v: 1, swing: s, photos: out })], n, { type: 'application/json' });
      try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (err) { if (err.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = n; a.click();
    }
  };

  /* compare and draw */
  $('swa').onchange = () => { pick.a = $('swa').value; pick.touched = true; view(); };
  $('swb').onchange = () => { pick.b = $('swb').value; view(); };
  $('swpos').onclick = e => { if (e.target.dataset.p) { pick.p = e.target.dataset.p; view(); } };
  $('swl').onclick = () => { draw = draw === 'l' ? '' : 'l'; view(); };
  $('swc').onclick = () => { draw = draw === 'c' ? '' : 'c'; view(); };
  $('swstack').onclick = () => { stacked = !stacked; view(); };
  let last = null, cur = null;
  $('swu').onclick = () => { const on = [pick.a, pick.b].map(i => all.find(s => s.id === i)).filter(s => s?.lines?.[pick.p]?.length), s = on.find(q => q.id === last) || on[0]; if (!s) return toast('No lines on this position'); s.lines[pick.p].pop(); save(s); view(); };
  const at = (g, e) => { const r = g.getBoundingClientRect(), k = 1000 / r.width; return [Math.round((e.clientX - r.left) * k), Math.round((e.clientY - r.top) * k)]; };
  $('swpics').addEventListener('pointerdown', e => {
    const g = e.target.closest('svg'); if (!g || !draw) return; e.preventDefault(); g.setPointerCapture(e.pointerId);
    const s = all.find(q => q.id === g.parentNode.dataset.id), [x, y] = at(g, e); s.lines ||= {}; const l = { t: draw, x1: x, y1: y, x2: x, y2: y }; (s.lines[pick.p] ||= []).push(l); cur = { g, s, l, p: pick.p };
  });
  $('swpics').addEventListener('pointermove', e => { if (cur) { [cur.l.x2, cur.l.y2] = at(cur.g, e); cur.g.innerHTML = shapes(cur.s, cur.p); } });
  const end = () => { if (!cur) return; const { s, l, p } = cur; if (Math.hypot(l.x2 - l.x1, l.y2 - l.y1) < 20) s.lines[p].pop(); else last = s.id; cur = null; save(s); view(); };
  $('swpics').addEventListener('pointerup', end); $('swpics').addEventListener('pointercancel', end);
  load();
})();
