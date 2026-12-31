// Wind for planning. Set by hand, or read from the forecast for a day and tee time. Used by the course plan and the practice round.
// Each course: latitude, longitude, and the compass direction each hole plays, tee to green. Directions were read from OpenStreetMap
// (© OpenStreetMap contributors) and the wind arrows on Arccos hole maps. They are good to about 10 degrees.
(() => {
  const PLACES = {
    NR: [34.193,-118.805,{V:[249,339,317,280,54,120,303,121,131],O:[133,113,113,57,310,289,279,330,253],L:[197,175,230,224,347,355,65,116,43]}],
    'bandon-dunes': [43.187,-124.394,[20,63,257,224,12,13,75,254,149,250,343,248,161,324,319,188,103,50]],
    'pacific-dunes': [43.198,-124.394,[353,319,341,190,163,36,164,352,219,337,13,4,5,187,158,143,31,194]],
    'bandon-trails': [43.179,-124.386,[193,152,165,355,58,4,138,2,130,279,215,87,248,188,359,10,308,344]],
    'old-macdonald': [43.206,-124.389,[344,13,212,187,251,333,338,88,191,153,4,195,3,55,266,70,143,175]],
    'sheep-ranch': [43.218,-124.393,[307,184,235,141,298,160,197,45,228,10,26,260,84,206,316,334,24,129]],
    'sterling-hills': [34.243,-119.092,[63,115,128,204,17,195,35,298,188,196,114,46,231,125,119,18,223,11]],
    'torrey-south': [32.898,-117.25,[243,176,209,354,171,36,197,67,176,180,251,293,112,337,351,230,37,351]],
    'torrey-north': [32.909,-117.248,[347,344,246,40,171,346,170,193,162,254,69,85,331,243,186,355,83,158]],
    aviara: [33.099,-117.289,[260,346,325,344,22,124,164,179,155,21,18,349,341,79,202,171,189,258]],
    maderas: [33.039,-117.026,[13,359,184,23,188,211,23,281,109,3,257,73,260,0,190,172,168,117]],
    'monarch-beach': [33.485,-117.722,[160,309,198,24,80,10,10,187,198,82,93,186,128,288,67,19,283,267]],
    'coyote-hills': [33.895,-117.907,[93,84,162,146,275,9,274,249,326,176,232,274,93,76,275,97,116,4]],
    wilshire: [34.077,-118.332,[281,160,13,71,193,236,108,50,8,330,282,357,339,179,217,93,302,125]],
    'strawberry-farms': [33.65,-117.802,[317,319,313,330,146,320,150,126,137,183,168,178,3,182,347,353,53,31]],
    'oak-creek': [33.681,-117.773,[316,311,32,40,222,128,324,39,169,356,332,132,315,33,146,295,138,188]],
    mulholland: [34.146,-118.55,[9,273,228,89,261,249,73,83,67,248,254,353,133,173,249,107,60,99,35,38,253,282,276,107,194,23,212]]
  };
  const $ = i => document.getElementById(i), PTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'], pt = d => PTS[Math.round(((d % 360) + 360) % 360 / 22.5) % 16];
  const base = c => courseList()[c]?.of || (c in PLACES || courseList()[c] ? c : 'NR'), rad = d => d * Math.PI / 180, two = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  // w: how it was set ('hand', 'forecast' or 'usual'), and the hours it covers: [speed, compass direction it blows from, gust, temperature, chance of rain].
  let w = null, busy = false, msg = ''; try { w = JSON.parse(localStorage.getItem('golf-wind')); if (!w?.hours?.length) w = null; } catch (e) {}
  const keep = v => { w = v; try { v ? localStorage.setItem('golf-wind', JSON.stringify(v)) : localStorage.removeItem('golf-wind'); } catch (e) {} draw(); dispatchEvent(new Event('wind')); };
  // Hand-set wind is good anywhere. A forecast only counts at the course it was read for. About 15 minutes a hole.
  const on = c => w && (w.how === 'hand' || w.c === base(c)) ? w : null;
  const at = (h, c) => { const x = on(c); if (!x) return null; const a = x.hours[Math.min(x.hours.length - 1, Math.floor(((x.min || 0) + (h - 1) * 15) / 60))]; return a[0] > 0 ? { mph: a[0], from: a[1] } : null; };
  const dir = id => { const [c, n] = id.includes(':') ? id.split(':') : ['NR', id.slice(1)], d = PLACES[c]?.[2]; return (c === 'NR' ? d?.[id[0]] : d)?.[n - 1] ?? null; };
  // Into the wind adds about 1% for each mph. Downwind takes off about half that. Side wind moves the ball about 0.7% of the distance for each mph.
  const rel = (x, way) => { const a = rad(x.from - way), head = x.mph * Math.cos(a), push = -x.mph * Math.sin(a); return { head, push, plays: 1 + (head > 0 ? .01 : .005) * head, drift: .007 * push }; };
  const words = r => { const h = Math.round(Math.abs(r.head)), p = Math.round(Math.abs(r.push)), a = h >= 3 ? `${h} mph ${r.head > 0 ? 'into you' : 'helping'}` : '', b = p >= 3 ? `${p} mph from the ${r.push > 0 ? 'left' : 'right'}` : ''; return [a, b].filter(Boolean).join(', ') || 'Barely any wind'; };
  const day = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }), clock = m => `${(m / 60 | 0) % 12 || 12}:${two(m % 60)} ${m < 720 ? 'AM' : 'PM'}`;
  const HOLES = 5;
  async function read(u) { const r = await fetch(u); if (!r.ok) throw Error(r.status); const j = await r.json(); if (!j.hourly?.time) throw Error('no data'); return j.hourly; }
  async function get(c, date, time) {
    const p = PLACES[base(c)], gap = Math.round((new Date(date + 'T12:00') - new Date(iso(new Date()) + 'T12:00')) / 864e5), [hh, mm] = time.split(':').map(Number);
    if (gap < 0) return toast('Pick today or a later day'); if (busy) return; busy = true; msg = 'Getting the weather…'; draw();
    const q = `latitude=${p[0]}&longitude=${p[1]}&wind_speed_unit=mph&temperature_unit=fahrenheit&timezone=auto`, need = Array.from({ length: HOLES }, (_, i) => hh + i).filter(x => x < 24), keys = need.map(x => `T${two(x)}:00`);
    try {
      let hours, how = 'forecast', span;
      if (gap <= 15) {
        const h = await read(`https://api.open-meteo.com/v1/forecast?${q}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,temperature_2m,precipitation_probability&start_date=${date}&end_date=${date}`);
        hours = keys.map(k => { const i = h.time.indexOf(date + k); return i < 0 || h.wind_speed_10m[i] == null || h.wind_direction_10m[i] == null ? null : [Math.round(h.wind_speed_10m[i]), Math.round(h.wind_direction_10m[i]), h.wind_gusts_10m?.[i] == null ? null : Math.round(h.wind_gusts_10m[i]), h.temperature_2m?.[i] == null ? null : Math.round(h.temperature_2m[i]), h.precipitation_probability?.[i] ?? null]; }).filter(Boolean);
      } else {
        // Too far out to forecast, so use what the wind did around this date in each of the last five years.
        how = 'usual'; const y = new Date().getFullYear(), md = date.slice(5) === '02-29' ? '02-28' : date.slice(5), last = new Date(y + '-' + md + 'T12:00') < new Date(Date.now() - 12 * 864e5) ? y : y - 1;
        const sets = await Promise.all([0, 1, 2, 3, 4].map(k => { const d = new Date(`${last - k}-${md}T12:00`), a = new Date(d), b = new Date(d); a.setDate(a.getDate() - 3); b.setDate(b.getDate() + 3); return read(`https://archive-api.open-meteo.com/v1/archive?${q}&hourly=wind_speed_10m,wind_direction_10m,temperature_2m&start_date=${iso(a)}&end_date=${iso(b)}`); })), all = [];
        hours = keys.map(k => { const v = []; for (const h of sets) h.time.forEach((t, i) => { if (t.endsWith(k) && h.wind_speed_10m[i] != null && h.wind_direction_10m[i] != null) v.push([h.wind_speed_10m[i], h.wind_direction_10m[i], h.temperature_2m?.[i]]); }); if (v.length < 10) return null; const s = v.map(x => x[0]).sort((a, b) => a - b), X = v.reduce((a, x) => a + x[0] * Math.sin(rad(x[1])), 0), Y = v.reduce((a, x) => a + x[0] * Math.cos(rad(x[1])), 0), T = v.map(x => x[2]).filter(x => x != null); all.push(...s); return [Math.round(s[s.length >> 1]), Math.round((Math.atan2(X, Y) * 180 / Math.PI + 360) % 360), null, T.length ? Math.round(T.reduce((a, b) => a + b, 0) / T.length) : null, null]; }).filter(Boolean);
        all.sort((a, b) => a - b); span = [Math.round(all[all.length * .2 | 0]), Math.round(all[all.length * .8 | 0])];
      }
      if (!hours.length) throw Error('no data'); msg = ''; busy = false; keep({ how, c: base(c), date, min: mm, start: hh * 60 + mm, hours, span, got: Date.now() });
    } catch (e) { busy = false; msg = navigator.onLine === false ? 'You’re offline. Set the wind by hand below, or try again with a signal.' : 'The weather service didn’t answer. Try again, or set the wind by hand below.'; draw(); }
  }
  const nameOf = c => c === 'NR' ? 'North Ranch' : courseList()[c]?.club || courseList()[c]?.name || c;
  function sum(c) {
    if (!w) return 'No wind set. Plans are for a calm day.';
    if (w.how === 'hand') return `<b>${w.hours[0][0]} mph from the ${pt(w.hours[0][1])}</b>, set by you, for every course.`;
    if (!on(c)) return `The wind you have is for ${nameOf(w.c)}, so this course is planned as calm.`;
    const a = w.hours[0], b = w.hours.at(-1), g = Math.max(...w.hours.map(x => x[2] || 0)), rain = Math.max(...w.hours.map(x => x[4] ?? -1)), past = w.date < iso(new Date());
    return `<b>${day(w.date)}, ${clock(w.start)}: ${a[0]} mph from the ${pt(a[1])}</b>${w.hours.length > 1 ? `, then ${b[0]} mph from the ${pt(b[1])} by the finish` : ''}.${g ? ` Gusts to ${g}.` : ''}${a[3] != null ? ` ${a[3]}°${b[3] !== a[3] ? ` to ${b[3]}°` : ''}.` : ''}${rain >= 0 ? ` Chance of rain up to ${rain}%.` : ''}<br>${w.how === 'usual' ? `Too far off to forecast. This is the usual wind around that date over the last five years. It was usually between ${w.span[0]} and ${w.span[1]} mph.` : `Forecast read ${new Date(w.got).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${new Date(w.got).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}. Get it again closer to the day.`}${past ? ' <b>That day has passed.</b>' : ''}`;
  }
  function draw() {
    const c = courseNow(), known = !!PLACES[base(c)]; $('wsum').innerHTML = sum(c); $('wmsg').textContent = msg; $('wmsg').hidden = !msg; $('wget').disabled = busy; $('wday').min = iso(new Date());
    $('wfc').hidden = !known; $('wno').hidden = known; $('wclear').hidden = !w;
    if (!$('wday').value) $('wday').value = w?.date && w.date >= iso(new Date()) ? w.date : iso(new Date(Date.now() + 864e5)); if (!$('wtime').value) $('wtime').value = w?.start ? `${two(w.start / 60 | 0)}:${two(w.start % 60)}` : '08:00';
    if (w?.how === 'hand' && !$('wbox').contains(document.activeElement)) { $('wmph').value = w.hours[0][0]; $('wfrom').value = w.hours[0][1]; }
  }
  $('wfrom').innerHTML = PTS.map((p, i) => `<option value="${i * 22.5}">${p}</option>`).join(''); $('wfrom').value = 315;
  $('wget').onclick = () => { if (!$('wday').value || !$('wtime').value) return toast('Pick a day and a tee time'); get(courseNow(), $('wday').value, $('wtime').value); };
  $('wset').onclick = () => { const v = Number($('wmph').value); if (!$('wmph').value.trim() || !(v >= 0 && v <= 60)) return toast('Type a speed from 0 to 60'); msg = ''; $('wmph').blur(); keep(v ? { how: 'hand', hours: [[Math.round(v), +$('wfrom').value]] } : null); toast(v ? 'Wind set for every course' : 'Wind cleared'); };
  $('wclear').onclick = () => { const old = w; msg = ''; keep(null); toast('Wind cleared', () => keep(old)); };
  // Moving to another course reads the same day and time there.
  const follow = () => { if (w && w.how !== 'hand' && !on(courseNow()) && PLACES[base(courseNow())] && w.date >= iso(new Date())) get(courseNow(), w.date, `${two(w.start / 60 | 0)}:${two(w.start % 60)}`); };
  window.wind = { follow, at, dir, rel, words, pt, on, sum, draw, get };
  setTimeout(draw);
})();
