// Course plan. Turns card yardage, tee-to-green elevation and club distances into a plan for each hole.
(() => {
  const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const TEES = ['III', 'II', 'Oak Leaf'];
  const NINES = {
    V: { name: 'Valley', par: [4,4,3,4,4,4,3,5,4], up: [-86,0,2,-19,25,7,-29,31,15], upT: { III: [-78,8,2,-15,25,7,-20,29,19] }, real: { III: [430,380,159,357,301,372,158,483,367] }, end: { 5: ['III', 208, 'the creek bed'] },
      III: [437,362,165,360,298,370,152,482,385], II: [447,379,188,426,325,388,175,498,398], 'Oak Leaf': [470,415,201,467,346,400,189,511,413],
      note: { 1: t => { const k = { III: 0, II: 10, 'Oak Leaf': 33 }[t]; return `Aim right-center off the tee; no bunkers are in reach. Driver and 3-wood scored the same in simulated tries. A lone tree stands left-center at about ${275 + k} to ${300 + k} yards on the Arccos map, so the right side keeps your second shot clear. Then hit it as far as you safely can: laying up to 90 cost about 0.4 of a shot. Bunkers sit right at ${327 + k} to ${355 + k}, along the right side of the green, and behind it, so the front left is the open way in.`; },
        2: t => { const k = { III: 0, II: 17, 'Oak Leaf': 53 }[t]; return `Driver, to the middle of the fairway. It has the most room there, about ${200 + k} yards out, and driver beat 3-wood by a little and irons by a lot in simulated tries. The hole bends right around the trees, so don't cut the corner. You need about ${120 + k} yards of carry to reach the grass. Then go for the green: laying up to 80 cost about half a shot. The way in narrows between bunkers short left and right. The green falls toward you, so short of the hole is the uphill side.`; },
        3: () => '5-iron at the middle. In simulated tries it beat 4-hybrid by about a quarter of a shot. The long bunker on the left stops about 30 yards short of the green, so it only catches a bad miss. The one that matters is short right, against the front of the green. The front left is open. The green falls 2 feet, mostly toward the front left.',
        4: t => { const k = { III: 0, II: 66, 'Oak Leaf': 107 }[t]; return `Aim at the right half of the fairway; trees cut in from the left most of the way. From III, driver, 3-wood and 4-hybrid all scored within a few hundredths in simulated tries, so hit the one you trust. Past ${215 + k} yards the fairway swings left and gets narrow. Then go for the green: laying up to 90 cost about 0.3 of a shot. The green is long, almost 60 yards front to back. Two bunkers sit short right at ${308 + k} to ${331 + k}, and one is on the left at ${356 + k} to ${370 + k}. It falls nearly 4 feet from right to left, and steeply, so the left side is the uphill putt.`; },
        5: t => { const k = { III: 0, II: 27, 'Oak Leaf': 48 }[t]; return `Aim left-center. The rocky creek bed crosses the fairway at about ${224 + k} yards on the right and ${240 + k} on the left, then runs up the left side of the approach. From III, 3-wood beat driver by about a tenth of a shot in simulated tries, with fewer double bogeys. The fairway is widest at about ${170 + k} to ${200 + k}. Three bunkers sit on the right from ${257 + k} to ${295 + k}, partly under trees. The green falls nearly 4 feet from back right to front left, so short left of the hole is the uphill side. The creek bed is a penalty area.`; }, 6: t => { const k = { III: 0, II: 18, 'Oak Leaf': 30 }[t]; return `Driver, straight at the middle. Trees squeeze the fairway to about 15 to 20 yards at ${160 + k} to ${175 + k}, then it opens to 50 yards or more by ${200 + k}. That is why the longer club wins: from III, driver beat 3-wood by about 0.2 of a shot and 4-hybrid by 0.35 in simulated tries. A pond sits on the right from about ${200 + k} to ${255 + k}, so favor the left if you lean either way. Then go for the green: laying up to 90 cost about half a shot. A bunker sits left at about ${288 + k} to ${310 + k}, and two run up the right side from ${323 + k} to ${366 + k}. The green falls more than 4 feet from back right to front, steeply at the front, so stay short of the hole.`; },
        7: t => { const k = { III: 0, II: 23, 'Oak Leaf': 37 }[t]; return `${t === 'III' ? '5-iron at the left half of the green. It beat 7-iron by about a quarter of a shot in simulated tries. ' : 'Aim at the left half of the green. '}The pond is in front from about ${108 + k} yards and wraps the whole right side, tight to the edge. The front of the green is at about ${140 + k} and the back at ${176 + k}, so take enough club: long and left is grass. The green is fairly gentle, about 2 feet from back to front.`; },
        8: t => { const k = { III: 0, II: 16, 'Oak Leaf': 29 }[t]; return `Driver, a little right of the line to the green. On that line it is about ${130 + k} to ${145 + k} yards to clear the trees and dirt in front of the tee. Bunkers sit on the left at about ${170 + k} to ${187 + k} and ${240 + k} to ${272 + k}, and a single tree on the right at about ${245 + k}. Driver, 3-wood and 4-hybrid came within about a tenth of a shot of each other in simulated tries, so a bad driver day costs little here. On the second shot, trees pinch the right side from about ${295 + k} to ${330 + k}, so stay left-center. A long bunker sits left from about ${425 + k} to ${465 + k}, with one right of the green and one behind it on the left. The green falls about 2.5 feet from back to front.`; },
        9: t => { const k = { III: 0, II: 13, 'Oak Leaf': 28 }[t]; return `The hole bends left, but don't cut the corner. Driver at the wide part of the fairway, about ${180 + k} to ${200 + k} yards out, well right of the straight line to the green. Trees sit in the fairway at about ${140 + k} to ${165 + k}, so a low one can catch them. Driver beat 3-wood by about a tenth of a shot from III. Past ${230 + k}, trees and then bunkers take over the left side, with more bunkers on the right from ${270 + k}. Then go for the green: laying up to 90 cost about two thirds of a shot. A wide bunker guards the front, so take enough club to reach the middle. Two more sit back left.`; } } },
    O: { name: 'Oaks', par: [4,4,5,3,4,5,4,3,4], up: [-23,-42,-56,-27,45,44,7,9,0], upT: { III: [-11,-27,-57,-21,46,44,7,11,3] }, real: { III: [228,365,504,182,318,466,346,142,346] }, // Arccos, tee to green
      III: [243,352,485,163,331,435,352,145,362], II: [277,392,515,183,362,471,364,165,422], 'Oak Leaf': [315,402,532,192,421,485,401,186,431],
      end: { 1: ['III', 185, 'the trees where the fairway ends'], 3: ['III', 206, 'the left bunker, where the fairway pinches'], 7: ['III', 198, 'the bunker in the middle of the fairway'] },
      note: { 1: t => { const k = { III: 0, II: 34, 'Oak Leaf': 72 }[t]; return `Left of the fairway bunkers is the line. Measured on the Arccos map: bunkers from about ${150 + k} to ${165 + k} yards, then trees across the left side at about ${193 + k}. Right of the bunkers is dirt and small trees from about ${158 + k}. At the green, the front bunkers start at ${197 + k} and take ${214 + k} to carry. The limit below stays 8 yards short of the trees.`; }, 2: t => { const k = { III: 0, II: 40, 'Oak Leaf': 50 }[t]; return `Driver at left-center, the widest part. Then hit enough club for the middle of the green; just short is fine. In thousands of simulated tries, going for it beat laying up to 100 by about half a shot. Measured on the Arccos map: trees reach in from the right from about ${150 + k} to ${190 + k} yards, and trees close off the left side at about ${235 + k}. At the green, two bunkers left and one behind; right is open.`; },
        3: t => { const k = { III: 0, II: 30, 'Oak Leaf': 47 }[t]; return `Measured on the Arccos map: the fairway is about 50 yards wide until the long left bunker starts at ${212 + k}. From there to ${272 + k} it is squeezed between that bunker and trees on the right, with another bunker right at ${249 + k} to ${275 + k}. On the second shot, stay right of the bunkers on the left at ${330 + k} to ${347 + k} and ${378 + k} to ${436 + k}. Two more sit right at ${448 + k} to ${464 + k}, short of the green. The green runs away from you to the back left.`; },
        4: t => (t === 'III' ? 'Front of the green is about 160, center 182, back 200. Your 3-hybrid or 4-hybrid is right; let the tee marker and the pin decide. ' : '') + 'The bunker is on the right, from about 13 yards short of center to level with it. The green falls toward the tee, so short of the hole is the uphill side.',
        5: t => { const k = { III: 0, II: 31, 'Oak Leaf': 90 }[t]; return `Favor the right half off the tee. Trees line the left until about ${180 + k} yards on the Arccos map, then a lone tree stands mid-fairway at about ${215 + k} to ${240 + k}. From behind it your approach is blocked; from the right side it is open. Another tree is on the left at about ${250 + k}. The green falls toward the tee and the bunker is front left, so short right of the hole is the best miss.`; },
        6: t => { const k = { III: 0, II: 16, 'Oak Leaf': 14 }[t]; return `Measured on the Arccos map: trees pinch in from the left at about ${165 + k} to ${180 + k} yards, and the long bunker on the right runs from about ${180 + k} to ${240 + k}. Aim just left of that bunker. In simulated tries, driver, 3-wood and 3-hybrid scored the same, so hit the one you trust; irons scored worse. Second shot: favor the right, because trees reach in from the left at about ${340 + k}. Three bunkers sit left, 35 to 60 yards short of the green. The green is steep and falls toward the tee, so stay short of the hole.`; },
        7: t => { const k = { III: 0, II: 12, 'Oak Leaf': 49 }[t]; return `A bunker sits in the middle of the fairway at ${201 + k} to ${232 + k} yards on the Arccos map. Stop short of it. In simulated tries, driver, 3-wood and both hybrids scored about the same, so there is nothing to gain from driver. A creek bed crosses 25 to 55 yards short of the center of the green, and a bunker guards the front right-center. Take enough club to carry it all: going for the green beat laying up by about half a shot.`; },
        8: () => 'Bunkers left, starting short of the green, and right, beside the back half. The front middle is open. The green falls 3.5 feet toward the tee, so short of the hole is the uphill side.',
        9: t => { const k = { III: 0, II: 60, 'Oak Leaf': 69 }[t]; return `Driver, a touch right of the line to the green, landing about ${200 + k} yards out. In simulated tries it scored slightly better than 3-wood or a hybrid. A pond runs along the right side of the green, with bunkers left and behind. Aim the approach at the front middle: about 10 yards short of center scored best, and going for it beat laying up. The green falls from left to right, toward the pond, so a putt or chip from the left runs away from you.`; } } },
    L: { name: 'Lakes', par: [4,4,3,5,4,5,4,3,4], up: [-66,-58,-34,-64,23,45,59,-22,63], upT: { III: [-59,-50,-32,-53,27,46] }, real: { III: [414,373,183,482,383,470] },
      III: [414,382,181,517,383,471,342,164,361], II: [434,407,216,555,408,487,366,214,386], 'Oak Leaf': [462,415,228,581,415,493,382,235,386],
      note: {
        1: t => { const k = { III: 0, II: 20, 'Oak Leaf': 48 }[t]; return `Driver, aimed at the middle of the fairway, which sits well right of the straight line to the green. From III it beat 3-wood by about a tenth of a shot and 4-hybrid by more in simulated tries. Bunkers line the right side at about ${191 + k}, ${222 + k} to ${245 + k}, and ${267 + k} yards. The hole then bends left. If the green is out of reach, get as close as you safely can: laying up to 90 cost about a third of a shot. Bunkers sit front left, left, right and behind the green, so the front right is the open way in. The green falls a little over 2 feet from back left to front right. Club tip: hazard down the right, big oak on the left.`; },
        2: t => { const k = { III: 0, II: 25, 'Oak Leaf': 33 }[t]; return `Driver, right-center. The fairway is 55 yards wide or more until about ${210 + k}, then a long bunker sits on the left from about ${214 + k} to ${250 + k} and trees close in on the right. From III, driver, 3-wood and 4-hybrid came within about 0.05 of a shot in simulated tries, so hit the one you trust. Then go for the green: laying up to 90 cost about half a shot. Water sits right of the approach from about ${315 + k} and continues past the green, so miss left. One bunker is tight on the right of the green and one is back left. The green falls a little over 2 feet from left to right, so putts from the right side are uphill. Club tip: the fairway climbs in the landing area, so decide on a 185 to 210 yard tee shot. Miss left.`; },
        3: t => { const k = { III: 0, II: 35, 'Oak Leaf': 47 }[t]; return `${t === 'III' ? '4-hybrid at the middle. It scored about a tenth of a shot better than 5-iron or 3-wood in simulated tries, and a third better than 7-iron. ' : 'Aim at the middle. '}The front is open, with about 25 yards of short grass before the green, so a little short is fine. Bunkers sit left and right at about ${180 + k} yards and behind at about ${199 + k}. The green falls a little over 2 feet from back to front, so short of the hole is the uphill side. Club tip: downhill, big green with hard slopes. Par is a good score.`; },
        4: t => { const k = { III: 0, II: 38, 'Oak Leaf': 64 }[t]; return `Driver at the fairway, which sits well left of the straight line to the green and is about 60 yards wide from ${170 + k} to ${230 + k}. From III, driver, 3-wood and 4-hybrid came within about a tenth of a shot in simulated tries. The hole then turns right and narrows to about 40 yards past ${245 + k}, with trees all along the left. On the second shot, hit it as far as you safely can: laying up to 90 scored about the same, so there is no penalty for playing safe. A big bunker sits short right from about ${423 + k} to ${453 + k}, one runs along the left of the green and a small one is on the right. The green is small, with a gentle fall of about 1.5 feet, mostly to the front left. Club tip: safe drive is left, hazard right. Lay up to the top of the hill.`; },
        5: t => { const k = { III: 0, II: 25, 'Oak Leaf': 32 }[t]; return `Driver, a little left of the line from the tee; the fairway sits to the left and is about 60 yards wide the whole way. From III it beat 3-wood by about a tenth of a shot in simulated tries. A bunker sits left at about ${220 + k} to ${245 + k} yards and a small one right at about ${221 + k}. Then go for the green: laying up to 90 cost about half a shot. A pot bunker guards the front left and a long one runs up the right side. The green is steep and falls about 3.5 feet from back to front, so stay short of the hole. Club tip: uphill into the usual wind, so take 2 or 3 more clubs. False front, pot bunker left, three tiers. The yardage here counts the hill but not the wind.`; },
        6: t => { const k = { III: 0, II: 16, 'Oak Leaf': 22 }[t]; return `Any of driver, 3-wood or 4-hybrid at the middle: from III they came within about 0.05 of a shot in simulated tries, so hit the one you trust. You need about ${115 + k} yards to carry the dirt. A bunker sits left at about ${185 + k} to ${210 + k}; the fairway is 55 yards wide or more until about ${370 + k}. On the second shot, favor the right: an X-shaped bunker sits left at about ${377 + k} to ${390 + k}, then ponds run along the left from about ${392 + k} right up to the green. Laying up to 90 scored the same as pushing on, so there is no reason to flirt with the water. Small bunkers sit front left and back right. The green falls about 2.5 feet from back to front, so short of the hole is the uphill side. Club tip: uphill into the wind, water left. One more club to the raised green.`; },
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
  // Every course but North Ranch is one list of 18. Yours are stored on the phone and added to these.
  let own = [];
  const all18 = () => ({ ...COURSES, ...Object.fromEntries(own.map(c => [c.id, c])) }), C = () => s.c === 'NR' ? null : all18()[s.c];
  const total = a => a.reduce((x, y) => x + y, 0), teesOf = () => C() ? Object.keys(C().yds) : TEES;
  // First visit to a course starts from the tee closest to North Ranch III in length.
  const tee0 = () => teesOf().includes(s.ts?.[s.c]) ? s.ts[s.c] : C() ? teesOf().sort((a, b) => Math.abs(total(C().yds[a]) - 6100) - Math.abs(total(C().yds[b]) - 6100))[0] : 'III';
  const go = c => { s.c = c === 'NR' || all18()[c] ? c : 'NR'; s.t = tee0(); s.h = 1; };
  const today = () => new Date().toDateString();
  let clubs = { ...START }, notes = {}, plays = {}, ends = {}, goal = 9.9, now = null, s = { c: 'NR', r: 'VO', t: 'III', h: 1, ts: {} };
  try { const d = JSON.parse(localStorage.getItem('golf-course')); if (ROUTES[d?.r] && d.h >= 1 && d.h <= 18) s = { c: 'NR', ts: {}, ...d }; if (s.on !== today() || !WHEN.includes(s.w)) s.w = ''; } catch (e) {}
  // Your own play for a hole and tee: the one for today's conditions, else the any-time one.
  const mine = o => plays[o.id + '|' + s.t] || [], active = o => (s.w && mine(o).find(x => x.w === s.w)) || mine(o).find(x => x.w === 'Any time');
  const at = h => {
    const c = C(); if (c) return { k: '', i: h - 1, id: s.c + ':' + h, label: `Hole ${h}`, par: c.par[h - 1], yds: c.yds[s.t][h - 1], up: 0, len: t => c.yds[t]?.[h - 1] };
    const k = s.r[h > 9 ? 1 : 0], i = (h - 1) % 9, n = NINES[k]; return { k, i, id: k + (i + 1), label: `${n.name} ${i + 1}`, len: t => n[t]?.[i], end: n.end?.[i + 1], par: n.par[i], yds: n[s.t][i], real: n.real?.[s.t]?.[i], up: n.upT?.[s.t]?.[i] ?? n.up[i], note: n.note[i + 1]?.(s.t) }; };
  // The club that goes closest to the distance; the driver is only used off the tee. In simulated tries this beat taking extra club.
  const pick = d => { const l = Object.entries(clubs).filter(([c, y]) => c !== 'Driver' && y); return d > Math.max(...l.map(([, y]) => y)) + 7 ? undefined : l.sort((a, b) => Math.abs(a[1] - d) - Math.abs(b[1] - d))[0][0]; };
  // Where the fairway runs out, moved to the tee being played. A saved number beats the built-in estimate; 0 means none.
  const endOf = o => { const e = ends[o.id] || o.end; return e && e[1] && o.len(e[0]) ? e[1] + o.yds - o.len(e[0]) : null; };
  // Good shots run about 5% past normal, and warm, firm or downwind ones about 5% more.
  const reach = () => 1.05 + (['Afternoon or warm', 'Tailwind', 'Firm ground'].includes(s.w) ? .05 : 0);
  const teeClub = o => { const e = endOf(o); return e ? Object.entries(clubs).filter(([, y]) => y && y * reach() <= e).sort((a, b) => b[1] - a[1])[0]?.[0] || '58°' : 'Driver'; };
  function plan(o, own) {
    const pl = Math.round((o.real || o.yds) + o.up / 3), tee = own && clubs[own.c] ? own.c : o.par === 3 ? 'Driver' : teeClub(o), D = clubs[tee], W = Math.max(clubs['3-wood'], clubs['3-hybrid']), steps = [], out = { pl, steps };
    const app = (d, pre) => { if (d < 30) return steps.push(`That should finish near the front of the green. From a tight lie, <b>bump or putt</b> it on.`); const c = pick(d); steps.push(c ? `${pre} about ${d} yards: <b>${c}</b> to the middle of the green.` : `${pre} about ${d} yards, the limit of your <b>3-wood</b>. The front edge is a good result.`); };
    if (o.par === 3) {
      if (own) { steps.push(`<b>${esc(own.c)}</b>, your play. The hole plays about ${pl}.`); out.t = pl <= 165 ? 3 : 4; return out; }
      const c = pick(pl);
      if (c) { steps.push(`Plays ${pl} yards: <b>${c}</b> to the middle, whatever the pin.`); out.t = pl <= 165 ? 3 : 4; }
      else { steps.push(`Plays ${pl}, past your 3-wood. <b>${D >= pl - 10 ? 'Driver' : '3-wood'}</b> at the open side of the front edge.`); steps.push('A chip and two putts is a fine 4.'); out.t = 4; }
      return out;
    }
    const left = pl - D; let r = left;
    steps.push(own ? `<b>${esc(tee)}</b>, your play.` : tee === 'Driver' ? `<b>Driver</b>, at the side away from trouble.` : `<b>${esc(tee)}</b>, short of ${o.end && !ends[o.id] ? o.end[2] : 'the trouble you marked'}.`);
    if (o.par > 3 && endOf(o) && own && D * reach() > endOf(o)) steps.push(`Careful: trouble starts about ${endOf(o)} yards out, and a good ${esc(tee)} can get there.`);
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
    const c = C(), names = teesOf();
    if (!names.includes(s.t)) s.t = tee0();
    const opts = Object.entries(all18()).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, x]) => `<option value="${esc(k)}">${esc(x.name)}</option>`).join('');
    if ($('crcs').dataset.k !== opts) { $('crcs').innerHTML = '<option value="NR">North Ranch</option>' + opts; $('crcs').dataset.k = opts; }
    const ts = names.map(t => `<option>${esc(t)}</option>`).join(''); if ($('crt').dataset.k !== ts) { $('crt').innerHTML = ts; $('crt').dataset.k = ts; }
    $('crcs').value = s.c; $('crrl').hidden = !!c; $('crw2').value = s.w; $('crr').value = s.r; $('crt').value = s.t;
    $('crfn').hidden = !!c; $('crfo').hidden = !c; $('cadel').hidden = !own.some(x => x.id === s.c); $('cadel').textContent = c ? `Delete ${c.name}` : '';
    const all = Array.from({ length: 18 }, (_, i) => { const o = at(i + 1); return { o, p: plan(o, active(o)) }; }), sum = g => all.reduce((a, x) => a + g(x), 0), [cr, sl] = (c || ROUTES[s.r]).cr[s.t] || [];
    const far = all.filter(x => x.o.par === 4 && x.p.long).length, bog = all.filter(x => x.p.t > x.o.par).length;
    $('crs').innerHTML = `<b>${sum(x => x.o.yds).toLocaleString('en-US')} yards, par ${sum(x => x.o.par)}</b>${cr && sl ? `<br>To play to ${goal}: about <b>${f(cr + goal * sl / 113)}</b>.` : ''}${cr && sl && now ? ` To play to your ${now}: about ${f(cr + now * sl / 113)}.` : ''}<br>Par is the plan on ${18 - bog} holes, bogey on ${bog}. ${far ? `${far} of the par 4s ${far > 1 ? 'are' : 'is'} out of reach in two.` : 'Every par 4 is in reach in two.'}`;
    $('crh').innerHTML = all.map((x, i) => `<button data-h="${i + 1}" aria-pressed="${s.h === i + 1}" aria-label="Hole ${i + 1}, plan ${x.p.t > x.o.par ? 'bogey' : 'par'}">${i + 1}<small>${x.p.t > x.o.par ? 'Bogey' : 'Par'}</small></button>`).join('');
    const { o, p } = all[s.h - 1], act = active(o), app = plan(o);
    $('crn').textContent = `${c ? o.label : s.h + '. ' + o.label}`;
    $('crd').textContent = `Par ${o.par}, ${o.yds} yards${o.real ? ` on the card, ${o.real} on Arccos` : ''}, stroke index ${(c || ROUTES[s.r]).si?.[s.h - 1] ?? 'not entered'}. ${c ? '' : o.up ? `${o.up > 0 ? 'Up' : 'Down'} ${Math.abs(o.up)} feet, so it plays about ${p.pl}.` : 'Level.'}`;
    $('crp').innerHTML = p.steps.map(x => `<li>${x}</li>`).join('');
    $('crg').textContent = p.t > o.par ? `Target ${p.t}. Bogey is a good score here; the job is no double.` : `Target ${p.t}. A real par chance.`;
    $('crw').textContent = o.note ? o.note + (o.k === 'L' ? '' : ' Check this one yourself.') : ''; $('crw').hidden = !o.note;
    $('cro').innerHTML = act ? `<b>Your play${act.w === 'Any time' ? '' : ' for ' + act.w.toLowerCase()}</b>${act.n ? ': ' + esc(act.n) : ''}. The app would start with ${app.steps[0].replace(/^Plays \d+ yards: /, '').replace(/^Plays \d+, past your 3-wood\. /, '')}` : '';
    $('crl').innerHTML = mine(o).map((x, i) => `<div class="l"><span><b>${esc(x.w)}: ${esc(x.c)}</b>${x === act ? ' (in use)' : ''}${x.n ? `<br><small>${esc(x.n)}</small>` : ''}</span><button data-i="${i}">Delete</button></div>`).join('');
    $('crk').textContent = `For ${o.label} from ${s.t}.`;
    $('crgr').textContent = greenFor(o.id) ? 'Study this green' : 'Add this green'; $('crgr').onclick = () => greenFor(o.id) ? openGreen(o.id) : (location.hash = 'green', setTimeout(() => $('gfile').scrollIntoView({ block: 'center' }), 60));
    $('crpl').hidden = !window.canPlay?.(o.id); $('crpl').onclick = () => playHole(o.id);
    const en = $('cre'); if (document.activeElement !== en) en.value = endOf(o) || ''; $('crel').hidden = o.par === 3; $('crex').textContent = endOf(o) && !ends[o.id] ? 'This number is an estimate. Replace it with the real one.' : '';
    const cs = Object.keys(START).filter(c => clubs[c]); if ($('crpc').length !== cs.length) $('crpc').innerHTML = cs.map(c => `<option>${c}</option>`).join('');
    const m = $('crm'); m.dataset.id = o.id; if (document.activeElement !== m) m.value = notes[o.id] || '';
    if (!$('crc').contains(document.activeElement)) $('crc').innerHTML = Object.keys(START).map((c, i) => `<label>${c}<input id="cl-${i}" data-c="${c}" inputmode="numeric" placeholder="Not carried" value="${clubs[c] || ''}"></label>`).join('');
  }
  // For the practice round: your clubs, and the first club in your plan from III.
  window.golfClubs = () => clubs;
  const onIII = (id, f) => { const n = NINES[id[0]], i = id.slice(1) - 1, was = s; if (!n) return null; s = { ...s, c: 'NR', t: 'III', r: id[0] + (id[0] === 'O' ? 'L' : id[0] === 'L' ? 'V' : 'O') }; try { return f(at(i + 1)); } finally { s = was; } };
  window.holePar = id => onIII(id, o => o.par) || 4;
  window.holePlan = id => onIII(id, o => active(o)?.c || (o.par === 3 ? null : teeClub(o)));
  const save = (id, d) => store.doc('settings/' + id).set(d).catch(() => toast('That did not save'));
  $('crw2').innerHTML = '<option value="">Normal</option>' + WHEN.slice(1).map(w => `<option>${w}</option>`).join('');
  $('crpw').innerHTML = WHEN.map(w => `<option>${w}</option>`).join('');
  $('crw2').onchange = e => { s.w = e.target.value; s.on = today(); draw(); };
  const setPlays = (id, list) => { plays = { ...plays, [id]: list }; save('course-plays', { plays }); draw(); };
  $('crpadd').onclick = () => { const o = at(s.h), id = o.id + '|' + s.t, w = $('crpw').value, x = { w, c: $('crpc').value, n: $('crpn').value.trim().slice(0, 120) }; setPlays(id, [...mine(o).filter(y => y.w !== w), x]); $('crpn').value = ''; toast(w === 'Any time' || w === s.w ? 'Your play is now the plan' : 'Saved. Choose ' + w + ' under Today to use it'); };
  $('crl').onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; const o = at(s.h), id = o.id + '|' + s.t, old = mine(o); setPlays(id, old.filter((_, j) => j !== +i)); toast('Deleted', () => setPlays(id, old)); };
  $('cre').onchange = e => { const o = at(s.h), t = e.target.value.trim(), v = t === '' ? 0 : +t; if (v && !(v >= 80 && v <= 400)) { e.target.value = endOf(o) || ''; return toast('Enter yards between 80 and 400'); } ends = { ...ends, [o.id]: [s.t, v] }; save('course-ends', { ends }); draw(); };
  $('crcs').onchange = e => { flush(); go(e.target.value); s.on = today(); draw(); };
  $('crr').onchange = e => { s.r = e.target.value; draw(); };
  $('crt').onchange = e => { s.t = e.target.value; s.ts = { ...s.ts, [s.c]: s.t }; draw(); };
  $('crh').onclick = e => { const b = e.target.closest('button'); if (b) { flush(); s.h = +b.dataset.h; draw(); } };
  $('crprev').onclick = () => { flush(); s.h = s.h > 1 ? s.h - 1 : 18; draw(); };
  $('crnext').onclick = () => { flush(); s.h = s.h < 18 ? s.h + 1 : 1; draw(); };
  const flush = () => { const m = $('crm'), v = m.value.trim().slice(0, 300), id = m.dataset.id; if (id && v !== (notes[id] || '')) { notes = { ...notes, [id]: v }; save('course-notes', { notes }); } m.blur(); };
  $('crm').onchange = flush;
  $('crc').onchange = e => { const c = e.target.dataset.c, v = e.target.value.trim() === '' && !/Driver|3-|4-/.test(c) ? null : +e.target.value; if (v !== null && !(v >= 20 && v <= 350)) { e.target.value = clubs[c] || ''; return toast('Enter yards between 20 and 350'); } clubs = { ...clubs, [c]: v }; save('clubs', { yards: clubs }); draw(); };
  if (s.on !== today() && s.c !== 'NR') { s.c = 'NR'; s.t = TEES.includes(s.ts.NR) ? s.ts.NR : 'III'; s.h = 1; }
  store.collection('settings').onSnapshot(q => { const g = id => q.docs.find(d => d.id === id)?.data(); clubs = { ...START, ...g('clubs')?.yards }; notes = g('course-notes')?.notes || {}; plays = g('course-plays')?.plays || {}; ends = g('course-ends')?.ends || {}; own = g('courses')?.list || []; if (s.c !== 'NR' && !C()) go('NR'); goal = g('main')?.goals?.at(-1)?.[1] || 9.9; draw(); });
  // Your own courses. The same name with another tee adds that tee.
  const nums = id => ($(id).value.match(/\d+/g) || []).map(Number), saveOwn = l => { own = l; save('courses', { list: own }); };
  $('capar').oninput = $('cayds').oninput = () => { $('cacnt').textContent = `${pars().length} pars, ${nums('cayds').length} yardages.`; };
  const pars = () => [...$('capar').value.replace(/\D/g, '')].map(Number);
  $('caadd').onclick = () => {
    const name = $('caname').value.trim(), tee = $('catee').value.trim(), par = pars(), yds = nums('cayds'), rate = +$('carate').value, slope = +$('caslope').value;
    if (!name || !tee) return toast('Add the course name and tee');
    if (name.toLowerCase() === 'north ranch' || Object.values(COURSES).some(c => c.name.toLowerCase() === name.toLowerCase())) return toast('That course is already in the list');
    if (par.length !== 18 || par.some(p => p < 3 || p > 6)) return toast(`Enter 18 pars. That was ${par.length}`);
    if (yds.length !== 18 || yds.some(y => y < 50 || y > 700)) return toast(yds.length === 18 ? 'Each hole should be 50 to 700 yards' : `Enter 18 yardages. That was ${yds.length}`);
    if ((rate || slope) && !(rate >= 55 && rate <= 82 && slope >= 55 && slope <= 155)) return toast('Check the rating and slope');
    const old = own.find(c => c.name.toLowerCase() === name.toLowerCase()), id = old?.id || 'my-' + Date.now();
    const c = { id, name: old?.name || name, par, yds: { ...old?.yds, [tee]: yds }, cr: { ...old?.cr } };
    if (rate) c.cr[tee] = [rate, slope]; else delete c.cr[tee];
    saveOwn([...own.filter(x => x.id !== id), c]); flush(); go(id); s.t = tee; s.ts = { ...s.ts, [id]: tee }; s.on = today();
    ['caname', 'catee', 'carate', 'caslope', 'capar', 'cayds'].forEach(i => $(i).value = ''); $('cacnt').textContent = ''; $('cabox').open = false; draw(); toast('Course added'); scrollTo(0, 0);
  };
  $('cadel').onclick = () => { const old = own, id = s.c; saveOwn(own.filter(c => c.id !== id)); go('NR'); draw(); toast('Deleted', () => { saveOwn(old); go(id); draw(); }); };
  // North Ranch is the default: another course stays picked for the day.
  const reset = () => { if (s.on === today()) return; s.w = ''; if (s.c !== 'NR') go('NR'); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && s.on !== today() && (s.w || s.c !== 'NR')) { flush(); reset(); draw(); } });
  store.collection('index').onSnapshot(q => { now = q.docs.map(d => d.data()).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.at || 0) - (a.at || 0))[0]?.v || null; draw(); });
})();
