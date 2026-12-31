// Green speed. Times a putt out and back on a flat spot, works out the speed, and keeps a reading per course.
(() => {
  // Speeds people have reported, looked up Dec 28, 2026: a starting number, then what was said. Reports are single days, often old.
  const B = [10, 'Reported at 9 to 11 by the resort’s superintendent, and around 10 by architect Tom Doak. Wind and season change it.'], T = [10.5, 'The SCGA put everyday play at 10 to 11. Tour week runs about 12.5.'];
  const SEEN = {
    NR: [11, 'From you, Dec 31, 2026: around 11, a bit over 10 in the morning, and closer to 12 later in the day in summer.', [['Morning', 10], ['Most of the day', 11], ['Later in the day, summer', 12]]],
    'bandon-dunes': B, 'pacific-dunes': B, 'bandon-trails': B, 'old-macdonald': B, 'sheep-ranch': B, 'torrey-south': T, 'torrey-north': T,
    aviara: [11, 'Listed at 11.5 for the 2022 LPGA event. A visitor said about 11.'], maderas: [11, 'A golfer said about 11 in 2023. Another once said over 12.'],
    'monarch-beach': [10, 'An old review said 10. Later ones say medium-fast.'], 'sterling-hills': [9.5, 'A golfer said about 9.5 some years ago. Others say moderate to fast.'],
    'coyote-hills': [9.5, 'Golfers have said anywhere from 8 to 12, most often about 9.'], wilshire: [12, 'Kept at 12 to 12.5 for the LPGA, and a visitor said 12. That was before the 2025 restoration.'],
    'strawberry-farms': [9.5, 'No solid number. Golfers disagree, from slow to fast, so this is an estimate.'], mulholland: [9, 'No number found. Early 2026 reviews called the Canyon greens slow to medium-slow, once just after aeration, so this is an estimate.'], 'oak-creek': [9.5, 'Golfers have said 8.7 to 10.5. A November 2026 review called it medium.']
  };
  const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  let list = [], rolls = [], from = null, took = 0, tick = 0;
  // A stimpmeter lets the ball go at 6 feet a second. A ball slowing evenly to a stop over D feet in T seconds slows at 2D/T², so its reading would be 9T²/D.
  const reading = r => 9 * r.t * r.t / r.d, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  // Uphill and downhill cancel out this way, even on a slight slope.
  const result = () => { const [a, b] = [0, 1].map(k => rolls.filter((_, i) => i % 2 === k).map(reading)); return a.length && b.length ? 2 * mean(a) * mean(b) / (mean(a) + mean(b)) : null; };
  const half = v => Math.min(14, Math.max(7, Math.round(v * 2) / 2)), names = () => ({ NR: 'North Ranch', ...Object.fromEntries(Object.entries(courseList()).filter(([, c]) => !c.of).map(([k, c]) => [k, c.club || c.name])) });
  const use = v => { $('gsp').value = half(v); $('gsp').dispatchEvent(new Event('change')); };
  const part = t => +t.slice(0, 2) < 12 ? 'Morning' : 'Afternoon';
  function draw() {
    const N = names(), opts = Object.entries(N).map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join(''), c = $('spc').value || courseList()[courseNow()]?.of || courseNow(); if ($('spc').dataset.k !== opts) { $('spc').innerHTML = opts; $('spc').dataset.k = opts; } $('spc').value = N[c] ? c : 'NR';
    const mine = list.filter(x => x.c === $('spc').value).sort((a, b) => a.at < b.at ? 1 : -1), by = ['Morning', 'Afternoon'].map(p => [p, mine.filter(x => part(x.at.slice(11)) === p)]).filter(x => x[1].length);
    $('spsum').innerHTML = by.length ? by.map(([p, a]) => { const v = mean(a.map(x => x.v)); return `<div class="l"><span>${p}: <b>${v.toFixed(1)}</b> from ${a.length} ${a.length === 1 ? 'reading' : 'readings'}</span><button data-use="${v}">Use ${half(v)}</button></div>`; }).join('') : '<p class="m">None of your own readings here yet.</p>'; const e = SEEN[$('spc').value]; $('spsum').innerHTML += e?.[2] ? e[2].map(([n, v]) => `<div class="l"><span>${n}: about <b>${v}</b></span><button data-use="${v}">Use ${v}</button></div>`).join('') + `<p class="m">${e[1]}</p>` : e ? `<div class="l"><span>${/an estimate/.test(e[1]) ? 'Estimate' : 'Reported online'}: start at <b>${e[0]}</b></span><button data-use="${e[0]}">Use ${e[0]}</button></div><p class="m">${e[1]}</p>` : '';
    $('splist').innerHTML = mine.map(x => `<div class="l"><span>${new Date(x.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${new Date(x.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}: <b>${x.v.toFixed(1)}</b>${x.how === 'told' ? ', from the course' : ''}</span><button data-del="${esc(x.id)}" aria-label="Delete the ${x.v.toFixed(1)} reading">Delete</button></div>`).join(''); $('sphist').hidden = !mine.length;
    const v = result(), next = rolls.length % 2 ? 'back the other way' : 'out'; $('sprolls').innerHTML = rolls.map((r, i) => `<li>${i % 2 ? 'Back' : 'Out'}: ${r.d} ft in ${r.t.toFixed(1)} seconds</li>`).join('');
    $('spstep').textContent = `Putt ${rolls.length + 1}: ${next}.`; $('spout').innerHTML = v ? `<b>Green speed: about ${v.toFixed(1)}.</b> ${rolls.length < 4 ? 'Another putt each way makes it more reliable.' : 'Good sample.'}` : ''; $('spkeep').hidden = !v; $('spredo').hidden = !rolls.length;
  }
  const clock = () => { $('spgo').textContent = `Stop when the ball stops (${((performance.now() - from) / 1000).toFixed(1)})`; };
  $('spgo').onclick = () => {
    if (from === null) { from = performance.now(); took = 0; $('spdist').hidden = true; clock(); tick = setInterval(clock, 100); return; }
    took = (performance.now() - from) / 1000; from = null; clearInterval(tick); $('spgo').textContent = 'Time it again'; $('spt').textContent = `${took.toFixed(1)} seconds. How far did it roll, in feet? Your normal step is about 3 feet.`; $('spdist').hidden = false; $('spd').value = ''; $('spd').focus();
  };
  $('spadd').onclick = () => {
    const d = parseFloat($('spd').value), r = { d, t: took }; if (!(d >= 10 && d <= 90)) return toast('Use a putt of 10 to 90 feet'); const v = reading(r); if (!(v > 3.5 && v < 25)) return toast('That time and distance don’t fit. Try the putt again.');
    rolls.push(r); $('spdist').hidden = true; $('spgo').textContent = 'Start as you hit it'; draw();
  };
  const now = () => { const d = new Date(), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
  const keep = a => store.doc('settings/green-speeds').set({ list: a }).catch(() => toast('That did not save'));
  const add = (v, how) => { let id = Date.now(); while (list.some(x => x.id === id)) id++; keep([...list, { id, c: $('spc').value, at: now(), v: Math.round(v * 10) / 10, how }]); use(v); toast(`Saved. Green speed is set to ${half(v)}`); };
  $('spkeep').onclick = () => { add(result(), 'timed'); rolls = []; draw(); };
  $('spredo').onclick = () => { rolls = []; draw(); };
  $('sptold').onclick = () => { const v = parseFloat($('spv').value); if (!(v >= 5 && v <= 16)) return toast('Type a speed from 5 to 16'); $('spv').value = ''; add(v, 'told'); };
  $('spc').onchange = draw;
  $('v-green').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.use) { use(+b.dataset.use); toast(`Green speed is set to ${$('gsp').value}`); } if (b.dataset.del) { const old = list; keep(list.filter(x => x.id !== +b.dataset.del)); toast('Deleted', () => keep(old)); } });
  window.openSpeed = c => { location.hash = 'green'; if (c) $('spc').value = courseList()[c]?.of || c; draw(); setTimeout(() => $('gspeed').scrollIntoView(), 90); };
  $('gspgo').onclick = () => $('gspeed').scrollIntoView({ behavior: 'smooth' });
  store.collection('settings').onSnapshot(q => { list = q.docs.find(d => d.id === 'green-speeds')?.data().list || []; draw(); });
})();
