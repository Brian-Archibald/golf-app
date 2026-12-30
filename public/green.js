// Green study. Turns a green file (heights on a grid) into a map, a 3D view and rolling putts.
(() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const G = 10.725, HOLE = .059, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const SCALE = [[.5, [240, 244, 246]], [1.5, [117, 187, 249]], [2.5, [115, 192, 122]], [3.5, [235, 219, 126]], [4.5, [230, 159, 103]], [6, [214, 84, 80]]];
  let all = {}, g = null, ball, pin, path = null, mine = null, sol = null, yaw = -.5, three = false, eye = false, tap = 'ball', roll = null, flow = [], base = null, raf = 0, hidden = null, near = '', extra = [], frameKey = '';
  const cv = $('gcv'), cx = cv.getContext('2d');
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  // Heights are stored in hundredths of a foot; everything here runs in yards and seconds.
  function load(d) {
    let map = ''; if (d.hole) d.hole.m.replace(/([a-z])(\d+)/g, (_, k, q) => { map += k.repeat(+q); });
    const cell = (x, y) => { if (!map) return 'g'; const i = Math.floor(x - d.hole.x0), j = Math.floor(y - d.hole.y0); return i < 0 || j < 0 || i >= d.hole.nx || j >= d.hole.ny ? 'g' : map[j * d.hole.nx + i]; };
    const { nx, ny, st } = d, z = d.z.map(v => v / 300), at = (i, j) => z[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))], sx = [], sy = [], kind = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      sx.push((at(i + 1, j) - at(i - 1, j)) / ((Math.min(nx - 1, i + 1) - Math.max(0, i - 1)) * st)); sy.push((at(i, j + 1) - at(i, j - 1)) / ((Math.min(ny - 1, j + 1) - Math.max(0, j - 1)) * st));
      const x = d.x0 + i * st, y = d.y0 + j * st; kind.push(d.ok[j * nx + i] !== '1' ? 0 : inside(d.green, x, y) ? 3 : d.bunkers.some(b => inside(b, x, y)) ? 1 : cell(x, y) === 'w' ? 4 : 2);
    }
    const mix = (a, x, y) => { const u = Math.min(nx - 1.001, Math.max(0, (x - d.x0) / st)), v = Math.min(ny - 1.001, Math.max(0, (y - d.y0) / st)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * nx + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + nx] * (1 - p) + a[k + nx + 1] * p) * q; };
    // Water near the green, from the hole map.
    const wet = []; if (d.hole) { let n = 0; d.hole.m.replace(/([a-z])(\d+)/g, (_, k, q) => { if (k === 'w') for (let i = n; i < n + +q; i++) { const x = d.hole.x0 + i % d.hole.nx + .5, y = d.hole.y0 + Math.floor(i / d.hole.nx) + .5; if (Math.hypot(x, y) < 60) wet.push([x, y]); } n += +q; }); }
    return { ...d, wet, cell, zz: z, kind, sx, sy, h: (x, y) => mix(z, x, y), gx: (x, y) => mix(sx, x, y), gy: (x, y) => mix(sy, x, y), k: (x, y) => { const i = Math.round((x - d.x0) / st), j = Math.round((y - d.y0) / st); return i < 0 || j < 0 || i >= nx || j >= ny ? 0 : kind[j * nx + i]; }, on: (x, y) => inside(d.green, x, y) };
  }
  // A stimpmeter releases the ball at 6 feet a second, so green speed sets the drag.
  const drag = () => 4 / (2 * +$('gsp').value / 3);
  // Mown ground around the green rolls slower than the green. The setting is in the same units as green speed.
  const fringe = () => Math.max(drag(), 4 / (2 * +$('gfr').value / 3)), can = p => g.on(...p) || g.k(...p) === 2, END = { bunker: 'a bunker', water: 'the water' };
  // Rolls one ball. `stop` ends the run at the line through the hole, for solving; otherwise the hole can catch it.
  function sim(a, v, stop) {
    let x = ball[0], y = ball[1], vx = v * Math.cos(a), vy = v * Math.sin(a), t = 0, best = 9e9, near = null; const f0 = drag(), f1 = fringe(), pts = [[x, y, 0]], dx = pin[0] - x, dy = pin[1] - y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    for (let n = 0; n < 20000; n++) {
      const s = Math.hypot(vx, vy), k = g.k(x, y), f = k === 3 ? f0 : f1, gx = g.gx(x, y), gy = g.gy(x, y), sl = Math.hypot(gx, gy) * G * 5 / 7;
      if (s < .03 && sl <= f) return { pts, end: 'stop', x, y, t, best, near };
      if (!k) return { pts, end: 'off', x, y, t, best, near }; if (k === 1 || k === 4) return { pts, end: k === 1 ? 'bunker' : 'water', x, y, t, best, near }; if (t > 40) return { pts, end: 'stop', x, y, t, best, near };
      const dt = Math.min(.012, .03 / Math.max(s, .01)), r = s > 1e-6 ? f / s : 0; vx += (-gx * G * 5 / 7 - vx * r) * dt; vy += (-gy * G * 5 / 7 - vy * r) * dt;
      const ox = x, oy = y; x += vx * dt; y += vy * dt; t += dt;
      const px = x - ball[0], py = y - ball[1], al = px * ux + py * uy, m = Math.hypot(x - pin[0], y - pin[1]);
      if (m < best) { best = m; near = [x, y]; }
      if (stop && al >= L) { const q = (L - ((ox - ball[0]) * ux + (oy - ball[1]) * uy)) / Math.max(1e-9, al - ((ox - ball[0]) * ux + (oy - ball[1]) * uy)), X = ox + (x - ox) * q, Y = oy + (y - oy) * q; return { end: 'line', v: Math.hypot(vx, vy), c: -(X - ball[0]) * uy + (Y - ball[1]) * ux, pts, vec: [vx, vy] }; }
      if (!stop && m < HOLE && Math.hypot(vx, vy) < 1.78 * (1 - (m / HOLE) ** 2 * .75)) { pts.push([pin[0], pin[1], t]); return { pts, end: 'in', x: pin[0], y: pin[1], t, best: 0, near: pin }; }
      if (t - pts.at(-1)[2] > .03) pts.push([x, y, t]);
    }
    return { pts, end: 'stop', x, y, t, best, near };
  }
  // Runs the putt backward: out of the hole at the pace it should drop with, until it draws level with the ball.
  function back(a, v) {
    const dx = ball[0] - pin[0], dy = ball[1] - pin[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, f0 = drag(), f1 = fringe(); let x = pin[0], y = pin[1], vx = v * Math.cos(a), vy = v * Math.sin(a), al = 0;
    for (let n = 0; n < 6000; n++) {
      const s = Math.hypot(vx, vy), k = g.k(x, y); if (k !== 2 && k !== 3 || s < .05) return null; const f = k === 3 ? f0 : f1, dt = Math.min(.012, .03 / s);
      vx += (-g.gx(x, y) * G * 5 / 7 + vx / s * f) * dt; vy += (-g.gy(x, y) * G * 5 / 7 + vy / s * f) * dt; const nx = x + vx * dt, ny = y + vy * dt, na = (nx - pin[0]) * ux + (ny - pin[1]) * uy;
      if (na >= L) { const q = (L - al) / (na - al), X = x + (nx - x) * q, Y = y + (ny - y) * q; return { a, c: -(X - pin[0]) * uy + (Y - pin[1]) * ux, vx: -vx, vy: -vy }; }
      x = nx; y = ny; al = na;
    }
    return null;
  }
  // Finds the line and pace that drop the ball with about 14 inches of roll left, or firmer if the slope won't allow that.
  function solve(roll = .4) {
    const dx = pin[0] - ball[0], dy = pin[1] - ball[1], L = Math.hypot(dx, dy), th = Math.atan2(dy, dx); if (L < .3) return null;
    for (const firm of [1, 1.4, 1.9, 2.3]) {
      const w = Math.min(1.6, Math.sqrt(2 * drag() * roll) * firm), out = []; let p = null;
      for (let n = -22; n <= 22; n++) {
        const q = back(th + Math.PI + n * .07, w); if (p && q && p.c * q.c <= 0) { let A = p, B = q, m = null; for (let i = 0; i < 30; i++) { m = back((A.a + B.a) / 2, w); if (!m || Math.abs(m.c) < .0005) break; if (m.c * A.c > 0) A = m; else B = m; }
          if (m && Math.abs(m.c) < .01) { let o = Math.atan2(m.vy, m.vx) - th; o = Math.atan2(Math.sin(o), Math.cos(o)); const v = Math.hypot(m.vx, m.vy); if (Math.abs(o) < 1.2 && sim(th + o, v).end === 'in') out.push({ a: th + o, v, th, L, w: m.a + Math.PI, pace: w, aim: L * Math.tan(o), like: v * v / (2 * drag()) - w * w / (2 * drag()), up: g.h(...pin) - g.h(...ball) }); } }
        p = q;
      }
      if (out.length) return { ...out.sort((a, b) => Math.abs(a.aim) - Math.abs(b.aim))[0], firm: firm > 1 };
    }
    return null;
  }
  const len = y => { const i = Math.abs(y) * 36; return i < 1 ? 'dead straight' : i < 24 ? `${Math.round(i)} in` : `${(i / 12).toFixed(i < 120 ? 1 : 0)} ft`; };
  const far = y => y * 3 < 10 ? `${(y * 3).toFixed(1)} ft` : ft(y), ft = y => `${Math.round(y * 3)} ft`, side = v => v > 0 ? 'left' : 'right';
  const where = (p, q) => { const x = p[0] - q[0], y = p[1] - q[1], a = Math.atan2(y, x) * 4 / Math.PI; return ['right', 'long right', 'long', 'long left', 'left', 'short left', 'short', 'short right'][(Math.round(a) + 8) % 8]; };
  const color = p => { if (p <= .5) return SCALE[0][1]; for (let i = 1; i < SCALE.length; i++) if (p <= SCALE[i][0]) { const [a, A] = SCALE[i - 1], [b, B] = SCALE[i], t = (p - a) / (b - a); return A.map((v, k) => v + (B[k] - v) * t); } return SCALE.at(-1)[1]; };

  // One projection for both views: looking straight down, or tilted with the height stretched.
  let V = {};
  // The part of the green a close-up shows: the whole putt, or five feet around the hole.
  function focus() {
    if (near === 'hole') return { x: pin[0], y: pin[1], a: 1.7, b: 1.7 };
    const P = [ball, pin]; if (path && sol && !quiz()) { P.push(...path.pts, spot()); for (const e of extra) P.push(...e.of.pts); } const xs = P.map(p => p[0]), ys = P.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
    return { x: (a + b) / 2, y: (c + d) / 2, a: (b - a) / 2 + 1, b: (d - c) / 2 + 1.7 };
  }
  function view() {
    const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 3); cv.width = w * r; cv.height = h * r;
    if (eye) return behind(w, h, r);
    const F = near ? focus() : null, off = ball && !g.on(...ball), E = off ? [...g.green, ball] : g.green, xs = E.map(p => p[0]), ys = E.map(p => p[1]), mx = F ? F.x : (Math.min(...xs) + Math.max(...xs)) / 2, my = F ? F.y : (Math.min(...ys) + Math.max(...ys)) / 2, R = F ? Math.hypot(F.a, F.b) : Math.max(...E.map(p => Math.hypot(p[0] - mx, p[1] - my)));
    const s = F ? three ? Math.min(w / (2 * R), h / (1.6 * R)) : Math.min(w / (2 * F.a), h / (2 * F.b)) : three ? w / (2 * R + 6) : Math.min(w / (Math.max(...xs) - Math.min(...xs) + 11), h / (Math.max(...ys) - Math.min(...ys) + 11)), hm = g.h(mx, my), c = Math.cos(three ? yaw : 0), n = Math.sin(three ? yaw : 0);
    V = { w, h, r, s, mx, my, c, n, to: (x, y, z) => { const X = x - mx, Y = y - my, a = X * c - Y * n, b = X * n + Y * c; return three ? [w / 2 + a * s, h * .55 - b * s * .55 - ((z ?? g.h(x, y)) - hm) * s * 5] : [w / 2 + a * s, h / 2 - b * s]; } };
  }
  // What you see standing behind the ball: true perspective from eye height, with heights doubled.
  function behind(w, h, r) {
    const by = near === 'hole' && Math.hypot(pin[0] - ball[0], pin[1] - ball[1]) > 2, ang = sol && !quiz() ? sol.w : Math.atan2(pin[1] - ball[1], pin[0] - ball[0]), from = by ? [pin[0] - 2 * Math.cos(ang), pin[1] - 2 * Math.sin(ang)] : ball;
    const dx = pin[0] - from[0], dy = pin[1] - from[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, Z = z => z * 2, back = by ? 1.2 : 3 + L * .12, ox = from[0] - ux * back, oy = from[1] - uy * back, oz = Z(g.h(...from)) + (by ? 1.2 : 1.9 + L * .05), tz = Z(g.h(...pin)), D = L + back, q = Math.atan2(oz - tz, D * .75), cp = Math.cos(q), sp = Math.sin(q);
    const raw = (x, y, z) => { const X = x - ox, Y = y - oy, a = X * uy - Y * ux, b = X * ux + Y * uy, e = Z(z ?? g.h(x, y)) - oz, d = b * cp - e * sp; return [a / Math.max(.4, d), (-e * cp - b * sp) / Math.max(.4, d), d]; };
    const run = (path || hidden || { pts: [] }).pts, see = by ? [from, pin, [pin[0] - uy * .8, pin[1] + ux * .8], [pin[0] + uy * .8, pin[1] - ux * .8], [pin[0] + ux * .5, pin[1] + uy * .5]] : [ball, pin, ...run, ...extra.flatMap(e => e.of.pts)], pt = see.map(p => raw(p[0], p[1])); if (!by) pt.push(raw(pin[0], pin[1], g.h(...pin) + 1.2)); if (sol && !by) pt.push(raw(...spot()));
    const x0 = Math.min(...pt.map(p => p[0])), x1 = Math.max(...pt.map(p => p[0])), y0 = Math.min(...pt.map(p => p[1])), y1 = Math.max(...pt.map(p => p[1])), f = Math.min((w - 60) / Math.max(.05, x1 - x0), (h - 90) / Math.max(.05, y1 - y0), w * 2.4), X0 = w / 2 - (x0 + x1) / 2 * f, Y0 = h - 34 - y1 * f;
    const xs = g.green.map(p => p[0]), ys = g.green.map(p => p[1]);
    V = { w, h, r, s: f, mx: (Math.min(...xs) + Math.max(...xs)) / 2, my: (Math.min(...ys) + Math.max(...ys)) / 2, c: 1, n: 0, sky: Y0 + -Math.tan(q) * f, big: by, px: (x, y) => f / raw(x, y)[2], depth: (x, y) => raw(x, y)[2], k: (x, y) => Math.max(.45, Math.min(1.7, 5 / raw(x, y)[2])), to: (x, y, z) => { const p = raw(x, y, z); return [X0 + p[0] * f, Y0 + p[1] * f]; } };
  }
  const spot = () => { const d = sol.L / Math.cos(sol.a - sol.th); return [ball[0] + Math.cos(sol.a) * d, ball[1] + Math.sin(sol.a) * d]; };
  // The same surface at half the spacing, so edges look smooth when the 3D view is still.
  function fine(o) {
    if (o.f) return o.f; const nx = o.nx * 2 - 1, ny = o.ny * 2 - 1, st = o.st / 2, f = { nx, ny, st, x0: o.x0, y0: o.y0, zz: [], sx: [], sy: [], kind: [] };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = o.x0 + i * st, y = o.y0 + j * st; f.zz.push(o.h(x, y)); f.sx.push(o.gx(x, y)); f.sy.push(o.gy(x, y)); f.kind.push(!o.k(x, y) ? 0 : inside(o.green, x, y) ? 3 : o.bunkers.some(b => inside(b, x, y)) ? 1 : o.k(x, y) === 4 ? 4 : 2); }
    return o.f = f;
  }
  const trace = (c, P) => { c.beginPath(); P.forEach(p => c.lineTo(...V.to(p[0], p[1]))); c.closePath(); };
  function flat(c) {
    const w = Math.ceil(V.w), h = Math.ceil(V.h), a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h; const A = a.getContext('2d'), B = b.getContext('2d'), I = A.createImageData(w, h), J = B.createImageData(w, h);
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) { const X = V.mx + (x + .5 - V.w / 2) / V.s, Y = V.my - (y + .5 - V.h / 2) / V.s, gx = g.gx(X, Y), gy = g.gy(X, Y), l = 1 + Math.max(-.3, Math.min(.18, (gx * .8 - gy * .6) * 2)), m = color(Math.hypot(gx, gy) * 100); for (let q = 0; q < 3; q++) { I.data[k + q] = m[q] * l; J.data[k + q] = 255 * l > 255 ? 255 : 0; } I.data[k + 3] = g.k(X, Y) ? 255 : 0; J.data[k + 3] = Math.abs(l - 1) * 200; }
    A.putImageData(I, 0, 0); B.putImageData(J, 0, 0); c.fillStyle = '#466848'; c.fillRect(0, 0, V.w, V.h); c.globalAlpha = .38; c.drawImage(a, 0, 0); c.globalAlpha = 1; c.fillStyle = '#5c8096'; for (const [x, y] of g.wet) { const p = V.to(x, y); c.beginPath(); c.arc(p[0], p[1], V.s * 1.05, 0, 7); c.fill(); } c.fillStyle = '#ded0ac'; for (const q of g.bunkers) { trace(c, q); c.fill(); } c.drawImage(b, 0, 0); c.save(); trace(c, g.green); c.clip(); c.drawImage(a, 0, 0); c.restore();
  }
  // A grid laid over the ground and lined up with the putt shows the tilt. Squares are counted from the ball, or from the hole in the closest view.
  const small = () => !eye && V.s * +$('ggrid').value / 3 < 6;
  function grid(c) {
    const D = +$('ggrid').value / 3; if (!D || small()) return; const a = Math.atan2(pin[1] - ball[1], pin[0] - ball[0]), ca = Math.cos(a), sa = Math.sin(a), hole = near === 'hole', off = !g.on(...ball), o = hole ? pin : ball, N = hole ? 5 : 60, n = Math.ceil(N / D), put = (u, v) => [o[0] + u * ca - v * sa, o[1] + u * sa + v * ca]; c.beginPath();
    for (const flip of [0, 1]) for (let i = -n; i <= n; i++) { let on = false; for (let u = -N; u <= N; u += hole ? .1 : .25) { const p = flip ? put(i * D, u) : put(u, i * D); if ((off ? can(p) : g.on(...p)) && (!eye || V.depth(...p) > (V.big ? .5 : 1))) { const q = V.to(...p); on ? c.lineTo(...q) : c.moveTo(...q); on = true; } else on = false; } }
    c.strokeStyle = `rgba(255,255,255,${eye ? D < .9 ? .3 : .38 : .5})`; c.lineWidth = 1; c.stroke();
  }
  function paint(quick) {
    if (!cv.clientWidth) return; view(); base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; const c = base.getContext('2d'); c.scale(V.r, V.r);
    const { nx, ny, st, x0, y0, zz, kind, sx, sy } = (three || eye || near) && quick !== true ? fine(g) : g, P = zz.map((z, k) => V.to(x0 + k % nx * st, y0 + (k / nx | 0) * st, z)), Q = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (kind[k] && kind[k + 1] && kind[k + nx] && kind[k + nx + 1]) Q.push([k, eye ? V.depth(x0 + (i + .5) * st, y0 + (j + .5) * st) : (i - (V.mx - x0) / st) * V.n + (j - (V.my - y0) / st) * V.c]); }
    if (three || eye) Q.sort((a, b) => b[1] - a[1]); else flat(c);
    if (eye) { c.fillStyle = '#cfe3ea'; c.fillRect(0, 0, V.w, V.h); c.fillStyle = '#3c5a40'; c.fillRect(0, V.sky, V.w, V.h); }
    for (const [k, far] of three || eye ? Q : []) {
      if (eye && far < (V.big ? .4 : .9)) continue;
      const gx = (sx[k] + sx[k + 1] + sx[k + nx] + sx[k + nx + 1]) / 4, gy = (sy[k] + sy[k + 1] + sy[k + nx] + sy[k + nx + 1]) / 4;
      let m = kind[k] === 3 ? color(Math.hypot(gx, gy) * 100) : kind[k] === 1 ? [222, 208, 172] : kind[k] === 4 ? [92, 128, 150] : color(Math.hypot(gx, gy) * 100).map((v, q) => v * .3 + [70, 104, 72][q] * .7); if (eye && kind[k] === 3) m = m.map((v, q) => v * .38 + [84, 150, 78][q] * .62); const l = 1 + Math.max(-.32, Math.min(.2, (gx * .8 - gy * .6) * (three || eye ? 4 : 2)));
      c.fillStyle = c.strokeStyle = `rgb(${m.map(v => Math.min(255, v * l) | 0)})`; c.lineWidth = .7; c.beginPath(); for (const q of [k, k + 1, k + nx + 1, k + nx]) c.lineTo(...P[q]); c.closePath(); c.fill(); c.stroke();
    }
    if (eye) {
      grid(c);
      c.beginPath(); g.green.forEach((p, i) => { const q = g.green[(i + 1) % g.green.length]; if (V.depth(...p) > .9 && V.depth(...q) > .9) { c.moveTo(...V.to(...p)); c.lineTo(...V.to(...q)); } }); c.strokeStyle = '#10251f'; c.lineWidth = 1.5; c.stroke(); return frame(); }
    trace(c, g.green); c.strokeStyle = '#10251f'; c.lineWidth = 1.5; c.stroke();
    // Height lines every 3 inches, or every inch in a close-up
    const off = !g.on(...ball); c.save(); if (!off) c.clip(); c.lineWidth = .8; c.strokeStyle = 'rgba(16,37,31,.45)'; c.beginPath();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, id = [k, k + 1, k + nx + 1, k + nx]; if (off && !id.every(q => kind[q] === 2 || kind[q] === 3)) continue; const lo = Math.min(...id.map(q => zz[q])), hi = Math.max(...id.map(q => zz[q])); const H = near ? 36 : 12; for (let l = Math.ceil(lo * H); l <= hi * H; l++) { const e = []; for (let q = 0; q < 4; q++) { const a = id[q], b = id[(q + 1) % 4], u = zz[a] - l / H, v = zz[b] - l / H; if (u * v < 0) { const t = u / (u - v); e.push([P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]); } } if (e.length > 1) { c.moveTo(...e[0]); c.lineTo(...e[1]); } } }
    c.stroke(); c.restore(); grid(c); frame();
  }
  const line = (pts, col, dash) => { cx.beginPath(); pts.forEach(p => cx.lineTo(...V.to(p[0], p[1]))); cx.setLineDash(dash || []); cx.strokeStyle = 'rgba(0,0,0,.55)'; cx.lineWidth = 4.5; cx.stroke(); cx.strokeStyle = col; cx.lineWidth = 2.5; cx.stroke(); cx.setLineDash([]); };
  function dot(p, r, col) { const [x, y] = V.to(p[0], p[1]); if (eye) r *= V.k(p[0], p[1]); if (near === 'hole' && r > 5) r = Math.max(3.5, .0233 * (eye ? V.px?.(p[0], p[1]) || 0 : V.s)); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fillStyle = col; cx.fill(); cx.strokeStyle = '#10251f'; cx.lineWidth = 1.5; cx.stroke(); }
  function frame() {
    if (!g || !base) return; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(base, 0, 0); cx.setTransform(V.r, 0, 0, V.r, 0, 0);
    if ($('gflow').checked) { cx.strokeStyle = 'rgba(16,37,31,.85)'; cx.lineWidth = 1.6; for (const p of flow) { if (eye && p.t.length && V.depth(...p.t[0]) < 1.2) continue; cx.beginPath(); p.t.forEach(q => cx.lineTo(...V.to(q[0], q[1]))); cx.stroke(); if (p.t.length > 1) { const [x, y] = V.to(...p.t.at(-1)); cx.beginPath(); cx.arc(x, y, 2, 0, 7); cx.fillStyle = '#10251f'; cx.fill(); } } }
    if (sol && path) { const e = spot(); for (const q of extra) line(cut(q.of), q.col); line([ball, e], '#fff', [5, 5]); line(cut(path), '#fff'); dot(e, 4, '#f6c62f'); marks(); }
    if (mine) line(roll?.of === mine ? mine.pts.filter(p => p[2] <= roll.t) : mine.pts, '#ff8a70');
    const [px, py] = V.to(...pin), kf = near === 'hole' ? Math.max(1, HOLE * (eye ? V.px(...pin) : V.s) / 5) : eye ? V.k(...pin) : 1, top = eye ? py - V.to(pin[0], pin[1], g.h(...pin) + 1.2)[1] : 30, fw = eye ? top * .4 : 15; cx.beginPath(); cx.ellipse(px, py, 5 * kf, (three || eye ? 2.6 : 5) * kf, 0, 0, 7); cx.fillStyle = '#10251f'; cx.fill(); cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px, py - top); cx.strokeStyle = '#10251f'; cx.lineWidth = 2; cx.stroke(); cx.beginPath(); cx.moveTo(px, py - top); cx.lineTo(px + fw, py - top + fw * .4); cx.lineTo(px, py - top + fw * .8); cx.fillStyle = '#c2321f'; cx.fill();
    const at = roll ? roll.of.pts.findLast(p => p[2] <= roll.t) : null; if (at) dot(ball, 3, '#ccc'); if (roll && roll.of === path) for (const q of extra) dot(q.of.pts.findLast(p => p[2] <= roll.t), 5, q.col); dot(at || ball, 6, '#fff'); now(at);
  }
  // While a putt rolls its line is drawn as it goes. When you step through one, the whole line stays.
  const cut = p => roll && !roll.hold && (roll.of === p || roll.of === path) ? p.pts.filter(q => q[2] <= roll.t) : p.pts;
  // Marks on the line at round distances from the hole.
  const togo = d => path.pts.find(p => Math.hypot(p[0] - pin[0], p[1] - pin[1]) * 3 <= d);
  function marks() {
    if (!near) return; cx.font = '600 13px system-ui,sans-serif'; cx.textAlign = 'left';
    for (const d of near === 'hole' ? [3, 2, 1] : [40, 30, 20, 10, 5]) { if (d > sol.L * 3 - 1.5) continue; const p = togo(d); if (!p || eye && V.depth(p[0], p[1]) < .6) continue; const [x, y] = V.to(p[0], p[1]); cx.beginPath(); cx.arc(x, y, 3.5, 0, 7); cx.fillStyle = '#10251f'; cx.fill(); cx.lineWidth = 3; cx.strokeStyle = 'rgba(16,37,31,.85)'; cx.strokeText(d + ' ft', x + 9, y + 4); cx.fillStyle = '#fff'; cx.fillText(d + ' ft', x + 9, y + 4); }
  }
  // How far a ball has drifted from the line it started on. Left is positive.
  const drift = (p, a) => -(p[0] - ball[0]) * Math.sin(a) + (p[1] - ball[1]) * Math.cos(a);
  const drifted = v => Math.abs(v) * 36 < 1 ? 'on its starting line' : `moved ${len(v)} ${side(v)}`;
  function now(at) {
    if (quiz() || !path || !sol) { $('gnow').textContent = ''; return; } if (!roll) { $('gstep').value = 0; $('gnow').textContent = `${far(sol.L)} to the hole, about ${Math.max(1, Math.round(sol.L))} paces.`; return; }
    if (roll.of !== path || !at) return; const d = Math.hypot(at[0] - pin[0], at[1] - pin[1]); if (!roll.hold) $('gstep').value = Math.round(roll.t / path.t * 100); $('gnow').textContent = d < .02 ? `In the hole, ${drifted(drift(at, sol.a))}.` : `${far(d)} to go, ${drifted(drift(at, sol.a))}.`;
    // Also on the map, which stays in view while you scroll.
    const t = $('gnow').textContent.replace(/\.$/, ''); cx.font = '600 14px system-ui,sans-serif'; const w = cx.measureText(t).width; cx.fillStyle = 'rgba(16,37,31,.88)'; cx.fillRect(8, V.h - 36, w + 20, 28); cx.fillStyle = '#fff'; cx.textAlign = 'left'; cx.fillText(t, 18, V.h - 17);
  }
  const spawn = () => { for (let i = 0; i < 60; i++) { const [a, b] = g.green[Math.random() * g.green.length | 0], [c, d] = g.green[Math.random() * g.green.length | 0], t = Math.random(), x = a + (c - a) * t, y = b + (d - b) * t; if (g.on(x, y)) return { t: [[x, y]], n: 20 + Math.random() * 60 }; } return { t: [], n: 0 }; };
  const creep = p => { const [x, y] = p.t.at(-1) || [0, 0], a = g.gx(x, y), b = g.gy(x, y), s = Math.hypot(a, b) || 1, v = .03 + Math.min(.12, s * 1.6); p.t.push([x - a / s * v, y - b / s * v]); if (p.t.length > 14) p.t.shift(); return --p.n > 0 && g.on(...p.t.at(-1)); };
  let was = 0;
  function tick(now) {
    raf = 0; const d = Math.min(.05, (now - was) / 1000 || .016); was = now; if ($('v-green').hidden || document.hidden || !g) return;
    const fl = $('gflow').checked && !calm.matches; if (fl) flow = flow.map(p => p.t.length && creep(p) ? p : spawn());
    if (roll && !roll.hold) { roll.t += d * ($('gslow').checked && !quiz() ? .35 : 1); if (roll.t >= roll.of.t) { const f = roll.done; roll = null; f && f(); } }
    frame(); if (fl || roll && !roll.hold) go();
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function startFlow() { flow = Array.from({ length: 90 }, spawn); if (calm.matches) flow.forEach(p => { for (let i = 0; i < 10; i++) creep(p); }); frame(); go(); }
  const look = () => { const r = cv.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 80) scrollBy({ top: r.top - 12, behavior: calm.matches ? 'auto' : 'smooth' }); };
  const play = (of, done) => { look(); if (calm.matches) { roll = null; frame(); done && done(); return; } roll = { of, t: 0, done }; go(); };

  const quiz = () => $('gq').getAttribute('aria-pressed') === 'true';
  function read() {
    path = mine = roll = null; extra = []; sol = quiz() ? solve() : solve(PACE[+$('gsoft').value] / 36); $('gans').innerHTML = ''; const L = Math.hypot(pin[0] - ball[0], pin[1] - ball[1]);
    // In a practice round every putt can be tried, even where no line holds.
    if (trip && !sol && L >= .3) { const th = Math.atan2(pin[1] - ball[1], pin[0] - ball[0]); sol = { a: th, th, w: th, pace: .7, L, v: Math.sqrt(2 * drag() * (L + .4)), aim: 0, like: L, up: g.h(...pin) - g.h(...ball) }; }
    if (!sol) $('gread').innerHTML = L < .3 ? 'Move the ball away from the hole.' : `<b>${ft(L)}.</b> No putt from here stays near this hole. Play to the wide part of the green instead.`;
    else { path = sim(sol.a, sol.v); const up = Math.round(sol.up * 36); $('gread').innerHTML = quiz() ? `<b>${ft(L)}.</b> ${rough() ? `The first ${rough()} ft ${rough() === 1 ? 'is' : 'are'} off the green, so hit it harder. ` : ''}Set your aim and pace, then roll it.` : tell(L, up); }
    $('gfrr').hidden = g.on(...ball); more(); $('gguess').hidden = !quiz() || !sol; $('groll').hidden = quiz() || !sol;
    if (quiz()) { const p = path; path = null; hidden = p; $('gaim').max = Math.max(24, Math.ceil(L * 36 * .5)); $('gaim').min = -$('gaim').max; $('gaim').value = 0; $('gpace').max = Math.ceil(L * 3 * 2 + 6 + rough() * 3); $('gpace').value = Math.round(L * 3); labels(); }
    try { const m = JSON.parse(localStorage.getItem('golf-greens') || '{}'); m[g.id] = [ball, pin]; localStorage.setItem('golf-greens', JSON.stringify(m)); } catch (e) {}
    const o = g.on(...ball) ? '' : ball.join(); base && (eye || near || o !== frameKey) ? paint() : frame(); frameKey = o;
  }
  // Pace is how far past the hole a miss would roll on flat ground, in inches.
  const PACE = [4, 9, 14, 24, 36, 48], RIVAL = ['#8fd0ff', '#ffb35c'];
  function more() {
    const q = quiz() || !path || !!trip; $('gmore').hidden = q; $('gtable').innerHTML = $('gmoves').innerHTML = ''; const pi = PACE[+$('gsoft').value]; $('gsoftt').textContent = `Pace: ${['dies at the hole', 'soft', 'normal', 'a little firm', 'firm', 'very firm'][PACE.indexOf(pi)]}`; if (q) return;
    $('gpnote').textContent = sol.firm ? 'That pace won’t hold on this slope. This is the softest one that will.' : ''; const mode = $('gcmp').value, name = p => p === 4 ? 'Soft' : 'Firm', key = c => `<i style="background:${c}"></i>`, miss = o => { const q = past(o); return END[q.end] ? END[q.end].split(' ')[1] : !q.on ? 'off the green' : len(q.d); };
    if (mode === 'in') {
      for (const [i, p] of [4, 36].entries()) { const o = solve(p / 36); if (o && !(o.firm && p < 14)) extra.push({ of: sim(o.a, o.v), o, col: RIVAL[i], n: name(p) }); }
      const row = (n, c, o) => `<tr><th>${key(c)}${n}</th><td>${Math.abs(o.aim) * 36 < 1 ? 'middle' : `${len(o.aim)} ${side(o.aim)}`}</td><td>${miss(o)}</td></tr>`, soft = extra.find(e => e.n === 'Soft'), firm = extra.find(e => e.n === 'Firm');
      $('gtable').innerHTML = `<table><tr><th>Pace</th><th>Aim</th><th>A miss runs</th></tr>${soft ? row('Soft', soft.col, soft.o) : ''}${row('Yours', '#fff', sol)}${firm ? row('Firm', firm.col, firm.o) : ''}</table>${soft ? '' : '<p class="m">A soft putt won’t hold on this slope.</p>'}`;
    } else if (mode === 'same') {
      for (const [i, k] of [.85, 1.15].entries()) extra.push({ of: sim(sol.a, sol.v * Math.sqrt(k)), col: RIVAL[i], n: i ? '15% harder' : '15% softer' });
      const say = r => { if (r.end === 'in') return 'goes in'; if (END[r.end]) return `in ${END[r.end]}`; if (!g.on(r.x, r.y)) return 'off the green'; const x = r.x - pin[0], y = r.y - pin[1], c = Math.cos(sol.th), s = Math.sin(sol.th), al = x * c + y * s, v = y * c - x * s; return `${len(Math.hypot(x, y))} away, ${Math.abs(al) > Math.abs(v) * .4 ? al > 0 ? 'long' : 'short' : ''}${Math.abs(v) > Math.abs(al) * .4 ? ' ' + side(v) : ''}`; };
      $('gtable').innerHTML = `<table><tr><th>Same aim</th><th>Result</th></tr><tr><th>${key(RIVAL[0])}15% softer</th><td>${say(extra[0].of)}</td></tr><tr><th>${key('#fff')}Yours</th><td>${say(path)}</td></tr><tr><th>${key(RIVAL[1])}15% harder</th><td>${say(extra[1].of)}</td></tr></table>`;
    }
    const L = sol.L * 3, D = [40, 30, 20, 10, 5, 3, 1].filter(d => d < L - 1.5).slice(-5), at = D.map(d => [d, togo(d)]).filter(x => x[1]); if (at.length > 1) $('gmoves').innerHTML = `<table><tr><th>To the hole</th><th>Moved so far</th><th>Slope there</th></tr>${at.map(([d, p]) => { const v = drift(p, sol.a); return `<tr><th>${d} ft</th><td>${Math.abs(v) * 36 < 1 ? 'under 1 in' : `${len(v)} ${side(v)}`}</td><td>${(Math.hypot(g.gx(p[0], p[1]), g.gy(p[0], p[1])) * 100).toFixed(1)}%</td></tr>`; }).join('')}<tr><th>At the hole</th><td>${Math.abs(drift(path.pts.at(-1), sol.a)) * 36 < 1 ? 'under 1 in' : `${len(drift(path.pts.at(-1), sol.a))} ${side(drift(path.pts.at(-1), sol.a))}`}</td><td>${(Math.hypot(g.gx(...pin), g.gy(...pin)) * 100).toFixed(1)}%</td></tr></table>`;
  }
  // Where the same putt would stop if it slid over the edge.
  function past(o = sol) { const k = ball, p = pin; ball = p; pin = [p[0] + Math.cos(o.w) * 99, p[1] + Math.sin(o.w) * 99]; const q = sim(o.w, o.pace); ball = k; pin = p; return { d: Math.hypot(q.x - p[0], q.y - p[1]), end: q.end, on: g.on(q.x, q.y) }; }
  function tell(L, up) {
    const b = Math.abs(sol.aim) * 36, q = past();
    return `<b>${ft(L)}, plays like ${ft(sol.like)}${rough() ? ' on the green' : ''}.</b> ${rough() ? `The first ${rough()} ft ${rough() === 1 ? 'is' : 'are'} off the green. ` : ''}${up ? `${Math.abs(up)} in ${up > 0 ? 'uphill' : 'downhill'}.` : 'Level.'}<br>${b < 1 ? 'Aim at the middle.' : `Aim <b>${len(sol.aim)} ${side(sol.aim)}</b> of the hole.`}<br>If it misses, it ${END[q.end] ? `can run into ${END[q.end]}` : !q.on ? 'runs off the green' : `finishes about ${len(q.d)} past`}.`;
  }
  // Feet of the putt's path that are off the green.
  const rough = () => { const P = (path || hidden)?.pts; if (!P || g.on(...ball)) return 0; let s = 0; for (let i = 1; i < P.length && !g.on(P[i][0], P[i][1]); i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return Math.max(1, Math.round(s * 3)); };
  const labels = () => { const a = +$('gaim').value; $('gaimt').textContent = a ? `Aim ${len(a / 36)} ${a > 0 ? 'right' : 'left'} of the hole` : 'Aim at the middle'; $('gpacet').textContent = `Hit it like a flat ${$('gpace').value} ft putt`; };
  // Tries putts from around the hole and reports the easiest and hardest sides to be on.
  function leaves() {
    const keep = ball, out = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, p = [pin[0] + 5 * Math.cos(a), pin[1] + 5 * Math.sin(a)]; if (!g.on(...p)) continue; ball = p; const s = solve(); if (!s) { out.push({ p, bad: 99 }); continue; } const q = past(s); out.push({ p, s, q, bad: Math.abs(s.aim) * 3 + Math.max(0, 5 - s.like) * 1.5 + q.d * 1.5 + (q.on ? 0 : 20) }); } ball = keep;
    out.sort((a, b) => a.bad - b.bad); const t = o => o.s ? `plays like ${ft(o.s.like)}${Math.abs(o.s.aim) * 36 < 1 ? ', straight' : `, aim ${len(o.s.aim)} ${side(o.s.aim)}`}${o.q.on ? `, a miss runs ${len(o.q.d)} past` : ', a miss runs off the green'}` : 'you can’t stop a putt near the hole';
    $('gleave').innerHTML = out.length > 1 ? `<b>Best side of this hole: ${where(out[0].p, pin)}.</b> From 15 ft, it ${t(out[0])}.<br><b>Hardest: ${where(out.at(-1).p, pin)}.</b> ${out.at(-1).s ? 'From 15 ft, it ' : 'From 15 ft, '}${t(out.at(-1))}.` : '';
  }
  function shape() {
    let hi = null, lo = null, n = 0, flat = 0, steep = 0; g.kind.forEach((k, i) => { if (k !== 3) return; const p = [g.x0 + i % g.nx * g.st, g.y0 + (i / g.nx | 0) * g.st, g.zz[i]], s = Math.hypot(g.sx[i], g.sy[i]) * 100; n++; if (s < 3) flat++; if (s >= 5) steep++; if (!hi || p[2] > hi[2]) hi = p; if (!lo || p[2] < lo[2]) lo = p; });
    const xs = g.green.map(p => p[0]), ys = g.green.map(p => p[1]), m = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; $('gshape').innerHTML = `Highest point: <b>${where(hi, m)}</b>. Lowest: <b>${where(lo, m)}</b>, ${((hi[2] - lo[2]) * 3).toFixed(1)} ft below. About ${Math.round(flat / n * 100)}% of the green slopes under 3%, where a pin and a putt are both manageable. ${Math.round(steep / n * 100)}% is 5% or steeper.`;
  }
  // Greens in a fixed order, North Ranch first. A flat one has an outline but no slope map, so it can't be studied.
  const sorted = () => Object.values(all).sort((a, b) => (a.course !== 'North Ranch') - (b.course !== 'North Ranch') || String(a.course).localeCompare(b.course) || String(a.name).localeCompare(b.name, 'en', { numeric: true })), study = () => sorted().filter(x => !x.flat);
  window.greenOptions = l => { const c = [...new Set(l.map(x => x.course))], o = x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`; return c.length < 2 ? l.map(o).join('') : c.map(k => `<optgroup label="${esc(k || 'Other')}">${l.filter(x => x.course === k).map(o).join('')}</optgroup>`).join(''); };
  function open(id) { g = all[id] && !all[id].flat ? load(all[id]) : null; $('gnone').hidden = !!g; $('gbox').hidden = !g; $('gdel').hidden = !g; if (!g) return; $('gpick').value = id; const was = eye, wn = near; near = ''; roll = null; extra = []; sol = path = mine = hidden = null; pin = [...g.pin]; ball = null; eye = false; view(); let far = 0; for (const p of g.green) { const q = [V.mx + (p[0] - V.mx) * .75, V.my + (p[1] - V.my) * .75], d = Math.hypot(q[0] - pin[0], q[1] - pin[1]); if (g.on(...q) && q[1] < pin[1] && Math.hypot(g.gx(...q), g.gy(...q)) < .045 && d > far && d < 13) { far = d; ball = q; } } ball ||= [pin[0], pin[1] - 5]; try { const m = JSON.parse(localStorage.getItem('golf-greens') || '{}')[id]; if (m?.length === 2 && can(m[0]) && g.on(...m[1])) [ball, pin] = m; } catch (e) {} if (trip?.id === id) { ball = trip.b; pin = trip.p; $('gtrip').hidden = true; $('gtry').hidden = false; } else if (trip) { trip = null; quit(); } $('gsrc').textContent = `${g.name}. Source: ${g.source}.`; base = null; view(); shape(); eye = was; near = wn; read(); paint(); tips(); leaves(); if ($('gflow').checked) startFlow(); }
  function show() { if (!$('v-green').hidden) open(g?.id && all[g.id] && !all[g.id].flat ? g.id : study()[0]?.id); }

  cv.onclick = e => {
    if (moved) return; const b = cv.getBoundingClientRect(), X = e.clientX - b.left, Y = e.clientY - b.top; let p;
    if (!three && !eye) p = [V.mx + (X - V.w / 2) / V.s, V.my - (Y - V.h / 2) / V.s];
    else { let best = 1e9; g.kind.forEach((k, i) => { if (k !== 3 && (k !== 2 || tap === 'pin')) return; const q = [g.x0 + i % g.nx * g.st, g.y0 + (i / g.nx | 0) * g.st], [x, y] = V.to(q[0], q[1], g.zz[i]), d = eye && V.depth(...q) < 1 ? 1e9 : Math.hypot(x - X, y - Y); if (d < best) { best = d; p = q; } }); if (best > 30) p = null; }
    if (!p) return toast('Tap on or near the green'); if (trip) return toast('Finish this putt first'); if (tap === 'pin' && !g.on(...p)) return toast('The hole has to be on the green'); if (!can(p)) return toast({ 1: 'That’s a bunker', 4: 'That’s water' }[g.k(...p)] || 'No slope data out there. Try closer to the green'); if (tap === 'pin') { pin = p; read(); leaves(); } else { ball = p; read(); }
  };
  let sx0 = null, moved = false, yaw0 = 0;
  cv.onpointerdown = e => { sx0 = e.clientX; yaw0 = yaw; moved = false; };
  cv.onpointermove = e => { if (sx0 === null || !(e.buttons || e.pointerType === 'touch')) return; if (Math.abs(e.clientX - sx0) > 6) moved = true; if (three && moved) { yaw = yaw0 + (e.clientX - sx0) / 120; cancelAnimationFrame(cv.q); cv.q = requestAnimationFrame(() => paint(true)); } };
  const rest = () => { if (sx0 !== null && three && moved) { cancelAnimationFrame(cv.q); paint(); } sx0 = null; }; addEventListener('pointerup', rest); cv.onpointercancel = rest;
  const press = (ids, on) => ids.forEach(i => $(i).setAttribute('aria-pressed', i === on));
  const TIP = { gflat: 'The tee is toward the bottom.', g3d: 'Drag sideways to turn it. Heights are stretched 5 times so you can see them.', geye: 'Standing behind the ball. Heights are doubled so you can see them.' };
  for (const i in TIP) $(i).onclick = () => { three = i === 'g3d'; eye = i === 'geye'; press(Object.keys(TIP), i); paint(); tips(); };
  const tips = () => { $('gtip').textContent = eye && near === 'hole' ? 'Close to the hole, on the line the ball comes in. Heights are doubled.' : near && !three && !eye ? 'The tee is toward the bottom. Thin lines are 1 inch of height apart.' : TIP[eye ? 'geye' : three ? 'g3d' : 'gflat']; if (+$('ggrid').value && g?.h) $('gtip').textContent += small() ? ' Zoom in to see the grid.' : ` Grid squares are ${$('ggrid').value} ft, lined up with your putt.`; };
  const ZOOM = { gz0: '', gz1: 'putt', gz2: 'hole' }; for (const i in ZOOM) $(i).onclick = () => { near = ZOOM[i]; press(Object.keys(ZOOM), i); paint(); tips(); };
  // Deals a fair putt: a hole on a playable slope and a ball 8 to 45 feet away.
  $('gnew').onclick = () => { if (trip) return toast('Finish this putt first'); const any = () => { const xs = g.green.map(p => p[0]), ys = g.green.map(p => p[1]), a = Math.min(...xs), b = Math.min(...ys); return [a + Math.random() * (Math.max(...xs) - a), b + Math.random() * (Math.max(...ys) - b)]; }, clear = p => [0, 1, 2, 3].every(i => g.on(p[0] + 3 * Math.cos(i * 1.571), p[1] + 3 * Math.sin(i * 1.571))); for (let n = 0; n < 900; n++) { const p = any(), b = any(), d = Math.hypot(p[0] - b[0], p[1] - b[1]); if (g.on(...p) && g.on(...b) && clear(p) && Math.hypot(g.gx(...p), g.gy(...p)) < .032 && d > 2.7 && d < 15) { pin = p; ball = b; read(); if (sol) { leaves(); return look(); } } } };
  // Deals a putt from the mown ground beside the green.
  $('gnewoff').onclick = () => { if (trip) return toast('Finish this putt first'); const S = [], P = []; g.kind.forEach((k, i) => { const p = [g.x0 + i % g.nx * g.st, g.y0 + (i / g.nx | 0) * g.st]; if (k === 2 && !g.on(...p) && g.cell(...p) === 'g') S.push(p); if (k === 3 && Math.hypot(g.sx[i], g.sy[i]) < .032 && [0, 1, 2, 3].every(q => g.on(p[0] + 3 * Math.cos(q * 1.571), p[1] + 3 * Math.sin(q * 1.571)))) P.push(p); }); const keep = [ball, pin]; for (let n = 0; n < 60 && S.length && P.length; n++) { ball = S[Math.random() * S.length | 0]; pin = P[Math.random() * P.length | 0]; const d = Math.hypot(ball[0] - pin[0], ball[1] - pin[1]); if (d < 4 || d > 22 || !solve()) continue; read(); if (sol) { paint(); leaves(); return look(); } } [ball, pin] = keep; read(); toast('No good putt from off this green'); };
  $('gfr').onchange = () => { try { localStorage.setItem('golf-fringe', $('gfr').value); } catch (e) {} if (g?.h) { read(); leaves(); } };
  for (const i of ['gball', 'gpin']) $(i).onclick = () => { tap = i.slice(1); press(['gball', 'gpin'], i); };
  $('gflow').onchange = () => $('gflow').checked ? startFlow() : frame();
  $('ggrid').onchange = () => { try { localStorage.setItem('golf-grid', $('ggrid').value); } catch (e) {} if (g?.h) { paint(); tips(); } };
  $('gsp').onchange = () => { try { localStorage.setItem('golf-stimp', $('gsp').value); } catch (e) {} if (!g?.h) return; read(); leaves(); };
  $('groll').onclick = () => play(path);
  $('gsoft').oninput = $('gcmp').onchange = read;
  $('gstep').oninput = e => { if (!path) return; roll = { of: path, t: e.target.value / 100 * path.t, hold: true }; frame(); go(); };
  $('gq').onclick = () => { if (trip) return toast('Finish this putt first'); $('gq').setAttribute('aria-pressed', !quiz()); read(); };
  $('gaim').oninput = $('gpace').oninput = labels;
  $('gtry').onclick = () => {
    const L = sol.L, a = sol.th - Math.atan(+$('gaim').value / 36 / L), v = Math.sqrt(2 * drag() * +$('gpace').value / 3); mine = sim(a, v); path = null; $('gans').innerHTML = '';
    play(mine, () => {
      path = hidden; const d = Math.hypot(mine.x - pin[0], mine.y - pin[1]), r = sim(a, v, true);
      $('gans').innerHTML = `<b>${mine.end === 'in' ? 'Holed it.' : END[mine.end] ? `That ran into ${END[mine.end]}.` : !g.on(mine.x, mine.y) ? 'That ran off the green.' : `Finished ${len(d)} away${r.end === 'line' ? `, passing ${Math.abs(r.c) < .06 ? 'over the hole too fast' : `${len(r.c)} ${side(r.c)} of the hole`}` : ', short'}.`}</b><br>The read: ${tell(L, Math.round(sol.up * 36)).replace(/^<b>(.*?)<\/b>/, '$1')}`; frame(); after();
    });
  };
  $('gpick').onchange = e => open(e.target.value);
  $('gfile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); if (d.type !== 'golf-green' || !Array.isArray(d.greens)) throw 0;
      for (const x of d.greens) if (!/^[\w:-]+$/.test(x.id) || !(x.nx > 3 && x.ny > 3) || x.z?.length !== x.nx * x.ny || x.ok?.length !== x.z.length || !(x.green?.length > 5) || !Array.isArray(x.bunkers) || x.pin?.length !== 2) throw 0;
      await store.maps(d.greens); open((d.greens.find(x => !x.flat) || d.greens[0]).id); toast(d.greens.length > 1 ? `${d.greens.length} greens added` : `${d.greens[0].name} added`);
    } catch (x) { toast(x?.name && !['SyntaxError', 'TypeError'].includes(x.name) ? 'That did not save. Your phone may be out of space' : 'That is not a green file'); }
  };
  $('gdel').onclick = async () => { const id = g.id, d = all[id]; try { await store.doc('settings/green-' + id).delete(); } catch (e) { return toast('That did not delete'); } toast('Deleted', () => store.doc('settings/green-' + id).set(d)); };
  // The hole page links here when it has a green for the hole.
  // Practice round: putts are counted, and each miss is played from where it stops.
  let trip = null, stamp = 0;
  window.puttFrom = (id, b, p, shots) => { trip = { id, b: [...b], p: [...p], n: shots, putts: 0 }; if ($('gq').getAttribute('aria-pressed') !== 'true') $('gq').setAttribute('aria-pressed', true); three = false; eye = true; near = ''; press(Object.keys(ZOOM), 'gz0'); press(Object.keys(TIP), 'geye'); tips(); g = { id }; location.hash = 'green'; setTimeout(() => $('gbox').scrollIntoView(), 80); };
  function after() {
    if (!trip || trip.id !== g.id) return; trip.n++; trip.putts++; const r = mine; $('gtrip').hidden = false; $('gtry').hidden = true;
    const far = Math.hypot(r.x - pin[0], r.y - pin[1]) * 3, wet = r.end === 'water', off = wet || !g.on(r.x, r.y) || r.end === 'bunker', at = wet ? r.pts.findLast(p => can([p[0], p[1]])).slice(0, 2) : [r.x, r.y]; if (wet) trip.n++; $('gtript').textContent = r.end === 'in' ? `In the hole. That's ${trip.n} shots, ${trip.putts} ${trip.putts === 1 ? 'putt' : 'putts'}.` : wet ? `In the water. With the penalty that's ${trip.n} shots.` : off ? `Off the green after ${trip.n} shots.` : `${trip.n} shots so far, ${far < 1.5 ? 'a tap-in' : Math.round(far) + ' ft'} left.`;
    $('gnext').textContent = r.end === 'in' ? 'See your score' : off ? 'Play on from there' : far < 1.5 ? 'Tap it in' : 'Next putt';
    $('gnext').onclick = () => { const t = trip; if (r.end === 'in' || !off && far < 1.5) { trip = null; quit(); return puttDone(t.n + (r.end === 'in' ? 0 : 1)); } if (off) { trip = null; quit(); return puttDone(t.n, at); } trip.b = [r.x, r.y]; ball = [r.x, r.y]; $('gtrip').hidden = true; $('gtry').hidden = false; read(); };
  }
  const quit = () => { $('gtrip').hidden = true; $('gtry').hidden = false; $('gq').setAttribute('aria-pressed', false); };
  window.greenList = () => sorted().map(({ id, name, hole, course }) => ({ id, name, hole, course })); window.greenLoad = id => load(all[id]); window.greenStamp = () => stamp;
  window.greenFor = id => !!all[id] && !all[id].flat; window.greenFlat = id => !!all[id]?.flat; window.openGreen = id => { g = { id }; location.hash = 'green'; setTimeout(() => $('gbox').scrollIntoView(), 60); };
  try { const v = localStorage.getItem('golf-fringe'); if (v) $('gfr').value = v; } catch (e) {}
  try { const v = localStorage.getItem('golf-grid'); if (v) $('ggrid').value = v; } catch (e) {}
  try { const v = localStorage.getItem('golf-stimp'); if (v) $('gsp').value = v; } catch (e) {}
  $('gkey').innerHTML = ['0-1%', '1-2%', '2-3%', '3-4%', '4-5%', '6%+'].map((t, i) => `<span><i style="background:rgb(${SCALE[i][1]})"></i>${t}</span>`).join('');
  store.collection('settings').onSnapshot(q => {
    const now = {}; for (const d of q.docs) if (d.id.startsWith('green-') && d.id !== 'green-speeds') { const x = d.data(); now[x.id] = x; }
    const a = Object.keys(now).join(), same = a === Object.keys(all).join() && Object.keys(all).length; all = now; stamp++; if (same) return;
    $('gpick').innerHTML = greenOptions(study()); $('gpl').hidden = !a; show();
  });
  addEventListener('hashchange', () => setTimeout(show)); addEventListener('resize', () => { if (g && !$('v-green').hidden && cv.clientWidth !== V.w) paint(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); }); setTimeout(show);
})();
