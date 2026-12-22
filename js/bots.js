/* bots.js — perfis dos adversários, política de ação e análise de EV.
   A política devolve, para CADA um dos 1.326 combos, a chance de cada ação. O bot sorteia
   a jogada na linha do combo que tem; quem observa multiplica o range pela mesma tabela.
   Por isso o raio-X mostra o range real do bot, e não um palpite. */
(function (root) {
'use strict';
const PK = root.PK || require('./core.js'), PD = root.PD || require('./data.js');
const { NK, C1, C2, CK, CL, NC, GR } = PK;
const sig = (x, k) => 1 / (1 + Math.exp(-x / k)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ordem pré-flop dos bots: equity contra bons ranges mais jogabilidade */
const T30 = PD.topRange(.3);
const PF = CL.map((n, i) => {
  const a = GR.indexOf(n[0]), b = GR.indexOf(n[1]), g = b - a, s = n[2] === 's';
  return .6 * PD.preEq(i, T30) + .4 * PD.RND[i] + (s ? .022 : 0) + (a === b ? .02 : g === 1 ? .012 : g === 2 ? .007 : g > 5 && !s ? -.015 : 0);
});
const PFO = CL.map((_, i) => i).sort((x, y) => PF[y] - PF[x]);

/* d: quanto defende em relação ao MDF por rua · rv/rs: aumentos por valor e semiblefe
   v/dr/a: fração do range que aposta por valor, com draw e de ar, por rua */
const PROF = {
  tag:     { nome: 'TAG', bot: ['Taís', 'Tomás'],  desc: 'Regular sólido: poucas mãos, muita agressão', d: [.94, .86, .8], rv: .12, rs: .2, rb: .01, v: [.42, .36, .31], dr: [.65, .55, 0], a: [.44, .3, .24], tell: 0, mg: .01, open: 2.5,
             dica: 'Jogue o fundamental: ranges por posição e aposta por valor sem exagero.' },
  lag:     { nome: 'LAG', bot: ['Lara', 'Leo'],  desc: 'Solto e agressivo: 3-beta e dispara muito', d: [1, .94, .9], rv: .16, rs: .32, rb: .03, v: [.47, .41, .36], dr: [.8, .7, 0], a: [.6, .48, .4], tell: 0, mg: -.01, open: 2.5,
             rfi: { LJ: .25, HJ: .3, CO: .4, BTN: .57, SB: .5 }, tb: .125, cl: .14, clbb: .36, c3: .55, f4: .13,
             dica: 'Pague mais leve com bluff-catchers e deixe que ele blefe.' },
  nit:     { nome: 'Nit', bot: ['Nilo', 'Nina'],  desc: 'Só joga mão forte e larga o resto', d: [.7, .6, .5], rv: .07, rs: .04, rb: 0, v: [.3, .2, .15], dr: [.25, .12, 0], a: [.2, .05, .015], tell: 1, mg: .06, open: 3,
             rfi: { LJ: .08, HJ: .1, CO: .14, BTN: .2, SB: .16 }, tb: .03, cl: .055, clbb: .14, c3: .34, f4: .1,
             dica: 'Roube os blinds dele e acredite quando ele aposta grande.' },
  station: { nome: 'Calling station', bot: ['Caio', 'Célia'], desc: 'Paga tudo e quase nunca aumenta', d: [1.45, 1.42, 1.36], rv: .045, rs: .02, rb: 0, v: [.17, .15, .15], dr: [.08, .06, 0], a: [.04, .02, .015], tell: 1, mg: -.07, open: 4,
             rfi: { LJ: .05, HJ: .05, CO: .06, BTN: .07, SB: .06 }, limp: { LJ: .3, HJ: .34, CO: .4, BTN: .48, SB: .55 }, tb: .02, cl: .36, clbb: .58, c3: .8, f4: .05,
             dica: 'Aposte por valor nas três ruas e não blefe.' },
  maniaco: { nome: 'Maníaco', bot: ['Max', 'Mila'], desc: 'Aposta e aumenta quase tudo', d: [1.15, 1.06, 1], rv: .24, rs: .42, rb: .07, v: [.52, .46, .42], dr: [.9, .85, 0], a: [.74, .64, .55], tell: 0, mg: -.06, open: 3.5,
             rfi: { LJ: .44, HJ: .5, CO: .58, BTN: .72, SB: .66 }, tb: .2, cl: .2, clbb: .4, c3: .72, f4: .26,
             dica: 'Deixe-o blefar: pague com mãos médias fortes e não tente blefar de volta.' }
};

/* medido em 16 mil mãos simuladas nesta mesa: [VPIP, PFR, 3-bet, agressão pós-flop, vai ao showdown] */
const HUD = { tag: [21, 16, 8, 3, 42], lag: [31, 22, 10, 3.7, 40], nit: [10, 7, 2, 1.5, 38], station: [40, 4, 1, .3, 60], maniaco: [50, 39, 14, 4.4, 37] };

/* posição relativa de cada classe dentro de um range (0 = topo), pela ordem dada */
function rankClass(w) {
  let t = 0; for (let i = 0; i < 169; i++) t += w[i] * NC[i]; const q = new Float32Array(169); let c = 0;
  for (const i of PFO) { const x = w[i] * NC[i]; q[i] = t ? (c + x / 2) / t : 1; c += x; } return q;
}
const byClass = r => { const s = new Float32Array(169); for (let k = 0; k < NK; k++) s[CK[k]] += r[k]; for (let i = 0; i < 169; i++) s[i] /= NC[i]; return s; };

/* ---------- força pós-flop de todos os combos numa mesa ---------- */
const cache = new Map();
function strength(board) {
  const key = board.join(); if (cache.has(key)) return cache.get(key);
  const used = new Uint8Array(52); for (const c of board) used[c] = 1;
  PK.setBoard(board, board.length); const ks = [], sc = new Int32Array(NK), eff = new Float32Array(NK), kd = new Uint8Array(NK), dr = new Float32Array(NK), hs = new Float32Array(NK);
  for (let k = 0; k < NK; k++) if (!used[C1[k]] && !used[C2[k]]) { ks.push(k); sc[k] = PK.score(C1[k], C2[k]); kd[k] = PK.kind(C1[k], C2[k], board); }
  ks.sort((x, y) => sc[x] - sc[y]); const n = ks.length;
  for (let i = 0; i < n;) { let j = i; while (j < n && sc[ks[j]] === sc[ks[i]]) j++; for (let t = i; t < j; t++) hs[ks[t]] = (i + j) / 2 / n; i = j; }
  const fl = board.length === 3 ? [.36, .32, .17] : [.2, .18, .09];
  for (const k of ks) {
    let b = hs[k]; if (kd[k] > 5) b *= .72;
    if (board.length < 5 && kd[k] > 1) { const d = PK.draws(C1[k], C2[k], board); dr[k] = Math.min(.58, (d.fd * fl[0] + d.oe * fl[1] + d.gs * fl[2]) * .95); }
    eff[k] = b + (1 - b) * dr[k] * 1.25;
  }
  const s = { ks, sc, eff, kd, dr, hs, wet: wetness(board) };
  if (cache.size > 24) cache.delete(cache.keys().next().value); cache.set(key, s); return s;
}
/* 0 = seco, 1 = cheio de draws */
function wetness(board) {
  const su = [0, 0, 0, 0], r = [...new Set(board.map(c => c >> 2))].sort((a, b) => a - b); for (const c of board) su[c & 3]++;
  let w = Math.max(...su) >= 3 ? .55 : Math.max(...su) === 2 ? .3 : 0; for (let i = 1; i < r.length; i++) w += r[i] - r[i - 1] <= 2 ? .25 : r[i] - r[i - 1] <= 3 ? .1 : 0;
  return Math.min(1, w);
}
function rankIn(range, S) {
  const L = S.ks.filter(k => range[k] > 0).sort((a, b) => S.eff[b] - S.eff[a]), q = new Float32Array(NK); let t = 0, c = 0; for (const k of L) t += range[k];
  for (const k of L) { const r = (c + range[k] / 2) / t; c += range[k]; q[k] = .62 * r + .38 * Math.min(1, (1 - S.eff[k]) * 1.7); } return { L, q };
}

/* ---------- política ----------
   x: { rua 0-3, prof, pos, range, board, call, pot, bet, stack, raises, limpers, op (posição de quem abriu),
        opSize, own (foi quem abriu), ip, agg (tinha a iniciativa), quiet (última rua sem aposta), rivals, vr (range de quem apostou) }
   Devolve { f, c, r } por combo e, quando ninguém apostou, r = apostar e c = dar mesa. */
function policy(x) {
  const P = PROF[x.prof], f = new Float32Array(NK), c = new Float32Array(NK), r = new Float32Array(NK);
  const need = x.call / (x.pot + x.call), big = x.call >= x.stack * .38;
  if (x.rua === 0) {
    const F = new Float32Array(169), K = new Float32Array(169), Z = new Float32Array(169), set = (i, pr, pc) => { pr = clamp(pr, 0, 1); pc = clamp(pc, 0, 1 - pr); Z[i] = pr; K[i] = pc; F[i] = 1 - pr - pc; };
    if (x.call > 0 && big && x.vr) {                                   // decisão de all-in: equity contra o range de quem apostou
      const vw = byClass(x.vr); for (let i = 0; i < 169; i++) { const p = sig(PD.preEq(i, vw) - need - P.mg, .018); if (x.call >= x.stack) set(i, 0, p); else set(i, p, 0); }
    } else if (x.raises === 0) {
      if (x.limpers === 0 && x.pos !== 'BB') {
        if (x.prof === 'tag') { const w = PD.raiseW(PD.chart(PD.RFI[6][x.pos])); for (let i = 0; i < 169; i++) set(i, w[i], 0); }
        else { const q = rankClass(PD_ONE), t = P.rfi[x.pos], l = P.limp ? P.limp[x.pos] : 0; for (let i = 0; i < 169; i++) { const a = sig(t - q[i], .012 + t * .1); set(i, a, l ? sig(t + l - q[i], .03) - a : 0); } }
      } else {                                                          // com limpers, ou BB com opção
        const q = rankClass(PD_ONE), iso = { tag: .2, lag: .3, nit: .09, station: .05, maniaco: .45 }[x.prof], lm = x.pos === 'BB' ? 2 : { tag: .3, lag: .38, nit: .12, station: .6, maniaco: .6 }[x.prof];
        for (let i = 0; i < 169; i++) { const a = sig(iso - q[i], .02); set(i, a, x.pos === 'BB' ? 1 : sig(lm - q[i], .03) - a); }
      }
    } else if (x.raises === 1) {
      const sz = clamp(Math.pow(3 / Math.max(3, x.opSize), .9), .25, 1);
      if (x.prof === 'tag') { const o = PD.chart((PD.VS_OPEN[x.pos] || {})[x.op] || PD.VS_OPEN.BTN.LJ), a = PD.raiseW(o), b = PD.callW(o), m = x.limpers ? .85 : 1; for (let i = 0; i < 169; i++) set(i, a[i] * m, b[i] * (i % 14 === 0 ? 1 : sz) + a[i] * (1 - m)); }
      else {
        const q = rankClass(PD_ONE), late = { LJ: .75, HJ: .85, CO: 1, BTN: 1.15, SB: 1.15 }[x.op] || 1, t = P.tb * late, l = (x.pos === 'BB' ? P.clbb : P.cl) * late * sz;
        for (let i = 0; i < 169; i++) { let a = sig(t * .75 - q[i], .008 + t * .1); const n = CL[i]; if (P.rs > .1 && n[2] === 's' && (n[0] === 'A' && '5432'.includes(n[1]) || /^(76|65|54|87)/.test(n))) a = Math.max(a, P.tb * 4); set(i, a, sig(t + l - q[i], .025) - a); }
      }
    } else if (x.raises === 2 && x.own) {
      const nm = x.ip ? (x.pos === 'BTN' ? 'BTN x blinds' : 'HJ x blinds') : x.pos === 'SB' ? 'SB x BB' : x.pos === 'LJ' || x.pos === 'HJ' ? 'LJ x BTN' : 'CO x BTN';
      if (x.prof === 'tag') { const o = PD.chart(PD.VS_3BET[nm]), a = PD.raiseW(o), b = PD.callW(o); for (let i = 0; i < 169; i++) set(i, a[i], b[i]); }
      else { const q = rankClass(byClass(x.range)); for (let i = 0; i < 169; i++) { const a = sig(P.f4 * (x.ip ? 1 : .9) - q[i], .015 + P.f4 * .12); set(i, a, sig(P.c3 * (x.ip ? 1.05 : .88) - q[i], .05) - a); } }
    } else {                                                            // 3-bet frio ou 4-bet
      const q = rankClass(x.raises === 2 ? PD_ONE : byClass(x.range)), top = x.raises === 2 ? { tag: .022, lag: .035, nit: .012, station: .012, maniaco: .07 }[x.prof] : { tag: .22, lag: .24, nit: .3, station: .18, maniaco: .34 }[x.prof], cl = x.raises === 2 ? { tag: .02, lag: .03, nit: .012, station: .12, maniaco: .07 }[x.prof] : { tag: .22, lag: .28, nit: .2, station: .6, maniaco: .34 }[x.prof];
      for (let i = 0; i < 169; i++) { const a = sig(top - q[i], .006 + top * .12); set(i, a, sig(top + cl - q[i], .01 + cl * .15) - a); }
    }
    for (let k = 0; k < NK; k++) { const i = CK[k]; f[k] = F[i]; c[k] = K[i]; r[k] = Z[i]; }
    if (x.call === 0) for (let k = 0; k < NK; k++) { c[k] += f[k]; f[k] = 0; }
    return { f, c, r };
  }
  const S = strength(x.board), { L, q } = rankIn(x.range, S), s = x.rua - 1, mw = Math.pow(.82, Math.max(0, x.rivals - 1));
  if (x.call > 0) {
    const fr = x.call / Math.max(.5, x.pot - x.call), cont = clamp(P.d[s] / (1 + fr) * (x.prof === 'station' ? 1 : mw), .05, .95), rv = clamp(P.rv * (.5 + cont), .01, .4), can = x.stack > x.call;
    for (const k of L) {
      let a = can ? .8 * sig(rv - q[k], .02 + rv * .2) : 0; if (can && S.dr[k] > .15) a = Math.max(a, P.rs * (x.rua === 1 ? 1 : .6)); if (can && x.rua === 3 && q[k] > cont) a = Math.max(a, P.rb);
      const g = Math.max(a, sig(cont - q[k], .04)); r[k] = a; c[k] = g - a; f[k] = 1 - g;
    }
  } else {
    const ini = x.agg ? 1 : x.quiet ? .8 : .5, v = P.v[s] * (.45 + .55 * ini) * Math.pow(.92, x.rivals - 1), air = P.a[s] * (x.agg ? 1 : x.quiet ? .7 : .22) * Math.pow(.6, x.rivals - 1), dr = P.dr[s] * (.35 + .65 * ini), wet = 1 - .35 * S.wet * (x.rua === 1 ? 1 : 0);
    for (const k of L) {
      let a = .93 * sig(v - q[k], .05); if (S.dr[k] > .15) a = Math.max(a, dr); if (S.kd[k] > 6 || (S.kd[k] === 5 && S.hs[k] < .45)) a = Math.max(a, air * wet);
      if (S.hs[k] > .992 && x.rua === 1) a *= .75; r[k] = a; c[k] = 1 - a;
    }
  }
  return { f, c, r };
}
const PD_ONE = new Float32Array(169).fill(1);

/* tamanho da aposta: chance de cada fração do pote. Perfis com "tell" apostam maior quando têm mão. */
const SIZES = [.33, .66, 1];
function sizeDist(x, k, S) {
  const P = PROF[x.prof], s = x.rua;
  if (P.tell) { const e = S.eff[k]; return e > .9 ? [.1, .45, .45] : e > .7 ? [.45, .45, .1] : [.6, .35, .05]; }
  if (x.prof === 'maniaco') return [.1, .4, .5];
  return s === 1 ? (S.wet > .45 ? [.25, .68, .07] : [.85, .15, 0]) : s === 2 ? [.12, .68, .2] : [.15, .45, .4];
}

/* ---------- análise de EV para quem está na mesa ----------
   Olha uma rua à frente: usa a política real de cada rival para saber quanto ele folda, paga ou
   aumenta, e a equity contra cada parte do range. Nas ruas seguintes entra só um fator de realização. */
function realize(rua, ip, cls, eq, dr, allin) {
  if (allin) return 1;
  if (rua === 0) { const n = CL[cls], a = GR.indexOf(n[0]), b = GR.indexOf(n[1]); return (ip ? .95 : .8) + (n.length === 2 ? .05 : (n[2] === 's' ? .05 : 0) + (b - a <= 2 ? .03 : b - a > 4 ? -.03 : 0) + (b <= 4 ? .03 : 0)) + (eq > .6 ? .04 : 0); }
  if (rua === 3) return ip ? 1 : .97;
  return (ip ? .97 : .87) + (dr > .15 ? .06 : 0) + (eq > .72 ? .05 : eq < .3 && dr < .1 ? -.12 : 0);
}
/* equity do herói contra cada combo, exata pós-flop e pela matriz no pré-flop */
const eqCache = new Map();
function comboEq(h, board) {
  const key = h.join() + '|' + board.join(); if (eqCache.has(key)) return eqCache.get(key);
  const out = new Float32Array(NK), hc = PK.classOf(h[0], h[1]);
  if (!board.length) for (let k = 0; k < NK; k++) out[k] = PD.E[hc * 169 + CK[k]];
  else {
    const used = new Uint8Array(52); for (const c of [...h, ...board]) used[c] = 1; const L = [], left = [], g = new Float64Array(NK), t = new Float64Array(NK); for (let k = 0; k < NK; k++) if (!used[C1[k]] && !used[C2[k]]) L.push(k); for (let c = 0; c < 52; c++) if (!used[c]) left.push(c);
    const bd = board.slice(), run = (x, y) => { PK.setBoard(bd, 5); const hs = PK.score(h[0], h[1]); for (const k of L) { const a = C1[k], b = C2[k]; if (a === x || a === y || b === x || b === y) continue; const s = PK.score(a, b); t[k]++; if (hs > s) g[k]++; else if (hs === s) g[k] += .5; } };
    const need = 5 - board.length; if (!need) run(-1, -1); else if (need === 1) for (const x of left) { bd[4] = x; run(x, -1); }
    else for (let i = 1; i < left.length; i++) for (let j = 0; j < i; j++) { bd[3] = left[i]; bd[4] = left[j]; run(left[i], left[j]); }
    for (const k of L) out[k] = t[k] ? g[k] / t[k] : 0;
  }
  if (eqCache.size > 12) eqCache.delete(eqCache.keys().next().value); eqCache.set(key, out); return out;
}

root.PB = { PROF, HUD, PF, PFO, policy, sizeDist, SIZES, strength, wetness, byClass, rankClass, rankIn, realize, comboEq, clamp, sig };
if (typeof module !== 'undefined') module.exports = root.PB;
})(typeof self !== 'undefined' ? self : globalThis);
