// Course plan. Turns card yardage, tee-to-green elevation and club distances into a plan for each hole.
(() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const TEES = ['III', 'II', 'Oak Leaf'];
  const NINES = {
    V: { name: 'Valley', par: [4,4,3,4,4,4,3,5,4], up: [-86,0,2,-19,25,7,-29,31,15],
      III: [437,362,165,360,298,370,152,482,385], II: [447,379,188,426,325,388,175,498,398], 'Oak Leaf': [470,415,201,467,346,400,189,511,413],
      note: { 1: t => { const k = { 'Oak Leaf': 0, II: 23, III: 33 }[t]; return `Turns left. An older map shows bunkers right at ${195 - k} to ${212 - k} yards and left at ${189 - k} to ${207 - k}.`; }, 5: () => 'A barranca was restored in the approach area. Know the carry before you pick a club.', 9: () => 'Hazards were placed to make you choose a side off the tee.' } },
    O: { name: 'Oaks', par: [4,4,5,3,4,5,4,3,4], up: [-23,-42,-56,-27,45,44,7,9,0],
      III: [243,352,485,163,331,435,352,145,362], II: [277,392,515,183,362,471,364,165,422], 'Oak Leaf': [315,402,532,192,421,485,401,186,431],
      end: { 1: ['III', 185] },
      note: { 1: () => 'Left of the fairway bunkers, the fairway ends in a hazard. The limit below is for that line.', 6: () => 'One course reviewer found the driving area so tight that a 7-iron was the play. If that matches what you see, treat it as a three-shot hole with irons.' } },
    L: { name: 'Lakes', par: [4,4,3,5,4,5,4,3,4], up: [-66,-58,-34,-64,23,45,59,-22,63],
      III: [414,382,181,517,383,471,342,164,361], II: [434,407,216,555,408,487,366,214,386], 'Oak Leaf': [462,415,228,581,415,493,382,235,386],
      note: {
        1: () => 'Club tip: hazard down the right, big oak on the left.',
        2: () => 'Club tip: water right. The fairway climbs in the landing area, so decide on a 185 to 210 yard tee shot. Miss left.',
        3: () => 'Club tip: downhill, big green with hard slopes. Par is a good score.',
        4: () => 'Club tip: safe drive is left, hazard right. Lay up to the top of the hill. Bunkers front and back right.',
        5: () => 'Club tip: uphill into the usual wind, so take 2 or 3 more clubs. False front, pot bunker left, three tiers.',
        6: () => 'Club tip: uphill into the wind, water left. One more club to the raised green.',
        7: () => 'Club tip: wide fairway, slight turn right. Bunkers right, and a miss left is a hard up and down. Stay below the hole.',
        8: () => 'Club tip: club choice decides it. Take the longer one.',
        9: () => 'Club tip: uphill, one more club. Three tiers, big bunker front left.' } }
  };
  const ROUTES = {
    VO: { n: 'VO', si: [3,5,15,1,13,7,9,17,11,10,2,12,16,4,6,8,18,14], cr: { III: [69.7,125], II: [72,131], 'Oak Leaf': [73.8,135] } },
    OL: { n: 'OL', si: [9,1,11,15,3,5,7,17,13,4,6,16,12,2,18,14,10,8], cr: { III: [70.3,127], II: [72.9,133], 'Oak Leaf': [74.5,137] } },
    LV: { n: 'LV', si: [3,5,15,11,1,17,13,9,7,4,6,16,2,14,8,10,18,12], cr: { III: [71.2,127], II: [73.5,133], 'Oak Leaf': [74.9,137] } }
  };
  const START = { Driver: 201, '3-wood': 185, '3-hybrid': 183, '4-hybrid': 175, '5-iron': 155, '6-iron': null, '7-iron': 136, '8-iron': 126, '9-iron': 116, PW: null, AW: 100, '54°': 85, '58°': 70 };
  const WHEN = ['Any time', 'Morning or cool', 'Afternoon or warm', 'Tailwind', 'Into the wind', 'Firm ground', 'Soft ground'];
  const today = () => new Date().toDateString();
  let clubs = { ...START }, notes = {}, plays = {}, ends = {}, goal = 9.9, now = null, s = { r: 'VO', t: 'III', h: 1 };
  try { const d = JSON.parse(localStorage.getItem('golf-course')); if (ROUTES[d?.r] && TEES.includes(d.t) && d.h >= 1 && d.h <= 18) s = d; if (s.on !== today() || !WHEN.includes(s.w)) s.w = ''; } catch (e) {}
  // Your own play for a hole and tee: the one for today's conditions, else the any-time one.
  const mine = o => plays[o.id + '|' + s.t] || [], active = o => (s.w && mine(o).find(x => x.w === s.w)) || mine(o).find(x => x.w === 'Any time');
  const at = h => { const k = s.r[h > 9 ? 1 : 0], i = (h - 1) % 9, n = NINES[k]; return { k, i, n, id: k + (i + 1), par: n.par[i], yds: n[s.t][i], up: n.up[i], note: n.note[i + 1]?.(s.t) }; };
  // Shortest club that covers the distance; the driver is only used off the tee.
  const pick = d => Object.entries(clubs).filter(([c, y]) => c !== 'Driver' && y).sort((a, b) => a[1] - b[1]).find(([, y]) => y >= d - 2)?.[0];
  // Where the fairway runs out, moved to the tee being played. A saved number beats the built-in estimate; 0 means none.
  const endOf = o => { const e = ends[o.id] || o.n.end?.[o.i + 1]; return e && e[1] ? e[1] + o.yds - o.n[e[0]][o.i] : null; };
  // Good shots run about 5% past normal, and warm, firm or downwind ones about 5% more.
  const reach = () => 1.05 + (['Afternoon or warm', 'Tailwind', 'Firm ground'].includes(s.w) ? .05 : 0);
  const teeClub = o => { const e = endOf(o); return e ? Object.entries(clubs).filter(([, y]) => y && y * reach() <= e).sort((a, b) => b[1] - a[1])[0]?.[0] || '58°' : 'Driver'; };
  function plan(o, own) {
    const pl = Math.round(o.yds + o.up / 3), tee = own && clubs[own.c] ? own.c : o.par === 3 ? 'Driver' : teeClub(o), D = clubs[tee], W = Math.max(clubs['3-wood'], clubs['3-hybrid']), steps = [], out = { pl, steps };
    const app = (d, pre) => { if (d < 30) return steps.push(`That should finish near the front of the green. From a tight lie, <b>bump or putt</b> it on.`); const c = pick(d + 5); steps.push(c ? `${pre} about ${d} yards. Play it as ${d + 5}: <b>${c}</b> to the back-middle.` : `${pre} about ${d} yards, the limit of your <b>3-wood</b>. The front edge is a good result.`); };
    if (o.par === 3) {
      if (own) { steps.push(`<b>${esc(own.c)}</b>, your play. The hole plays about ${pl}.`); out.t = pl <= 165 ? 3 : 4; return out; }
      const c = pick(pl + 5);
      if (c) { steps.push(`Play it as ${pl + 5} yards: <b>${c}</b> to the middle, whatever the pin.`); out.t = pl <= 165 ? 3 : 4; }
      else { steps.push(`Plays ${pl}, past your 3-wood. <b>${D >= pl - 10 ? 'Driver' : '3-wood'}</b> at the open side of the front edge.`); steps.push('A chip and two putts is a fine 4.'); out.t = 4; }
      return out;
    }
    const left = pl - D; let r = left;
    steps.push(own ? `<b>${esc(tee)}</b>, your play.` : tee === 'Driver' ? `<b>Driver</b>, at the side away from trouble.` : `<b>${esc(tee)}</b>, short of the hazard where the fairway ends.`);
    if (o.par > 3 && endOf(o) && own && D * reach() > endOf(o)) steps.push(`Careful: the fairway ends about ${endOf(o)} yards out, and a good ${esc(tee)} can get there.`);
    if (o.par === 5) { if (left - W >= -5) { r = left - W; steps.push(`<b>3-wood or 3-hybrid</b> if the lie is good. If not, an iron back in play still leaves a short third.`); } }
    else if (left > W) { r = left - W; steps.push(`You can't get home in two ${own ? 'after that' : 'on a normal shot'} (${left} left). <b>3-hybrid</b> down the safe side.`); out.long = true; }
    app(r, o.par === 5 || out.long ? 'Third shot,' : 'Second shot,');
    out.t = out.long || r > 150 ? o.par + 1 : o.par;
    if (tee === 'Driver' && !own && !endOf(o) && o.par === 4 && r < 80 && pl - clubs['4-hybrid'] <= 125) steps.push(`If the driving area is tight, <b>4-hybrid</b> leaves ${pl - clubs['4-hybrid']}.`);
    return out;
  }
  const f = x => x.toFixed(0);
  function draw() {
    try { localStorage.setItem('golf-course', JSON.stringify(s)); } catch (e) {}
    $('crw2').value = s.w; $('crr').value = s.r; $('crt').value = s.t;
    const all = Array.from({ length: 18 }, (_, i) => { const o = at(i + 1); return { o, p: plan(o, active(o)) }; }), sum = g => all.reduce((a, x) => a + g(x), 0), [cr, sl] = ROUTES[s.r].cr[s.t];
    const far = all.filter(x => x.o.par === 4 && x.p.long).length, bog = all.filter(x => x.p.t > x.o.par).length;
    $('crs').innerHTML = `<b>${sum(x => x.o.yds).toLocaleString('en-US')} yards, par ${sum(x => x.o.par)}</b><br>To play to ${goal}: about <b>${f(cr + goal * sl / 113)}</b>.${now ? ` To play to your ${now}: about ${f(cr + now * sl / 113)}.` : ''}<br>Par is the plan on ${18 - bog} holes, bogey on ${bog}. ${far ? `${far} of the par 4s ${far > 1 ? 'are' : 'is'} out of reach in two.` : 'Every par 4 is in reach in two.'}`;
    $('crh').innerHTML = all.map((x, i) => `<button data-h="${i + 1}" aria-pressed="${s.h === i + 1}" aria-label="Hole ${i + 1}, plan ${x.p.t > x.o.par ? 'bogey' : 'par'}">${i + 1}<small>${x.p.t > x.o.par ? 'Bogey' : 'Par'}</small></button>`).join('');
    const { o, p } = all[s.h - 1], act = active(o), app = plan(o);
    $('crn').textContent = `${s.h}. ${o.n.name} ${o.i + 1}`;
    $('crd').textContent = `Par ${o.par}, ${o.yds} yards, stroke index ${ROUTES[s.r].si[s.h - 1]}. ${o.up ? `${o.up > 0 ? 'Up' : 'Down'} ${Math.abs(o.up)} feet, so it plays about ${p.pl}.` : 'Level.'}`;
    $('crp').innerHTML = p.steps.map(x => `<li>${x}</li>`).join('');
    $('crg').textContent = p.t > o.par ? `Target ${p.t}. Bogey is a good score here; the job is no double.` : `Target ${p.t}. A real par chance.`;
    $('crw').textContent = o.note ? o.note + (o.k === 'L' ? '' : ' Check this one yourself.') : ''; $('crw').hidden = !o.note;
    $('cro').innerHTML = act ? `<b>Your play${act.w === 'Any time' ? '' : ' for ' + act.w.toLowerCase()}</b>${act.n ? ': ' + esc(act.n) : ''}. The app would start with ${app.steps[0].replace(/^Play it as \d+ yards: /, '').replace(/^Plays \d+, past your 3-wood\. /, '')}` : '';
    $('crl').innerHTML = mine(o).map((x, i) => `<div class="l"><span><b>${esc(x.w)}: ${esc(x.c)}</b>${x === act ? ' (in use)' : ''}${x.n ? `<br><small>${esc(x.n)}</small>` : ''}</span><button data-i="${i}">Delete</button></div>`).join('');
    $('crk').textContent = `For ${o.n.name} ${o.i + 1} from ${s.t}.`;
    const en = $('cre'); if (document.activeElement !== en) en.value = endOf(o) || ''; $('crel').hidden = o.par === 3; $('crex').textContent = endOf(o) && !ends[o.id] ? 'This number is an estimate. Replace it with the real one.' : '';
    const cs = Object.keys(START).filter(c => clubs[c]); if ($('crpc').length !== cs.length) $('crpc').innerHTML = cs.map(c => `<option>${c}</option>`).join('');
    const m = $('crm'); m.dataset.id = o.id; if (document.activeElement !== m) m.value = notes[o.id] || '';
    if (!$('crc').contains(document.activeElement)) $('crc').innerHTML = Object.keys(START).map((c, i) => `<label>${c}<input id="cl-${i}" data-c="${c}" inputmode="numeric" placeholder="Not carried" value="${clubs[c] || ''}"></label>`).join('');
  }
  const save = (id, d) => store.doc('settings/' + id).set(d).catch(() => toast('That did not save'));
  $('crw2').innerHTML = '<option value="">Normal</option>' + WHEN.slice(1).map(w => `<option>${w}</option>`).join('');
  $('crpw').innerHTML = WHEN.map(w => `<option>${w}</option>`).join('');
  $('crw2').onchange = e => { s.w = e.target.value; s.on = today(); draw(); };
  const setPlays = (id, list) => { plays = { ...plays, [id]: list }; save('course-plays', { plays }); draw(); };
  $('crpadd').onclick = () => { const o = at(s.h), id = o.id + '|' + s.t, w = $('crpw').value, x = { w, c: $('crpc').value, n: $('crpn').value.trim().slice(0, 120) }; setPlays(id, [...mine(o).filter(y => y.w !== w), x]); $('crpn').value = ''; toast(w === 'Any time' || w === s.w ? 'Your play is now the plan' : 'Saved. Choose ' + w + ' under Today to use it'); };
  $('crl').onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; const o = at(s.h), id = o.id + '|' + s.t, old = mine(o); setPlays(id, old.filter((_, j) => j !== +i)); toast('Deleted', () => setPlays(id, old)); };
  $('cre').onchange = e => { const o = at(s.h), t = e.target.value.trim(), v = t === '' ? 0 : +t; if (v && !(v >= 80 && v <= 400)) { e.target.value = endOf(o) || ''; return toast('Enter yards between 80 and 400'); } ends = { ...ends, [o.id]: [s.t, v] }; save('course-ends', { ends }); draw(); };
  $('crr').onchange = e => { s.r = e.target.value; draw(); };
  $('crt').onchange = e => { s.t = e.target.value; draw(); };
  $('crh').onclick = e => { const b = e.target.closest('button'); if (b) { flush(); s.h = +b.dataset.h; draw(); } };
  $('crprev').onclick = () => { flush(); s.h = s.h > 1 ? s.h - 1 : 18; draw(); };
  $('crnext').onclick = () => { flush(); s.h = s.h < 18 ? s.h + 1 : 1; draw(); };
  const flush = () => { const m = $('crm'), v = m.value.trim().slice(0, 300), id = m.dataset.id; if (id && v !== (notes[id] || '')) { notes = { ...notes, [id]: v }; save('course-notes', { notes }); } m.blur(); };
  $('crm').onchange = flush;
  $('crc').onchange = e => { const c = e.target.dataset.c, v = e.target.value.trim() === '' && !/Driver|3-|4-/.test(c) ? null : +e.target.value; if (v !== null && !(v >= 20 && v <= 350)) { e.target.value = clubs[c] || ''; return toast('Enter yards between 20 and 350'); } clubs = { ...clubs, [c]: v }; save('clubs', { yards: clubs }); draw(); };
  store.collection('settings').onSnapshot(q => { const g = id => q.docs.find(d => d.id === id)?.data(); clubs = { ...START, ...g('clubs')?.yards }; notes = g('course-notes')?.notes || {}; plays = g('course-plays')?.plays || {}; ends = g('course-ends')?.ends || {}; goal = g('main')?.goals?.at(-1)?.[1] || 9.9; draw(); });
  store.collection('index').onSnapshot(q => { now = q.docs.map(d => d.data()).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.at || 0) - (a.at || 0))[0]?.v || null; draw(); });
})();
