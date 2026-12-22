// All astronomical/astrological FACTS for Two of Us are computed here (no AI).
// Western = tropical zodiac. Vedic = sidereal zodiac using Lahiri ayanamsa (approximation, accurate to ~0.01 deg).
const A = require('astronomy-engine');
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const BODIES = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
const NAK = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const DL = ['Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury'];
const DY = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
const NAKW = 360 / 27, YR = 365.2425 * 864e5;
const norm = d => ((d % 360) + 360) % 360;
const sign = lon => ({ sign: SIGNS[Math.floor(norm(lon) / 30)], degree: +(norm(lon) % 30).toFixed(2), longitude: +norm(lon).toFixed(2) });
const ayanamsa = date => 23.8531 + 0.01397 * ((date - Date.UTC(2000, 0, 1, 12)) / YR);
const lonOf = (b, t) => b === 'Sun' ? A.SunPosition(t).elon : b === 'Moon' ? A.EclipticGeoMoon(t).lon : A.Ecliptic(A.GeoVector(b, t, true)).elon;
const retro = (b, t) => (b === 'Sun' || b === 'Moon') ? false : ((lonOf(b, t.AddDays(.5)) - lonOf(b, t.AddDays(-.5)) + 540) % 360) - 180 < 0;
const meanNode = t => norm(125.04452 - 1934.136261 * (t.ut / 36525));

function localToUtc(date, time, tz) {
  const [y, m, d] = date.split('-').map(Number), [hh, mm] = time.split(':').map(Number);
  let guess = Date.UTC(y, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(guess)).map(x => [x.type, +x.value]));
    guess += Date.UTC(y, m - 1, d, hh, mm) - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  }
  return new Date(guess);
}
const nakOf = sid => { const i = Math.floor(norm(sid) / NAKW); return { nakshatra: NAK[i], pada: Math.floor((norm(sid) % NAKW) / (NAKW / 4)) + 1, lord: DL[i % 9], index: i }; };

function describe(lon, ay, hw, hs, retrograde) {
  const sid = norm(lon - ay), n = nakOf(sid);
  return { ...sign(lon), retrograde, house: (Math.floor(norm(lon) / 30) - hw + 12) % 12 + 1,
    v: { ...sign(sid), nakshatra: n.nakshatra, pada: n.pada, nakshatraLord: n.lord, house: (Math.floor(sid / 30) - hs + 12) % 12 + 1 } };
}

const ASP = [['conjunction', 0, 8], ['sextile', 60, 4], ['square', 90, 6], ['trine', 120, 6], ['opposition', 180, 8]];
function aspects(L1, L2, same) {
  const out = [];
  for (const a in L1) for (const b in L2) {
    if (same && a >= b) continue;
    let d = Math.abs(L1[a] - L2[b]); d = d > 180 ? 360 - d : d;
    for (const [n, ang, orb] of ASP) { const o = Math.abs(d - ang); if (o <= orb) out.push({ a, b, aspect: n, orb: +o.toFixed(1) }); }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

function dasha(moonSid, birth, now = new Date()) {
  const n = nakOf(moonSid), frac = (norm(moonSid) % NAKW) / NAKW, seq = [];
  let start = birth.getTime() - frac * DY[n.lord] * YR;
  for (let k = 0; k < 9; k++) {
    const lord = DL[(n.index + k) % 9], end = start + DY[lord] * YR;
    seq.push({ lord, start: new Date(start).toISOString().slice(0, 10), end: new Date(end).toISOString().slice(0, 10), _s: start, _e: end }); start = end;
  }
  const md = seq.find(p => now >= p._s && now < p._e) || seq[seq.length - 1];
  let s = md._s, ad = null; const mi = DL.indexOf(md.lord);
  for (let k = 0; k < 9; k++) { const sub = DL[(mi + k) % 9], e = s + DY[md.lord] * DY[sub] / 120 * YR; if (now >= s && now < e) { ad = { lord: sub, end: new Date(e).toISOString().slice(0, 10) }; break; } s = e; }
  return { system: 'Vimshottari', birthMoonNakshatra: n.nakshatra, current: { mahadasha: md.lord, mahadashaEnds: md.end, antardasha: ad?.lord, antardashaEnds: ad?.end }, sequence: seq.map(({ lord, start, end }) => ({ lord, start, end })) };
}

function chart({ date, time, tz, lat, lon }) {
  const utc = localToUtc(date, time, tz), t = A.MakeTime(utc), ay = ayanamsa(utc);
  const eps = A.e_tilt(t).mobl * Math.PI / 180, ramc = norm(A.SiderealTime(t) * 15 + lon) * Math.PI / 180, phi = lat * Math.PI / 180;
  const asc = norm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) * 180 / Math.PI);
  const hw = Math.floor(asc / 30), hs = Math.floor(norm(asc - ay) / 30), out = { v: 2, utc: utc.toISOString() }, L = {};
  for (const b of BODIES) { const l = lonOf(b, t); out[b.toLowerCase()] = describe(l, ay, hw, hs, retro(b, t)); L[b.toLowerCase()] = l; }
  const rahu = meanNode(t); out.rahu = describe(rahu, ay, hw, hs, true); out.ketu = describe(rahu + 180, ay, hw, hs, true);
  out.ascendant = sign(asc); out.houseSystem = 'Whole Sign'; out.houses = Array.from({ length: 12 }, (_, i) => ({ house: i + 1, sign: SIGNS[(hw + i) % 12] }));
  out.aspects = aspects(L, L, true).slice(0, 15).map(x => `${x.a} ${x.aspect} ${x.b} (orb ${x.orb}°)`);
  const moonSid = norm(L.moon - ay), lagna = sign(asc - ay);
  out.vedic = { system: 'Sidereal (Lahiri ayanamsa)', ayanamsa: +ay.toFixed(3), lagna, moonSign: sign(moonSid).sign, moonNakshatra: nakOf(moonSid), dasha: dasha(moonSid, utc) };
  return out;
}

// ---- Kundli (Vedic) facts: pure rule-based calculations, no AI ----
const LORD = { Aries:'Mars',Taurus:'Venus',Gemini:'Mercury',Cancer:'Moon',Leo:'Sun',Virgo:'Mercury',Libra:'Venus',Scorpio:'Mars',Sagittarius:'Jupiter',Capricorn:'Saturn',Aquarius:'Saturn',Pisces:'Jupiter' };
const EXALT = { Sun:'Aries',Moon:'Taurus',Mars:'Capricorn',Mercury:'Virgo',Jupiter:'Cancer',Venus:'Pisces',Saturn:'Libra' };
const DEBIL = { Sun:'Libra',Moon:'Scorpio',Mars:'Cancer',Mercury:'Pisces',Jupiter:'Capricorn',Venus:'Virgo',Saturn:'Aries' };
function kundli(c, now = new Date()) {
  const lagIdx = SIGNS.indexOf(c.vedic.lagna.sign), nav = l => SIGNS[Math.floor(norm(l) / (360 / 108)) % 12];
  const planets = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'].map(n => {
    const p = c[n.toLowerCase()], v = p.v;
    return { planet: n, sign: v.sign, degree: v.degree, house: v.house, nakshatra: v.nakshatra, pada: v.pada, retrograde: p.retrograde, sidLon: v.longitude,
      dignity: EXALT[n] === v.sign ? 'exalted' : DEBIL[n] === v.sign ? 'debilitated' : LORD[v.sign] === n ? 'own sign' : '', navamsaSign: nav(v.longitude) };
  });
  const by = n => planets.find(x => x.planet === n);
  const houses = Array.from({ length: 12 }, (_, i) => { const sg = SIGNS[(lagIdx + i) % 12], lord = LORD[sg];
    return { house: i + 1, sign: sg, lord, lordInHouse: by(lord).house, planets: planets.filter(x => x.house === i + 1).map(x => x.planet) }; });
  const fromMoon = n => ((by(n).house - by('Moon').house + 12) % 12) + 1, yogas = [];
  if ([1, 4, 7, 10].includes(fromMoon('Jupiter'))) yogas.push('Gajakesari Yoga: Jupiter is in a kendra (1/4/7/10) from the Moon');
  if (by('Sun').sign === by('Mercury').sign) yogas.push('Budhaditya Yoga: Sun and Mercury share a sign');
  if (by('Moon').sign === by('Mars').sign) yogas.push('Chandra-Mangal Yoga: Moon and Mars share a sign');
  for (const [n, y] of Object.entries({ Mars: 'Ruchaka', Mercury: 'Bhadra', Jupiter: 'Hamsa', Venus: 'Malavya', Saturn: 'Shasha' })) { const p = by(n);
    if (p.dignity && p.dignity !== 'debilitated' && [1, 4, 7, 10].includes(p.house)) yogas.push(`${y} Yoga (Pancha Mahapurusha): ${n} is ${p.dignity} in house ${p.house}`); }
  const mf = [1, 2, 4, 7, 8, 12], mh = by('Mars').house, mm = ((mh - by('Moon').house + 12) % 12) + 1;
  const r = by('Rahu').sidLon, arc = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'].map(n => norm(by(n).sidLon - r) < 180);
  const satIdx = Math.floor(norm(lonOf('Saturn', A.MakeTime(now)) - ayanamsa(now)) / 30), diff = (satIdx - SIGNS.indexOf(c.vedic.moonSign) + 12) % 12;
  const phase = { 11: 'first phase (Saturn 12th from Moon)', 0: 'peak phase (Saturn over Moon)', 1: 'last phase (Saturn 2nd from Moon)' }[diff];
  return { system: 'Vedic, sidereal (Lahiri), whole-sign houses', lagna: c.vedic.lagna, moonSign: c.vedic.moonSign, moonNakshatra: c.vedic.moonNakshatra, navamsaLagna: nav(c.vedic.lagna.longitude), houses, planets: planets.map(({ sidLon, ...x }) => x), yogas,
    doshas: { manglik: { fromLagna: mf.includes(mh), fromMoon: mf.includes(mm), marsHouse: mh, note: 'Rule check on houses 1,2,4,7,8,12. Traditions differ on cancellations.' },
      kalsarpa: arc.every(Boolean) || arc.every(x => !x), sadeSati: { active: !!phase, phase: phase || 'not active', saturnNowIn: SIGNS[satIdx], asOf: now.toISOString().slice(0, 10) } },
    dasha: c.vedic.dasha.current };
}

// ---- Ashtakoot Guna Milan (36 points) and marriage-timing helpers: rule-based, no AI ----
const YONI = 'Ho,El,Sh,Se,Se,Do,Ca,Sh,Ca,Ra,Ra,Co,Bu,Ti,Bu,Ti,De,De,Do,Mo,Mg,Mo,Li,Ho,Li,Co,El'.split(','), YFOE = ['CoTi','ElLi','HoBu','DoDe','SeMg','MoSh','RaCa'];
const GANA = 'DMRMDMDDRRMMDRDRDRRMMDRRMMD', VASHYA = 'CCMJVMMKMCMJ', LORDS = 'Ma,Ve,Me,Mo,Su,Me,Ve,Ma,Ju,Sa,Sa,Ju'.split(',');
const FRI = { Su:'Mo Ma Ju', Mo:'Su Me', Ma:'Su Mo Ju', Me:'Su Ve', Ju:'Su Mo Ma', Ve:'Me Sa', Sa:'Me Ve' }, FOE = { Su:'Ve Sa', Mo:'', Ma:'Me', Me:'Mo', Ju:'Me Ve', Ve:'Su Mo', Sa:'Su Mo Ma' };
const NADI_IDX = [0, 1, 2, 2, 1, 0], rel = (a, b) => FRI[a].includes(b) ? 'f' : FOE[a].includes(b) ? 'e' : 'n';
// Scores are symmetric (both directions averaged or checked), so they do not depend on who is listed first.
function guna(ra, na, rb, nb) {
  const va = [3, 2, 1, 4][ra % 4], vb = [3, 2, 1, 4][rb % 4], varna = va === vb ? 1 : .5;
  const ga = VASHYA[ra], gb = VASHYA[rb], vashya = ga === gb ? 2 : ('VK'.includes(ga) || 'VK'.includes(gb)) ? .5 : 1;
  const bad = x => [3, 5, 7].includes(x % 9), tara = (bad((nb - na + 27) % 27 + 1) ? 0 : 1.5) + (bad((na - nb + 27) % 27 + 1) ? 0 : 1.5);
  const ya = YONI[na], yb = YONI[nb], yoni = ya === yb ? 4 : YFOE.some(e => e === ya + yb || e === yb + ya) ? 0 : 2;
  const la = LORDS[ra], lb = LORDS[rb], maitri = la === lb ? 5 : { ff: 5, fn: 4, nn: 3, ef: 1, en: .5, ee: 0 }[[rel(la, lb), rel(lb, la)].sort().join('')];
  const x = GANA[na], y = GANA[nb], gk = [x, y].sort().join(''), gana = x === y ? 6 : gk === 'DM' ? 5 : gk === 'DR' ? 1 : 0;
  const bhakoot = [2, 12, 5, 9, 6, 8].includes((rb - ra + 12) % 12 + 1) ? 0 : 7, nadi = NADI_IDX[na % 6] === NADI_IDX[nb % 6] ? 0 : 8;
  return [varna, vashya, tara, yoni, maitri, gana, bhakoot, nadi];
}
function match(a, b) {
  const people = [a, b].map(c => { const m = kundli(c).doshas.manglik, ml = norm(c.moon.v.longitude) % NAKW;
    return { rashi: SIGNS.indexOf(c.vedic.moonSign), nak: c.vedic.moonNakshatra.index, lagna: SIGNS.indexOf(c.vedic.lagna.sign), near: Math.min(ml, NAKW - ml) < .5, manglik: m.fromLagna || m.fromMoon, marsHouse: m.marsHouse }; });
  const sc = guna(people[0].rashi, people[0].nak, people[1].rashi, people[1].nak);
  return { people, sc, total: Math.round(sc.reduce((s, x) => s + x, 0) * 2) / 2, note: 'Vashya and Yoni use simplified scoring. Positions are computed from the ephemeris (sidereal, Lahiri).' };
}
// For each of the next n months: how many partners (0-2) have Jupiter in a favourable house (2,5,7,9,11) from their natal Moon sign (guru bala).
function marriageMonths(a, b, from = new Date(), n = 84) {
  const mr = [a, b].map(c => SIGNS.indexOf(c.vedic.moonSign)), out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 15, 12)), j = Math.floor(norm(lonOf('Jupiter', A.MakeTime(d)) - ayanamsa(d)) / 30);
    out.push({ y: d.getUTCFullYear(), m: d.getUTCMonth(), f: mr.reduce((s, r) => s + ([2, 5, 7, 9, 11].includes((j - r + 12) % 12 + 1) ? 1 : 0), 0) });
  }
  return out;
}
module.exports = { chart, kundli, match, marriageMonths, SIGNS };

