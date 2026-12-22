// Readiness scoring from the two questionnaires. Runs on the server so each partner's raw answers are never sent to the other.
// Answer order: 0 wants marriage, 1 children, 2 money, 3 family involvement, 4 conflict style, 5 attachment, 6 family approval.
const SIZES = [4, 3, 3, 3, 4, 3, 3];
const WANT = [1, .7, .4, .1], APPR = [1, .65, .3], CONF = [1, .9, .5, .3];
const gap = (a, b) => { const d = Math.abs(a - b); return d === 0 ? 100 : d === 1 ? 60 : 25; };
const valid = a => Array.isArray(a) && a.length === 7 && a.every((x, i) => Number.isInteger(x) && x >= 0 && x < SIZES[i]);
function delayMonths(A, B) { let m = 9; m += [0, 6, 18, 36][Math.max(A[0], B[0])]; m += [0, 4, 12][Math.max(A[6], B[6])]; if (Math.min(CONF[A[4]], CONF[B[4]]) < .6) m += 4; return m; }
function assess(A, B) {
  const want = .6 * Math.min(WANT[A[0]], WANT[B[0]]) + .4 * (WANT[A[0]] + WANT[B[0]]) / 2, appr = (APPR[A[6]] + APPR[B[6]]) / 2;
  const marry = Math.round(100 * want * (.55 + .45 * appr));
  const conf = 100 * (.5 * Math.min(CONF[A[4]], CONF[B[4]]) + .5 * (CONF[A[4]] + CONF[B[4]]) / 2), att = (A[5] === 1 || B[5] === 1) ? 90 : (A[5] === B[5] ? 78 : 40);
  const vals = (gap(A[1], B[1]) * 1.4 + gap(A[2], B[2]) + gap(A[3], B[3])) / 3.4, stab = Math.round(.35 * conf + .2 * att + .45 * vals);
  const dl = delayMonths(A, B), time = Math.round(Math.max(0, 100 - dl * 2.5));
  const good = [], risk = [], talk = [], why = [];
  if (WANT[A[0]] >= .7 && WANT[B[0]] >= .7) good.push('want'); else { risk.push('want'); talk.push('want'); }
  if (A[1] === B[1]) good.push('kids'); else if (Math.abs(A[1] - B[1]) === 2) { risk.push('kids'); talk.push('kids_opp'); } else talk.push('kids_part');
  if (Math.abs(A[2] - B[2]) === 2) { risk.push('money'); talk.push('money'); } else if (A[2] === B[2]) good.push('money');
  if (conf >= 75) good.push('conf'); else { risk.push('conf'); talk.push('conf'); }
  if (att < 50) { risk.push('att'); talk.push('att'); }
  if (A[6] === 2 || B[6] === 2) { risk.push('fam'); talk.push('fam'); } else if (A[6] === 0 && B[6] === 0) good.push('fam');
  if (Math.max(A[0], B[0]) > 0) why.push('w1'); if (Math.max(A[6], B[6]) > 0) why.push('w2'); if (Math.min(CONF[A[4]], CONF[B[4]]) < .6) why.push('w3'); if (!why.length) why.push('w4');
  return { marry, time, stab, all: Math.round(.4 * marry + .25 * time + .35 * stab), dl, hard: Math.max(A[0], B[0]) === 3, good, risk, talk, why };
}
module.exports = { valid, assess };
