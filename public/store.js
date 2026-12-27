// Keeps everything on this device, in localStorage, one key per collection.
const store = (() => {
  const listeners = {};
  const read = k => JSON.parse(localStorage.getItem('golf:' + k) || '{}');
  const emit = k => (listeners[k] || []).forEach(f => f());
  const write = (k, all) => { localStorage.setItem('golf:' + k, JSON.stringify(all)); localStorage.setItem('golf-saved', String(Date.now())); emit(k); };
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
        async set(d) { write(k, { ...read(k), [id]: d }); },
        async delete() { const all = read(k); delete all[id]; write(k, all); }
      };
    },
    // Merges a backup in: entries with the same id are replaced, the rest are kept.
    restore(data) {
      for (const k in data) write(k, { ...read(k), ...Object.fromEntries(data[k].map(({ id, ...d }) => [id, d])) });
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
