// Keeps everything on this device, in localStorage, one key per collection. Course maps are big, so they live in IndexedDB
// and are held in memory; they still show up in the settings collection as green-<hole>.
const store = (() => {
  const listeners = {};
  const small = k => JSON.parse(localStorage.getItem('golf:' + k) || '{}');
  let maps = {}, db = null;
  const big = (k, id) => k === 'settings' && id.startsWith('green-') && id !== 'green-speeds', read = k => k === 'settings' ? { ...small(k), ...maps } : small(k);
  const tx = f => new Promise((ok, no) => { const t = db.transaction('maps', 'readwrite'); f(t.objectStore('maps')); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  const saved = () => localStorage.setItem('golf-saved', String(Date.now()));
  const emit = k => (listeners[k] || []).forEach(f => f());
  const put = (k, all) => localStorage.setItem('golf:' + k, JSON.stringify(all)), write = (k, all) => { put(k, all); saved(); emit(k); };
  // Opens the maps, moving over any that an older version left in localStorage. They leave there only once safely copied.
  const ready = new Promise(ok => { try { const q = indexedDB.open('golf-maps', 1); q.onupgradeneeded = () => q.result.createObjectStore('maps'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch (e) { ok(null); } }).then(async d => {
    if (!d) return; db = d;
    try {
      const o = db.transaction('maps').objectStore('maps'), get = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }), [ids, all] = await Promise.all([get(o.getAllKeys()), get(o.getAll())]);
      const had = Object.fromEntries(ids.map((id, i) => [id, all[i]])), old = Object.entries(small('settings')).filter(([id]) => big('settings', id));
      if (old.length) await tx(o => old.forEach(([id, d]) => o.put(d, id)));
      maps = { ...had, ...Object.fromEntries(old) };
      if (old.length) put('settings', Object.fromEntries(Object.entries(small('settings')).filter(([id]) => !big('settings', id))));
      if (Object.keys(maps).length) emit('settings');
    } catch (e) { db = null; }
  });
  return {
    collection: k => ({
      onSnapshot(cb, fail) {
        const f = () => {
          try { const all = read(k); cb({ docs: Object.keys(all).map(id => ({ id, data: () => all[id] })) }); }
          catch (e) { fail && fail(e); }
        };
        (listeners[k] ||= []).push(f); f();
      }
    }),
    doc: path => {
      const [k, id] = path.split('/');
      return {
        async set(d) {
          if (big(k, id)) { await ready; if (db) { await tx(o => o.put(d, id)); maps = { ...maps, [id]: d }; saved(); return emit(k); } }
          write(k, { ...small(k), [id]: d });
        },
        async delete() {
          if (big(k, id)) { await ready; if (db) { await tx(o => o.delete(id)); const { [id]: gone, ...rest } = maps; maps = rest; saved(); return emit(k); } }
          const all = small(k); delete all[id]; write(k, all);
        }
      };
    },
    // Saves a whole file of course maps in one step.
    async maps(list) {
      await ready; const m = list.map(x => ['green-' + x.id, x]);
      if (!db) return write('settings', { ...small('settings'), ...Object.fromEntries(m) });
      await tx(o => m.forEach(([id, d]) => o.put(d, id))); maps = { ...maps, ...Object.fromEntries(m) }; saved(); emit('settings');
    },
    // Merges a backup in: entries with the same id are replaced, the rest are kept.
    async restore(data) {
      await ready;
      for (const k in data) {
        const all = data[k].map(({ id, ...d }) => [id, big(k, id) ? { ...d, id: id.slice(6) } : d]), m = db ? all.filter(([id]) => big(k, id)) : [];
        if (m.length) { await tx(o => m.forEach(([id, d]) => o.put(d, id))); maps = { ...maps, ...Object.fromEntries(m) }; }
        write(k, { ...small(k), ...Object.fromEntries(all.filter(e => !m.includes(e))) });
      }
    }
  };
})();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) {
  // When a new version takes over, reload once to show it. Half-typed rounds are kept as a draft.
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    // iPhone resumes the app without loading it again, so look for updates then too.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
