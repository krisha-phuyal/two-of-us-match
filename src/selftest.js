// Verifies calculations against known values. Run: npm test
const a = require('./astro'), { valid, assess } = require('./readiness'); let bad = 0; const ok = (n, c) => { console.log(c ? 'PASS' : 'FAIL', n); if (!c) bad++; };
const c = a.chart({ date: '1990-01-01', time: '12:00', tz: 'Europe/London', lat: 51.5074, lon: -0.1278 });
ok('Sun in Capricorn ~10.8 deg (Western)', c.sun.sign === 'Capricorn' && Math.abs(c.sun.degree - 10.8) < .2);
ok('Sun in Sagittarius (Vedic, Lahiri)', c.sun.v.sign === 'Sagittarius');
ok('Ayanamsa ~23.71 in 1990', Math.abs(c.vedic.ayanamsa - 23.713) < .02);
ok('Moon nakshatra Shatabhisha', c.vedic.moonNakshatra.nakshatra === 'Shatabhisha');
const j = a.chart({ date: '2000-01-01', time: '12:00', tz: 'UTC', lat: 0, lon: 0 });
ok('J2000: Jupiter ~25 Aries, Saturn ~10 Taurus', j.jupiter.sign === 'Aries' && Math.abs(j.jupiter.degree - 25.3) < 1 && j.saturn.sign === 'Taurus' && Math.abs(j.saturn.degree - 10.4) < 1);
const c2 = a.chart({ date: '1992-07-09', time: '06:20', tz: 'Asia/Kathmandu', lat: 27.7172, lon: 85.324 }), m1 = a.match(c, c2), m2 = a.match(c2, c);
ok('Guna Milan: 8 koots, total 0-36, same result in either order', m1.sc.length === 8 && m1.total >= 0 && m1.total <= 36 && m1.total === m2.total);
ok('Guna Milan: same person twice gives Nadi dosha (0) and full Bhakoot/Gana', a.match(c, c).sc[7] === 0 && a.match(c, c).sc[5] === 6 && a.match(c, c).sc[6] === 7);
const mm = a.marriageMonths(c, c2, new Date('2026-12-15')); ok('Marriage months: 84 entries, favourability 0-2', mm.length === 84 && mm.every(x => x.f >= 0 && x.f <= 2) && mm[0].y === 2026 && mm[0].m === 11);
ok('Answers validate (length and range)', valid([0, 0, 0, 0, 0, 0, 0]) && !valid([0, 0, 0, 0, 4, 0, 0]) && !valid([0, 0]) && !valid('x'));
const best = assess([0, 0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1, 0]), worst = assess([3, 2, 2, 2, 3, 0, 2], [0, 0, 0, 0, 0, 2, 0]);
ok('Readiness: aligned couple scores higher than a mismatched one, "probably not" blocks a window', best.all > worst.all && best.dl === 9 && worst.hard && worst.risk.includes('want') && best.risk.length === 0);
process.exit(bad ? 1 : 0);
