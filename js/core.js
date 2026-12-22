/* core.js — cartas, avaliador de 7 cartas, equity e ranges.
   Roda na página, no Web Worker (worker.js) e no Node. Sem dependências. */
(function (root) {
'use strict';

/* ---------- cartas: inteiro 0..51 = valor * 4 + naipe ---------- */
const RK = '23456789TJQKA', SU = 'shdc';
const card = s => RK.indexOf(s[0].toUpperCase()) * 4 + SU.indexOf(s[1].toLowerCase());
const cards = s => (s.match(/[2-9TJQKA][shdc]/gi) || []).map(card);
const cname = c => RK[c >> 2] + SU[c & 3];

/* ---------- 169 classes de mão, na ordem da grade 13 x 13 ---------- */
const GR = 'AKQJT98765432', CL = [];
for (let r = 0; r < 13; r++) for (let c = 0; c < 13; c++)
  CL.push(r === c ? GR[r] + GR[r] : c > r ? GR[r] + GR[c] + 's' : GR[c] + GR[r] + 'o');
const NC = CL.map(n => n.length === 2 ? 6 : n[2] === 's' ? 4 : 12);
const CLI = Object.fromEntries(CL.map((n, i) => [n, i]));
const classOf = (a, b) => {
  const x = 12 - (a >> 2), y = 12 - (b >> 2), hi = Math.min(x, y), lo = Math.max(x, y);
  return hi === lo ? hi * 14 : (a & 3) === (b & 3) ? hi * 13 + lo : lo * 13 + hi;
};

/* ---------- 1.326 combos ---------- */
const NK = 1326, C1 = new Uint8Array(NK), C2 = new Uint8Array(NK), CK = new Uint8Array(NK), CI = new Int16Array(2704).fill(-1);
{ let k = 0; for (let a = 1; a < 52; a++) for (let b = 0; b < a; b++) { C1[k] = a; C2[k] = b; CK[k] = classOf(a, b); CI[a * 52 + b] = CI[b * 52 + a] = k++; } }
const comboOf = (a, b) => CI[a * 52 + b];

/* ---------- avaliador ----------
   Máscaras de 13 bits por naipe e por repetição; a pontuação é um inteiro
   (categoria << 24 | desempate): maior ganha, igual divide. */
const STR = new Uint8Array(8192), POP = new Uint8Array(8192), HI = new Uint8Array(8192),
      T5 = new Uint16Array(8192), T3 = new Uint16Array(8192), T2 = new Uint16Array(8192);
for (let m = 1; m < 8192; m++) {
  POP[m] = POP[m >> 1] + (m & 1); HI[m] = 31 - Math.clz32(m);
  for (let t = 12; t >= 4; t--) if (((m >> (t - 4)) & 31) === 31) { STR[m] = t; break; }
  if (!STR[m] && (m & 4111) === 4111) STR[m] = 3;              // A-2-3-4-5
  let k = 0, x = 0; for (let b = 12; b >= 0 && k < 5; b--) if (m >> b & 1) { x |= 1 << b; k++; if (k === 2) T2[m] = x; if (k === 3) T3[m] = x; }
  T5[m] = x; if (k < 3) T3[m] = x; if (k < 2) T2[m] = x;
}
let b1 = 0, b2 = 0, b3 = 0, b4 = 0, fs = -1; const bs = new Uint16Array(4);
/* prepara a mesa (3 a 5 cartas); score(a, b) avalia mesa + duas cartas */
function setBoard(cs, n) {
  b1 = b2 = b3 = b4 = 0; bs[0] = bs[1] = bs[2] = bs[3] = 0; fs = -1;
  for (let i = 0; i < n; i++) { const c = cs[i], x = 1 << (c >> 2); b4 |= b3 & x; b3 |= b2 & x; b2 |= b1 & x; b1 |= x; bs[c & 3] |= x; }
  for (let s = 0; s < 4; s++) if (POP[bs[s]] >= 3) fs = s;
}
function score(a, b) {
  let m1 = b1, m2 = b2, m3 = b3, m4 = b4, fl = 0, x = 1 << (a >> 2);
  m4 |= m3 & x; m3 |= m2 & x; m2 |= m1 & x; m1 |= x;
  x = 1 << (b >> 2); m4 |= m3 & x; m3 |= m2 & x; m2 |= m1 & x; m1 |= x;
  if (fs >= 0) {
    let f = bs[fs]; if ((a & 3) === fs) f |= 1 << (a >> 2); if ((b & 3) === fs) f |= 1 << (b >> 2);
    if (POP[f] >= 5) { if (STR[f]) return 134217728 | STR[f]; fl = T5[f]; }
  }
  if (m4) { const q = HI[m4]; return 117440512 | q << 4 | HI[m1 & ~(1 << q)]; }
  if (m3) { const t = HI[m3], r = m2 & ~(1 << t); if (r) return 100663296 | t << 4 | HI[r]; }
  if (fl) return 83886080 | fl;
  if (STR[m1]) return 67108864 | STR[m1];
  if (m3) { const t = HI[m3]; return 50331648 | t << 13 | T2[m1 & ~(1 << t)]; }
  if (m2) {
    const p = HI[m2], r = m2 & ~(1 << p);
    if (r) { const q = HI[r], k = m1 & ~(1 << p) & ~(1 << q); return 33554432 | p << 17 | q << 13 | (k ? 1 << HI[k] : 0); }
    return 16777216 | p << 13 | T3[m1 & ~(1 << p)];
  }
  return T5[m1];
}
const evalHand = cs => { setBoard(cs.slice(2), cs.length - 2); return score(cs[0], cs[1]); };
const CAT = ['carta alta', 'um par', 'dois pares', 'trinca', 'sequência', 'flush', 'full house', 'quadra', 'straight flush'];
const RN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'valete', 'dama', 'rei', 'ás'];
const RP = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'valetes', 'damas', 'reis', 'ases'];
function describe(s) {
  const c = s >> 24, d = s & 0xffffff;
  if (c === 8) return d === 12 ? 'royal flush' : 'straight flush até ' + RN[d];
  if (c === 7) return 'quadra de ' + RP[d >> 4];
  if (c === 6) return 'full house, ' + RP[d >> 4] + ' com ' + RP[d & 15];
  if (c === 5) return 'flush ' + ranks(d);
  if (c === 4) return 'sequência até ' + RN[d];
  if (c === 3) return 'trinca de ' + RP[d >> 13];
  if (c === 2) return 'dois pares, ' + RP[d >> 17] + ' e ' + RP[d >> 13 & 15];
  if (c === 1) return 'par de ' + RP[d >> 13];
  return RN[HI[d]] + (HI[d] === 10 ? ' alta' : ' alto');
}
const ranks = m => { const o = []; for (let r = 12; r >= 0; r--) if (m >> r & 1) o.push(RK[r]); return o.join('-'); };
/* igual a describe, com os kickers que desempatam */
function describeK(s) {
  const c = s >> 24, d = s & 0xffffff, t = describe(s);
  if (c === 0) return t + ' (' + ranks(d) + ')';
  if (c === 1 || c === 3) return t + ', kickers ' + ranks(d & 8191);
  if (c === 2) return t + ', kicker ' + ranks(d & 8191);
  if (c === 7) return t + ', kicker ' + RK[d & 15];
  return t;
}

/* ---------- leitura de uma mão contra a mesa: o que ela é e que draw tem ---------- */
const KIND = ['Sequência ou melhor', 'Trinca', 'Dois pares', 'Overpair', 'Top pair', 'Par médio ou baixo', 'Draw forte', 'Gutshot', 'Ás alto', 'Nada'];
function draws(a, b, board) {
  const o = { fd: 0, oe: 0, gs: 0 }; if (board.length > 4) return o;
  let m = 0; const su = [0, 0, 0, 0];
  for (const c of [a, b, ...board]) { m |= 1 << (c >> 2); su[c & 3]++; }
  if (STR[m]) return o;
  for (const c of [a, b]) if (su[c & 3] === 4) o.fd = 1;
  let bm = 0; for (const c of board) bm |= 1 << (c >> 2);
  let k = 0; for (let r = 0; r < 13; r++) if (!(m >> r & 1) && STR[m | 1 << r] && STR[m | 1 << r] !== STR[bm | 1 << r]) k++;
  if (k >= 2) o.oe = 1; else if (k === 1) o.gs = 1;
  return o;
}
/* índice em KIND; exige setBoard(board) feito antes */
function kind(a, b, board) {
  const s = score(a, b), c = s >> 24, ra = a >> 2, rb = b >> 2;
  if (c >= 4) return 0;
  const br = board.map(x => x >> 2).sort((x, y) => y - x), has = r => br.includes(r);
  if (c === 3) return ra === rb || has(ra) || has(rb) ? 1 : 9;
  const pp = ra === rb, pa = !pp && has(ra), pb = !pp && has(rb);
  if (c === 2 && pa && pb) return 2;
  if (pp && ra > br[0]) return 3;
  if ((pa && ra === br[0]) || (pb && rb === br[0])) return 4;
  const d = draws(a, b, board);
  if (d.fd || d.oe) return 6;
  if (pp || pa || pb) return 5;
  if (d.gs) return 7;
  return Math.max(ra, rb) === 12 ? 8 : 9;
}

/* ---------- ranges em texto: "TT+, A5s-A2s, KQo" -> pesos por classe ---------- */
const gi = r => GR.indexOf(r);
function expand(tok) {
  const out = [];
  if (tok.includes('-')) {
    const [a, b] = tok.split('-');
    if (a.length === 2) { for (let k = gi(a[0]); k <= gi(b[0]); k++) out.push(GR[k] + GR[k]); return out; }
    for (let k = gi(a[1]); k <= gi(b[1]); k++) out.push(a[0] + GR[k] + a[2]);
    return out;
  }
  const plus = tok.endsWith('+'), t = plus ? tok.slice(0, -1) : tok;
  if (t.length === 2 && t[0] === t[1]) { if (plus) for (let k = 0; k <= gi(t[0]); k++) out.push(GR[k] + GR[k]); else out.push(t); return out; }
  for (const ty of t[2] ? [t[2]] : ['s', 'o']) { if (plus) for (let k = gi(t[0]) + 1; k <= gi(t[1]); k++) out.push(t[0] + GR[k] + ty); else out.push(t[0] + t[1] + ty); }
  return out;
}
const parseRange = s => { const w = new Float32Array(169); for (const t of (s || '').split(/[\s,;]+/).filter(Boolean)) for (const n of expand(t)) if (n in CLI) w[CLI[n]] = 1; return w; };
/* pesos por classe -> pesos por combo */
const toCombos = w => { const o = new Float32Array(NK); for (let k = 0; k < NK; k++) o[k] = w[CK[k]]; return o; };
const rangePct = w => { let s = 0; for (let i = 0; i < 169; i++) s += w[i] * NC[i]; return s / NK; };

/* ---------- equity ---------- */
/* mão conhecida contra um range (pesos por combo), mesa com 3 a 5 cartas: exato.
   Devolve também a equity depois de cada próxima carta possível. */
function vsRange(h, W, board) {
  const used = new Uint8Array(52); for (const c of [...h, ...board]) used[c] = 1;
  const L = [], A = [], B = [], V = [];
  for (let k = 0; k < NK; k++) if (W[k] > 0 && !used[C1[k]] && !used[C2[k]]) { L.push(k); A.push(C1[k]); B.push(C2[k]); V.push(W[k]); }
  const left = []; for (let c = 0; c < 52; c++) if (!used[c]) left.push(c);
  const n = L.length, need = 5 - board.length, cw = new Float64Array(52), ce = new Float64Array(52);
  let tw = 0, win = 0, tie = 0; const bd = board.slice();
  const run = (x, y) => {
    setBoard(bd, 5); const hs = score(h[0], h[1]); let w = 0, g = 0, t = 0;
    for (let i = 0; i < n; i++) { const a = A[i], b = B[i]; if (a === x || a === y || b === x || b === y) continue; const s = score(a, b), v = V[i]; w += v; if (hs > s) g += v; else if (hs === s) t += v; }
    tw += w; win += g; tie += t; const e = g + t / 2;
    if (x >= 0) { cw[x] += w; ce[x] += e; } if (y >= 0) { cw[y] += w; ce[y] += e; }
  };
  if (need === 0) run(-1, -1);
  else if (need === 1) for (const x of left) { bd[4] = x; run(x, -1); }
  else for (let i = 1; i < left.length; i++) for (let j = 0; j < i; j++) { bd[3] = left[i]; bd[4] = left[j]; run(left[i], left[j]); }
  const next = need ? Array.from({ length: 52 }, (_, c) => cw[c] ? ce[c] / cw[c] : null) : null;
  return { eq: tw ? (win + tie / 2) / tw : 0, win: tw ? win / tw : 0, tie: tw ? tie / tw : 0, n, next, exact: true };
}
/* mãos conhecidas entre si, qualquer mesa: exato (pré-flop são 1,7 milhão de mesas) */
function hands(hs, board) {
  const used = new Uint8Array(52); for (const h of hs) for (const c of h) used[c] = 1; for (const c of board) used[c] = 1;
  const left = []; for (let c = 0; c < 52; c++) if (!used[c]) left.push(c);
  const P = hs.length, need = 5 - board.length, bd = board.slice(), N = left.length, eq = new Float64Array(P), win = new Float64Array(P), sc = new Int32Array(P);
  let tot = 0;
  const run = () => {
    setBoard(bd, 5); let mx = -1, k = 0;
    for (let i = 0; i < P; i++) { const s = score(hs[i][0], hs[i][1]); sc[i] = s; if (s > mx) { mx = s; k = 1; } else if (s === mx) k++; }
    for (let i = 0; i < P; i++) if (sc[i] === mx) { eq[i] += 1 / k; if (k === 1) win[i]++; } tot++;
  };
  const rec = (st, d) => { if (d === need) { run(); return; } for (let i = st; i < N; i++) { bd[board.length + d] = left[i]; rec(i + 1, d + 1); } };
  rec(0, 0);
  return { eq: [...eq].map(x => x / tot), win: [...win].map(x => x / tot), tot, exact: true };
}
/* simulação: cada jogador é {h:[a,b]} ou {w:pesos por combo} */
function simulate(pl, board, iters) {
  const used0 = new Uint8Array(52); for (const c of board) used0[c] = 1; for (const p of pl) if (p.h) for (const c of p.h) used0[c] = 1;
  const S = pl.map(p => {
    if (p.h) return null; const K = [], cum = []; let t = 0;
    for (let k = 0; k < NK; k++) if (p.w[k] > 0 && !used0[C1[k]] && !used0[C2[k]]) { t += p.w[k]; K.push(k); cum.push(t); } return { K, cum, t };
  });
  if (S.some(s => s && !s.K.length)) return null;
  const P = pl.length, eq = new Float64Array(P), win = new Float64Array(P), A = new Uint8Array(P), B = new Uint8Array(P), sc = new Int32Array(P), bd = board.slice(), need = 5 - board.length, used = new Uint8Array(52);
  pl.forEach((p, i) => { if (p.h) { A[i] = p.h[0]; B[i] = p.h[1]; } });
  let n = 0, tries = 0;
  outer: while (n < iters && tries < iters * 40) {
    tries++; used.set(used0);
    for (let i = 0; i < P; i++) { const s = S[i]; if (!s) continue; const x = Math.random() * s.t; let lo = 0, hi = s.K.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (s.cum[m] > x) hi = m; else lo = m + 1; }
      const k = s.K[lo], a = C1[k], b = C2[k]; if (used[a] || used[b]) continue outer; used[a] = used[b] = 1; A[i] = a; B[i] = b; }
    for (let d = 0; d < need; d++) { let c; do c = Math.random() * 52 | 0; while (used[c]); used[c] = 1; bd[board.length + d] = c; }
    setBoard(bd, 5); let mx = -1, k = 0;
    for (let i = 0; i < P; i++) { const s = score(A[i], B[i]); sc[i] = s; if (s > mx) { mx = s; k = 1; } else if (s === mx) k++; }
    for (let i = 0; i < P; i++) if (sc[i] === mx) { eq[i] += 1 / k; if (k === 1) win[i]++; } n++;
  }
  return n ? { eq: [...eq].map(x => x / n), win: [...win].map(x => x / n), n, exact: false } : null;
}
/* escolhe o método: exato quando cabe, simulação quando não */
function equity(pl, board, iters) {
  const known = pl.every(p => p.h);
  if (known && (board.length >= 3 || pl.length <= 2)) return hands(pl.map(p => p.h), board);
  if (pl.length === 2 && pl[0].h && pl[1].w && board.length >= 3) { const r = vsRange(pl[0].h, pl[1].w, board); return { eq: [r.eq, 1 - r.eq], win: [r.win, 1 - r.win - r.tie], n: r.n, next: r.next, exact: true, empty: !r.n }; }
  return simulate(pl, board, iters || 60000);
}
/* composição de um range numa mesa: fração em cada tipo de KIND */
function breakdown(W, board, dead) {
  const used = new Uint8Array(52); for (const c of [...board, ...(dead || [])]) used[c] = 1;
  setBoard(board, board.length); const o = new Float64Array(KIND.length); let t = 0;
  for (let k = 0; k < NK; k++) if (W[k] > 0 && !used[C1[k]] && !used[C2[k]]) { o[kind(C1[k], C2[k], board)] += W[k]; t += W[k]; }
  return [...o].map(x => t ? x / t : 0);
}

/* ---------- ICM (Malmuth-Harville) ---------- */
function icm(st, pay) {
  const al = st.map((_, i) => i).filter(i => st[i] > 0), n = al.length, eq = st.map(() => 0), T = al.reduce((s, i) => s + st[i], 0); let dp = new Map([[0, 1]]);
  for (let place = 0; place < Math.min(n, pay.length); place++) {
    const nd = new Map();
    for (const [mask, pr] of dp) { let u = 0; for (let b = 0; b < n; b++) if (mask >> b & 1) u += st[al[b]];
      for (let b = 0; b < n; b++) { if (mask >> b & 1) continue; const pj = pr * st[al[b]] / (T - u); eq[al[b]] += pj * pay[place]; const nm = mask | 1 << b; nd.set(nm, (nd.get(nm) || 0) + pj); } }
    dp = nd;
  }
  return eq;
}
/* all-in entre h e v: equity exigida e bubble factor */
function icmAllin(st, pay, h, v) {
  const amt = Math.min(st[h], st[v]), cur = icm(st, pay);
  const after = d => { const s = st.slice(); s[h] += d; s[v] -= d; const e = icm(s, pay), alive = s.filter(x => x > 0).length; s.forEach((x, i) => { if (x === 0 && st[i] > 0) e[i] = pay[alive] || 0; }); return e[h]; };
  const win = after(amt), lose = after(-amt), fold = cur[h];
  return { cur, win, lose, fold, need: win > lose ? (fold - lose) / (win - lose) : NaN, bf: win > fold ? (fold - lose) / (win - fold) : NaN };
}

root.PK = { RK, SU, GR, card, cards, cname, CL, NC, CLI, classOf, NK, C1, C2, CK, comboOf, STR, POP, HI, setBoard, score, evalHand, CAT, RN, RP, describe, describeK, KIND, draws, kind, expand, parseRange, toCombos, rangePct, vsRange, hands, simulate, equity, breakdown, icm, icmAllin };
if (typeof module !== 'undefined') module.exports = root.PK;
})(typeof self !== 'undefined' ? self : globalThis);
