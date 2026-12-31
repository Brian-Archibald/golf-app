// Practice round. Plays a hole from its map: pick a club and a target, see the spread, hit it, then putt on the real green.
(() => {
  const $ = i => document.getElementById(i), cv = $('pcv'), cx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const COL = { t: [45, 74, 51], g: [104, 163, 88], s: [231, 217, 182], d: [158, 128, 92], w: [92, 128, 150] }, SAY = { t: 'in the trees', g: 'on the grass', s: 'in a bunker', d: 'on bare ground', green: 'on the green', out: 'out of play', w: 'in the hazard' };
  let G = null, H = null, id = null, map = null, V = {}, ball, pin, aim, club, part = 100, n = 0, lie = 'g', dots = [], fly = null, log = [], raf = 0, move = false;
  const rnd = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * Math.random()); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), clubs = () => Object.entries(golfClubs()).filter(([, y]) => y);
  const cell = (x, y) => { const i = Math.floor(x - H.x0), j = Math.floor(y - H.y0); return i < 0 || j < 0 || i >= H.nx || j >= H.ny ? null : H.c[j * H.nx + i]; };
  const under = p => G.on(...p) ? 'green' : G.bunkers.some(b => inside(b, ...p)) ? 's' : cell(...p) || 'out';
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  // Uphill plays longer by a yard for every three feet, spread evenly along the hole.
  const slope = () => 1 + H.up / 3 / dist(H.tee, [0, 0]);
  // The wind on a shot from a to b. `north` turns the hole map to compass directions.
  let gust = null, north = 0; const CALM = { plays: 1, drift: 0 }, blow = (a, b) => gust ? wind.rel(gust, Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + north) : CALM;
  const setWind = () => { const d = window.wind?.dir(id); gust = d == null ? null : wind.at(holeNo(id), id.includes(':') ? id.split(':')[0] : 'NR'); north = d == null ? 0 : d - Math.atan2(-H.tee[0], -H.tee[1]) * 180 / Math.PI; };
  // Typical misses for a player who shoots around 90, by club, as a share of the distance hit.
  const wide = c => c === 'Driver' ? .115 : /wood|hybrid/.test(c) ? .105 : /iron/.test(c) ? .095 : .085;
  const LIE = { g: [1, 1], tee: [1, 1], d: [.92, 1.2], s: [.8, 1.5], t: [.6, 1.5] };
  function strike() {
    const y = golfClubs()[club] * part / 100, [keep, loose] = LIE[n ? lie : 'tee'] || LIE.g, thin = Math.random() < .1 ? .72 + Math.random() * .18 : 1, a = Math.atan2(aim[1] - ball[1], aim[0] - ball[0]), short = part < 60 ? 1.3 : 1;
    const w = blow(ball, aim), low = part < 60 ? .5 : 1, d = Math.max(1, y * keep * thin * (1 + rnd() * .055 * loose * short) / slope() / (1 + (w.plays - 1) * low)), side = (rnd() * wide(club) * loose - w.drift * low) * d, L = Math.hypot(d, side), b = a + Math.atan2(side, d), top = Math.min(27, 4 + L * .13) * (club === 'Driver' ? .85 : 1);
    // Trees on the way knock some low shots down.
    let into = false; for (let s = 4; s < L; s += 2) { const t = s / L, p = [ball[0] + Math.cos(b) * s, ball[1] + Math.sin(b) * s], tree = cell(...p) === 't'; if (tree && !into && s > (!n ? 45 : lie === 't' ? 6 : 14) && 4 * top * t * (1 - t) < 11 && t < .5 && Math.random() < .55) return { to: p, d: s, hit: true, top: 5 }; into = tree; }
    return { to: [ball[0] + Math.cos(b) * L, ball[1] + Math.sin(b) * L], d: L, top };
  }
  function fit(quick) {
    const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 3); if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const end = dist(ball, pin) < 25 ? pin : [pin[0] * .6, pin[1] * .6], a = Math.atan2(end[1] - ball[1], end[0] - ball[0]), L = Math.max(45, dist(ball, end)), s = Math.min((h - 70) / (L + 26), w / 62);
    const mid = [ball[0] + Math.cos(a) * L / 2, ball[1] + Math.sin(a) * L / 2], c = Math.sin(a), q = Math.cos(a);
    V = { w, h, r, s, to: p => { const x = p[0] - mid[0], y = p[1] - mid[1]; return [w / 2 + (x * c - y * q) * s, h / 2 + 8 - (x * q + y * c) * s]; }, from: (X, Y) => { const u = (X - w / 2) / s, v = -(Y - h / 2 - 8) / s; return [mid[0] + u * c + v * q, mid[1] - u * q + v * c]; } };
    draw();
  }
  function build() {
    const c = document.createElement('canvas'); c.width = H.nx; c.height = H.ny; const x = c.getContext('2d'), I = x.createImageData(H.nx, H.ny);
    for (let j = 0; j < H.ny; j++) for (let i = 0; i < H.nx; i++) { const k = ((H.ny - 1 - j) * H.nx + i) * 4, m = COL[H.c[j * H.nx + i]], t = H.c[j * H.nx + i] === 't' ? ((i * 7 + j * 13) % 5 - 2) * 3 : (j >> 3) % 2 ? 4 : -2; for (let q = 0; q < 3; q++) I.data[k + q] = m[q] + t; I.data[k + 3] = 255; }
    x.putImageData(I, 0, 0); map = c;
  }
  const poly = P => { cx.beginPath(); P.forEach(p => cx.lineTo(...V.to(p))); cx.closePath(); };
  function draw() {
    if (!map) return; cx.setTransform(V.r, 0, 0, V.r, 0, 0); cx.fillStyle = '#2d4a33'; cx.fillRect(0, 0, V.w, V.h);
    const o = V.to([H.x0, H.y0 + H.ny]), e = V.to([H.x0 + 1, H.y0 + H.ny]), f = V.to([H.x0, H.y0 + H.ny - 1]); cx.save(); cx.transform(e[0] - o[0], e[1] - o[1], f[0] - o[0], f[1] - o[1], o[0], o[1]); cx.imageSmoothingQuality = 'high'; cx.drawImage(map, 0, 0); cx.restore();
    cx.fillStyle = '#e7d9b6'; for (const b of G.bunkers) { poly(b); cx.fill(); } poly(G.green); cx.fillStyle = '#8fd07c'; cx.fill(); cx.strokeStyle = '#ffffff99'; cx.lineWidth = 1; cx.stroke();
    if (!fly && lie !== 'green') {
      // Rings mark distance from the ball
      cx.font = '600 13px Barlow,sans-serif'; const far = dist(ball, pin); for (const y of [50, 100, 150, 200, 250]) if (y < far - 12 && y > far * .15) { const a = Math.atan2(aim[1] - ball[1], aim[0] - ball[0]); cx.beginPath(); for (let t = -.32; t <= .33; t += .04) cx.lineTo(...V.to([ball[0] + Math.cos(a + t) * y, ball[1] + Math.sin(a + t) * y])); cx.strokeStyle = '#ffffff88'; cx.stroke(); const p = V.to([ball[0] + Math.cos(a - .37) * y, ball[1] + Math.sin(a - .37) * y]); cx.fillStyle = '#fff'; cx.fillText(y, Math.min(V.w - 26, p[0]), p[1]); }
      const [x, y] = V.to(aim); cx.beginPath(); cx.moveTo(...V.to(ball)); cx.lineTo(x, y); cx.setLineDash([6, 5]); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke(); cx.setLineDash([]); cx.beginPath(); cx.arc(x, y, 11, 0, 7); cx.stroke(); cx.beginPath(); cx.arc(x, y, 2, 0, 7); cx.fillStyle = '#fff'; cx.fill();
    }
    // Arrow in the corner: which way the wind blows across this map
    if (gust) { const t = (gust.from + 180 - north) * Math.PI / 180, o = V.to(ball), p = V.to([ball[0] + Math.sin(t) * 10, ball[1] + Math.cos(t) * 10]), a = Math.atan2(p[1] - o[1], p[0] - o[0]), X = V.w - 32, Y = 34, c = Math.cos(a), q = Math.sin(a); cx.beginPath(); cx.arc(X, Y, 23, 0, 7); cx.fillStyle = '#10251fcc'; cx.fill(); cx.beginPath(); cx.moveTo(X - c * 14, Y - q * 14); cx.lineTo(X + c * 14, Y + q * 14); for (const g of [2.5, -2.5]) { cx.moveTo(X + c * 14, Y + q * 14); cx.lineTo(X + c * 14 + Math.cos(a + g) * 9, Y + q * 14 + Math.sin(a + g) * 9); } cx.strokeStyle = '#fff'; cx.lineWidth = 2.5; cx.stroke(); cx.font = '600 13px Barlow,sans-serif'; cx.fillStyle = '#10251fcc'; cx.fillRect(X - 25, Y + 27, 50, 19); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(`${gust.mph} mph`, X, Y + 41); cx.textAlign = 'start'; }
    for (const d of dots) { const [x, y] = V.to(d); cx.beginPath(); cx.arc(x, y, 3, 0, 7); cx.fillStyle = '#f6c62f'; cx.fill(); cx.strokeStyle = '#10251f'; cx.lineWidth = .8; cx.stroke(); }
    const [px, py] = V.to(pin); cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px, py - 26); cx.strokeStyle = '#10251f'; cx.lineWidth = 2; cx.stroke(); cx.beginPath(); cx.moveTo(px, py - 26); cx.lineTo(px + 14, py - 21); cx.lineTo(px, py - 15); cx.fillStyle = '#c2321f'; cx.fill();
    let b = V.to(ball), up = 0; if (fly) { const t = Math.min(1, fly.t), p = [ball[0] + (fly.to[0] - ball[0]) * t, ball[1] + (fly.to[1] - ball[1]) * t]; cx.beginPath(); for (let u = 0; u <= t; u += .03) { const q = V.to([ball[0] + (fly.to[0] - ball[0]) * u, ball[1] + (fly.to[1] - ball[1]) * u]); cx.lineTo(q[0], q[1] - 4 * fly.top * u * (1 - u) * V.s * .9); } cx.strokeStyle = '#ffffffcc'; cx.lineWidth = 2; cx.stroke(); b = V.to(p); up = 4 * fly.top * t * (1 - t) * V.s * .9; cx.beginPath(); cx.ellipse(b[0], b[1], 5, 3, 0, 0, 7); cx.fillStyle = '#0006'; cx.fill(); }
    cx.beginPath(); cx.arc(b[0], b[1] - up, 6 + up * .02, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = '#10251f'; cx.lineWidth = 1.5; cx.stroke();
  }
  const best = y => { const c = clubs().filter(([k]) => k !== 'Driver' || !n).sort((a, b) => a[1] - b[1]); return c.sort((a, b) => Math.abs(a[1] - y) - Math.abs(b[1] - y))[0][0]; };
  // Picks a club for the target, and how much of a swing to use when even the shortest club is too long.
  function choose() { const y = dist(ball, aim) * slope() * blow(ball, aim).plays / (LIE[n ? lie : 'tee'] || LIE.g)[0]; club = best(y); part = Math.max(15, Math.min(100, Math.round(y / golfClubs()[club] * 20) * 5)); if (part > 88) part = 100; }
  function text() {
    const far = dist(ball, pin), t = dist(ball, aim), w = blow(ball, aim), plays = Math.round(t * slope() * w.plays), slide = Math.round(Math.abs(w.drift) * t), on = lie === 'green', edge = !on && (lie === 'g' || lie === 'd') && n > 0 && !G.flat && G.k(...ball) === 2, done = $('pdone').dataset.done === '1';
    $('pinfo').innerHTML = done ? '' : on ? `<b>On the green, ${Math.round(far * 3)} ft from the hole.</b>${G.flat ? '<br>Arccos has no slope map for this green, so putting out uses typical results for the distance.' : ''}` : `<b>Shot ${n + 1}, ${Math.round(far)} yards to the hole.</b>${n ? ` You're ${SAY[lie]}.` : ''}<br>Target: ${Math.round(t)} yards${plays !== Math.round(t) ? `, plays ${plays}` : ''}${dist(aim, pin) > 3 ? `, leaves ${Math.round(dist(aim, pin))}` : ''}.${gust ? `<br>Wind on this shot: ${wind.words(w)}.${slide >= 3 ? ` It moves the ball about ${slide} yards ${w.push > 0 ? 'right' : 'left'}, so aim that far ${w.push > 0 ? 'left' : 'right'}.` : ''}` : ''}`;
    $('pwind').innerHTML = gust ? `Wind: ${gust.mph} mph from the ${wind.pt(gust.from)}.` : window.wind?.on(id.includes(':') ? id.split(':')[0] : 'NR') ? 'No hole directions here, so this hole is calm.' : 'No wind set.';
    $('pshot').hidden = on || done; $('pputt').hidden = !(on || edge) || done; $('pputt').textContent = edge ? 'Putt from here' : far < .5 ? 'Tap it in' : 'Putt it out'; if ($('pclub').dataset.k !== clubs().join()) { $('pclub').innerHTML = clubs().map(([c, y]) => `<option value="${c}">${c}, ${y}</option>`).join(''); $('pclub').dataset.k = clubs().join(); }
    $('pclub').value = club; $('ppart').value = part; $('ppt').textContent = part === 100 ? 'Full swing' : `${part}% swing, about ${Math.round(golfClubs()[club] * part / 100)} yards`;
    $('plog').innerHTML = log.map((x, i) => `<li>${x}</li>`).join('');
    const s = scores()[id] || []; $('pavg').textContent = s.length ? `Practice scores here: ${s.slice(-8).join(', ')}. Average ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1)} over ${s.length}.` : '';
  }
  const scores = () => { try { return JSON.parse(localStorage.getItem('golf-practice') || '{}'); } catch (e) { return {}; } };
  const fresh = () => { dots = []; $('pspread').textContent = ''; };
  function next(first) { fresh(); lie = first ? 'g' : under(ball); if (lie !== 'green') { aim = first && dist(H.aim, ball) < dist(pin, ball) - 30 ? [...H.aim] : first ? [0, 0] : [...pin]; if (!first && dist(ball, pin) * slope() * blow(ball, pin).plays > Math.max(...clubs().filter(([c]) => c !== 'Driver').map(([, y]) => y)) + 8) { const m = Math.max(...clubs().filter(([c]) => c !== 'Driver').map(([, y]) => y)) / slope() / blow(ball, pin).plays, a = Math.atan2(pin[1] - ball[1], pin[0] - ball[0]); aim = [ball[0] + Math.cos(a) * m, ball[1] + Math.sin(a) * m]; } choose(); if (first) { const p = holePlan(id); if (p && (dist(H.aim, [0, 0]) > 1 || holePar(id) === 3) && golfClubs()[p]) { club = p; part = 100; } } } text(); fit(); }
  function start() { ball = [...H.tee]; n = 0; log = []; fly = null; $('pdone').dataset.done = ''; $('pdone').textContent = ''; next(true); }
  function newPin() { for (let i = 0; i < 900; i++) { const xs = G.green.map(p => p[0]), ys = G.green.map(p => p[1]), a = Math.min(...xs), b = Math.min(...ys), p = [a + Math.random() * (Math.max(...xs) - a), b + Math.random() * (Math.max(...ys) - b)]; if ([0, 1, 2, 3].every(i => G.on(p[0] + 4 * Math.cos(i * 1.571), p[1] + 4 * Math.sin(i * 1.571))) && Math.hypot(G.gx(...p), G.gy(...p)) < .032) return pin = p; } }
  function land(s) {
    n++; const from = ball, c = club, was = part; fly = null; let k = under(s.to), say = s.hit ? `clipped a tree and dropped after ${Math.round(s.d)} yards` : `${Math.round(s.d)} yards, ${SAY[k]}`;
    if (k === 'out') { n++; say = `${Math.round(s.d)} yards, off the map. Penalty shot, play again from the same spot`; } else if (k === 'w') { n++; const L = dist(ball, s.to), at = t => [ball[0] + (s.to[0] - ball[0]) * t, ball[1] + (s.to[1] - ball[1]) * t]; let t = 1; while (t > 0 && under(at(t)) === 'w') t -= 1 / L; ball = at(Math.max(0, t - 3 / L)); say += '. Penalty shot, dropped short of it'; } else ball = s.to;
    log.push(`${c}${was < 100 ? ` (${was}%)` : ''}: ${say}.`); next(false);
  }
  function tick(now) { raf = 0; if (!fly || $('v-play').hidden) return; fly.t += Math.min(.05, (now - (fly.was || now)) / 1000) / fly.dur; fly.was = now; if (fly.t >= 1) return land(fly); draw(); raf = requestAnimationFrame(tick); }
  $('phit').onclick = () => { if (fly) return; fresh(); const s = strike(); const r = cv.getBoundingClientRect(); if (r.top < 0) scrollBy({ top: r.top - 12, behavior: calm.matches ? 'auto' : 'smooth' }); if (calm.matches) return land(s); fly = { ...s, t: 0, dur: 1 + s.d / 130 }; raf = requestAnimationFrame(tick); };
  $('psee').onclick = () => { if (fly) return; const N = 200, c = {}; dots = []; let near = 0; for (let i = 0; i < N; i++) { const s = strike(), k = under(s.to); c[k] = (c[k] || 0) + 1; near += dist(s.to, pin); if (i < 70) dots.push(s.to); } const o = { green: 'green', g: 'grass', s: 'sand', d: 'bare ground', t: 'trees', w: 'hazard', out: 'off the map' }; $('pspread').innerHTML = `<b>${club}, 200 tries:</b> ${Object.keys(o).filter(k => c[k]).map(k => `${Math.round(c[k] / N * 100)}% ${o[k]}`).join(', ')}. Average ${Math.round(near / N)} yards left.`; draw(); };
  $('pclub').onchange = e => { club = e.target.value; part = 100; fresh(); text(); draw(); }; $('ppart').oninput = e => { part = +e.target.value; fresh(); text(); draw(); };
  cv.onclick = e => { if (fly || $('pdone').dataset.done === '1') return; const b = cv.getBoundingClientRect(), p = V.from(e.clientX - b.left, e.clientY - b.top); if (move) { ball = p; move = false; $('pmove').setAttribute('aria-pressed', false); n = Math.max(1, n); log.push(`Ball placed ${Math.round(dist(p, pin))} yards from the hole.`); return next(false); } if (lie === 'green' || dist(p, ball) < 3) return; aim = p; fresh(); choose(); text(); draw(); };
  $('pmove').onclick = () => { move = !move; $('pmove').setAttribute('aria-pressed', move); if (move) toast('Tap where you want the ball'); };
  $('pagain').onclick = start; $('pnewpin').onclick = () => { newPin(); start(); };
  $('pputt').onclick = () => dist(ball, pin) < .5 ? puttDone(n + 1) : G.flat ? typical() : puttFrom(id, ball, pin, n);
  // Rough chances of one and three putts for a mid-teens handicap, by feet. An estimate, not your numbers.
  function typical() { const ft = dist(ball, pin) * 3, at = (T, x) => { for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (x - a) / (b - a); } return T.at(-1)[1]; }, one = at([[0, 1], [3, .88], [5, .6], [8, .38], [10, .29], [15, .18], [20, .12], [30, .06], [60, .02]], ft), three = at([[0, 0], [10, .03], [20, .08], [30, .15], [40, .23], [60, .4]], ft), r = Math.random(), k = r < one ? 1 : r > 1 - three ? 3 : 2; log.push(`${k} ${k > 1 ? 'putts' : 'putt'} from ${Math.round(ft)} ft.`); puttDone(n + k); }
  $('ppick').onchange = e => open(e.target.value);
  // The green page hands the ball back here when a putt leaves the green, or the score when it drops.
  window.puttDone = (score, at) => { if (at) { ball = at; n = score; log.push('Putted off the green.'); location.hash = 'play'; return setTimeout(() => next(false), 80); } n = score; const all = scores(); all[id] = [...(all[id] || []), score].slice(-50); try { localStorage.setItem('golf-practice', JSON.stringify(all)); } catch (e) {} const par = holePar(id), d = score - par; $('pdone').dataset.done = '1'; $('pdone').textContent = `${G.name}: you made ${score}, ${d ? `${Math.abs(d)} ${d > 0 ? 'over' : 'under'} par` : 'par'}.`; log.push('Holed out.'); location.hash = 'play'; setTimeout(() => { ball = [...pin]; lie = 'green'; fresh(); text(); fit(); $('v-play').scrollIntoView(); }, 80); };
  const list = () => greenList().filter(x => x.hole);
  function open(k) { const L = list(); $('pnone').hidden = !!L.length; $('pbox').hidden = !L.length; if (!L.length) return; id = L.some(x => x.id === k) ? k : L[0].id; $('ppick').innerHTML = greenOptions(L); $('ppick').value = id; G = greenLoad(id); const h = G.hole; let c = ''; h.m.replace(/([tgsdw])(\d+)/g, (_, a, b) => { c += a.repeat(+b); }); H = { ...h, c }; build(); setWind(); pin = [...G.pin]; newPin(); start(); }
  window.playHole = k => { id = k; G = null; location.hash = 'play'; }; window.canPlay = k => list().some(x => x.id === k);
  const show = () => { if ($('v-play').hidden) return; if (!G || G.stamp !== greenStamp()) { open(id); if (G) G.stamp = greenStamp(); } else fit(); };
  // Maps can finish loading after the page opens.
  store.collection('settings').onSnapshot(() => { if (!G && !$('v-play').hidden) setTimeout(show); });
  addEventListener('wind', () => { if (!G) return; setWind(); if (!fly && lie !== 'green' && $('pdone').dataset.done !== '1') { fresh(); choose(); } text(); if (!$('v-play').hidden) draw(); });
  addEventListener('hashchange', () => setTimeout(show)); addEventListener('resize', () => { if (G && !$('v-play').hidden && cv.clientWidth !== V.w) fit(); }); setTimeout(show, 30);
})();
