/* motor.js — uma mão de No-Limit Hold'em 6-max, sem interface.
   O assento 0 é a pessoa; os outros são bots de bots.js. Valores em big blinds. */
(function (root) {
'use strict';
const PK = root.PK || require('./core.js'), PD = root.PD || require('./data.js'), PB = root.PB || require('./bots.js');
const { NK, C1, C2, CK } = PK, { PROF, clamp } = PB;
const ORD = ['BTN', 'SB', 'BB', 'LJ', 'HJ', 'CO'], POST = { SB: 0, BB: 1, LJ: 2, HJ: 3, CO: 4, BTN: 5 }, RUAS = ['Pré-flop', 'Flop', 'Turn', 'River'];
const half = x => Math.round(x * 2) / 2, sum = a => a.reduce((s, x) => s + x, 0);

class Mesa {
  constructor(profs) {
    const vi = {}; this.seats = [null, ...profs].map((p, i) => ({ i, prof: p, nome: p ? PROF[p].bot[(vi[p] = (vi[p] || 0) + 1) - 1] || PROF[p].bot[0] : 'Você', st: { h: 0, vpip: 0, pfr: 0, ag: 0, pg: 0, net: 0 } }));
    this.btn = Math.floor(Math.random() * 6); this.n = 0;
  }
  nova() {
    this.n++; this.btn = (this.btn + 1) % 6; const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    this.deck = d; this.board = []; this.rua = 0; this.raises = 0; this.limpers = 0; this.op = null; this.opSize = 0; this.cur = 1; this.minR = 1; this.agg = null; this.prevAgg = null; this.quiet = false; this.log = []; this.fim = null; this.acts = 0;
    for (const s of this.seats) { s.pos = ORD[(s.i - this.btn + 6) % 6]; s.cards = [d.pop(), d.pop()].sort((a, b) => b - a); s.stack = 100; s.bet = 0; s.total = 0; s.in = true; s.done = false; s.lock = false; s.range = new Float32Array(NK).fill(1); s.last = ''; s.snaps = []; s.v = s.p = false; s.open = false; }
    this.post(this.at('SB'), .5); this.post(this.at('BB'), 1); this.turn = this.at('LJ').i; return this;
  }
  at(p) { return this.seats.find(s => s.pos === p); }
  post(s, x) { x = Math.min(x, s.stack); s.stack -= x; s.bet += x; s.total += x; }
  get pot() { return sum(this.seats.map(s => s.total)); }
  vivos() { return this.seats.filter(s => s.in); }
  rivais(i) { return this.seats.filter(s => s.in && s.i !== i); }
  ip(i, v) { const a = POST[this.seats[i].pos]; return (v ? [v] : this.rivais(i)).every(s => POST[s.pos] < a); }
  legal(i) {
    const s = this.seats[i], call = Math.min(Math.max(0, this.cur - s.bet), s.stack), max = s.bet + s.stack, others = this.rivais(i).some(r => r.stack > 0);
    return { call, check: call === 0, raise: !s.lock && others && max > this.cur, min: Math.min(max, this.cur + Math.max(this.minR, 1)), max };
  }
  ctx(i, prof) {
    const s = this.seats[i], ag = this.agg !== null ? this.seats[this.agg] : null;
    return { rua: this.rua, prof: prof || s.prof || 'tag', pos: s.pos, range: s.range, board: this.board, call: Math.min(Math.max(0, this.cur - s.bet), s.stack), pot: this.pot, stack: s.stack, raises: this.raises, limpers: this.limpers, op: this.op, opSize: this.opSize, own: s.open,
      ip: this.rua === 0 && ag ? this.ip(i, ag) : this.ip(i), agg: this.prevAgg === i, quiet: this.quiet, rivals: this.rivais(i).length, vr: ag && ag.i !== i ? ag.range : null };
  }
  /* tamanho de aumento usado pelos bots e sugerido na análise */
  sizePre(i, prof) {
    const s = this.seats[i], P = PROF[prof || s.prof || 'tag'];
    if (this.raises === 0) return (s.pos === 'SB' ? Math.max(3, P.open) : P.open) + (this.limpers ? this.limpers + 1 : 0);
    if (this.raises === 1) return half(this.cur * (this.ip(i, this.seats[this.agg]) ? 3 : 4) + Math.max(0, this.vivos().filter(x => x.bet === this.cur).length - 1) * this.cur * .8);
    if (this.raises === 2) return half(this.cur * 2.3);
    return 1e3;
  }
  bot(i) {
    const s = this.seats[i], x = this.ctx(i), pol = PB.policy(x), k = PK.comboOf(...s.cards), L = this.legal(i), u = Math.random();
    let a = u < pol.r[k] && L.raise ? 'r' : u < pol.r[k] + pol.c[k] ? 'c' : 'f', to = 0, b = -1; if (a === 'f' && L.check) a = 'c';
    if (a === 'r') {
      if (this.rua === 0) to = this.sizePre(i);
      else if (L.call > 0) to = half(this.cur * (s.prof === 'maniaco' ? 3.4 : 2.8));
      else { const D = PB.sizeDist(x, k, PB.strength(this.board)); let r = Math.random(); b = 0; while (b < 2 && (r -= D[b]) > 0) b++; to = half(this.pot * PB.SIZES[b]); }
      to = Math.max(L.min, Math.min(L.max, to)); if (to - s.bet >= .62 * s.stack) to = L.max;
    }
    return this.agir(i, a, to, pol, b);
  }
  /* aplica a ação e estreita o range de quem agiu */
  agir(i, a, to, pol, bucket) {
    const s = this.seats[i], L = this.legal(i), x = this.ctx(i), hero = !s.prof; pol = pol || PB.policy(x); if (a === 'f' && L.check) a = 'c';
    const T = pol[a], w = s.range; let t0 = 0, t1 = 0; for (let k = 0; k < NK; k++) t0 += w[k];
    if (t0) {
      let av = 0; for (let k = 0; k < NK; k++) av += w[k] * T[k]; av /= t0; const n = new Float32Array(NK), mix = hero ? .12 : 0, S = this.rua && bucket >= 0 ? PB.strength(this.board) : null;
      for (let k = 0; k < NK; k++) if (w[k]) { let p = (1 - mix) * T[k] + mix * av; if (S && !hero) p *= PB.sizeDist(x, k, S)[bucket]; n[k] = w[k] * p; t1 += n[k]; }
      if (t1 > t0 * 1e-5) { let m = 0; for (let k = 0; k < NK; k++) if (n[k] > m) m = n[k]; for (let k = 0; k < NK; k++) n[k] = n[k] / m < 1e-4 ? 0 : n[k] / m; s.range = n; }
    }
    const ev = { i, rua: this.rua, a, call: L.call, pot: this.pot, to: 0, allin: false };
    if (a === 'f') { s.in = false; s.last = 'fold'; }
    else if (a === 'c') {
      if (L.check) s.last = 'check'; else { this.post(s, L.call); s.last = 'paga ' + fmt(s.bet); if (!s.v && this.rua === 0) s.v = true; if (this.rua === 0 && this.raises === 0) this.limpers++; if (this.rua) s.st.pg++; }
    } else {
      to = Math.min(to, L.max); const inc = to - this.cur, full = inc >= this.minR - 1e-9; this.post(s, to - s.bet); ev.to = to;
      if (this.rua === 0) { s.v = s.p = true; if (this.raises === 0) { this.op = s.pos; this.opSize = to; s.open = true; } this.raises++; } else s.st.ag++;
      const abre = this.rua === 0 && this.raises === 1; s.last = (this.cur === 0 ? 'aposta ' : abre ? 'abre ' : 'raise ') + fmt(to); if (this.cur && !abre) ev.txt = 'aumenta para ' + fmt(to);
      if (full) this.minR = inc; this.cur = to; this.agg = i;
      for (const o of this.seats) if (o !== s && o.in && o.stack > 0) { if (!full && o.done) o.lock = true; o.done = false; }
    }
    if (s.in && s.stack <= 1e-9) { s.stack = 0; ev.allin = true; s.last = 'all-in ' + fmt(s.bet); ev.txt = (a === 'c' ? 'paga all-in de ' : 'vai all-in de ') + fmt(s.bet); }
    s.done = true; ev.txt = ev.txt || s.last; this.log.push(ev); this.acts++; return ev;
  }
  /* o que vem agora: {t:'vez', i} | {t:'rua'} | {t:'fim'} */
  passo() {
    if (this.fim) return { t: 'fim' };
    if (this.vivos().length === 1) return this.encerra();
    const act = this.vivos().filter(s => s.stack > 0), pend = act.filter(s => !s.done || s.bet < this.cur);
    if (pend.length && !(act.length === 1 && pend[0].bet >= this.cur && this.vivos().every(s => s === act[0] || s.stack === 0) && (this.rua > 0 || pend[0].bet >= this.cur))) {
      for (let k = 0; k < 6; k++) { const s = this.seats[(this.turn + k) % 6]; if (pend.includes(s)) { this.turn = (s.i + 1) % 6; return { t: 'vez', i: s.i }; } }
    }
    this.foto(); if (this.rua === 3) return this.encerra();
    this.quiet = this.agg === null; this.prevAgg = this.agg; this.agg = null; this.rua++; this.cur = 0; this.minR = 1; for (const s of this.seats) { s.bet = 0; s.done = false; s.lock = false; if (s.in && s.stack > 0) s.last = ''; }
    for (let k = this.rua === 1 ? 3 : 1; k--;) this.board.push(this.deck.pop()); this.turn = this.at('SB').i;
    for (const s of this.vivos()) { const w = s.range; for (let k = 0; k < NK; k++) if (w[k] && (this.board.includes(C1[k]) || this.board.includes(C2[k]))) w[k] = 0; }
    return { t: 'rua', rua: this.rua };
  }
  /* guarda o range de cada um no fim da rua, para o raio-X */
  foto() {
    for (const s of this.seats) if ((s.in || (s.snaps.length === this.rua && this.log.some(e => e.i === s.i && e.rua === this.rua))) && !s.snaps[this.rua]) {
      let t = 0; for (let k = 0; k < NK; k++) t += s.range[k];
      s.snaps[this.rua] = { cls: PB.byClass(s.range), n: t, kd: this.rua ? PK.breakdown(s.range, this.board, s.i ? this.seats[0].cards : []) : null };
    }
  }
  encerra() {
    this.foto(); const v = this.vivos(), pot = this.pot, win = this.seats.map(() => 0), R = { pot, sd: v.length > 1, mãos: {}, ganha: [] };
    if (v.length === 1) win[v[0].i] = pot;
    else {
      const sc = {}; for (const s of v) sc[s.i] = PK.evalHand([...s.cards, ...this.board]); R.mãos = Object.fromEntries(v.map(s => [s.i, PK.describe(sc[s.i])]));
      const lv = [...new Set(v.map(s => s.total))].sort((a, b) => a - b); let prev = 0;
      for (const l of lv) { const p = sum(this.seats.map(s => Math.max(0, Math.min(s.total, l) - prev))), e = v.filter(s => s.total >= l), mx = Math.max(...e.map(s => sc[s.i])), g = e.filter(s => sc[s.i] === mx); for (const s of g) win[s.i] += p / g.length; prev = l; }
      const over = sum(this.seats.map(s => Math.max(0, s.total - prev))); if (over) win[v.reduce((a, b) => a.total >= b.total ? a : b).i] += over;
    }
    this.seats.forEach(s => { s.net = win[s.i] - s.total; s.win = win[s.i]; s.st.h++; s.st.net += s.net; if (s.v) s.st.vpip++; if (s.p) s.st.pfr++; if (win[s.i] > 0) R.ganha.push(s.i); }); this.fim = R; return { t: 'fim' };
  }

  /* ---------- análise da decisão da pessoa ---------- */
  carta() {                                                             // carta de range que vale para a situação, se houver
    const h = this.seats[0]; if (this.rua) return null; let c = null, nome = '';
    if (this.raises === 0 && !this.limpers && h.pos !== 'BB') { c = PD.RFI[6][h.pos]; nome = 'de abertura do ' + h.pos; }
    else if (this.raises === 1 && !this.limpers && (PD.VS_OPEN[h.pos] || {})[this.op]) { c = PD.VS_OPEN[h.pos][this.op]; nome = 'do ' + h.pos + ' contra open do ' + this.op; }
    else if (this.raises === 2 && h.open) { const ip = this.ip(0, this.seats[this.agg]), k = ip ? (h.pos === 'BTN' ? 'BTN x blinds' : 'HJ x blinds') : h.pos === 'SB' ? 'SB x BB' : h.pos === 'CO' ? 'CO x BTN' : 'LJ x BTN'; c = PD.VS_3BET[k]; nome = 'contra 3-bet'; }
    if (!c) return null; const o = PD.chart(c), cod = o[PK.classOf(...h.cards)]; return { nome, cod, pode: ['f', 'r', 'c', 'rc', 'rf', 'cf'][cod], o };
  }
  opcoes() {                                                            // tamanhos que a análise compara
    const h = this.seats[0], L = this.legal(0), o = []; if (!L.raise) return o; const add = x => { x = half(Math.max(L.min, Math.min(L.max, x))); if (x - h.bet >= .85 * h.stack) x = L.max; if (!o.includes(x)) o.push(x); };
    if (this.rua === 0) { add(this.sizePre(0, 'tag')); if (this.raises >= 2) add(L.max); }
    else if (L.check) { for (const f of [.33, .66, 1]) add(this.pot * f); if (h.stack < this.pot * 1.6) add(L.max); }
    else { add(this.cur * 2.8); if (h.stack < this.pot * 2) add(L.max); }
    return o;
  }
  analisar() {
    const h = this.seats[0], L = this.legal(0), rv = this.rivais(0), P = this.pot, c = L.call, rua = this.rua, cls = PK.classOf(...h.cards), kH = PK.comboOf(...h.cards), ip = this.ip(0), S = rua ? PB.strength(this.board) : null, dr = S ? S.dr[kH] : 0;
    const used = new Uint8Array(52); for (const x of [...h.cards, ...this.board]) used[x] = 1; const ok = k => !used[C1[k]] && !used[C2[k]];
    const A = { pot: P, call: c, need: c ? c / (P + c) : 0, rua, ip, n: rv.length, carta: this.carta(), ev: {}, o: [], kH, hs: S ? S.hs[kH] : 0, kd: S ? S.kd[kH] : -1, dr };
    const resp = (v, X) => PB.policy({ ...this.ctx(v.i), pot: P + X - h.bet, call: Math.min(Math.max(0, X - v.bet), v.stack), raises: this.raises + (rua ? 0 : 1), op: this.raises ? this.op : h.pos, opSize: this.raises ? this.opSize : X, vr: h.range, agg: false, ip: rua ? this.ip(v.i) : this.ip(v.i, h) });
    if (rv.length === 1) {
      const v = rv[0], e = PB.comboEq(h.cards, this.board), w = new Float32Array(NK); let t = 0, q = 0; for (let k = 0; k < NK; k++) if (v.range[k] && ok(k)) { w[k] = v.range[k]; t += w[k]; q += w[k] * e[k]; } const eq = q / t; A.eq = eq;
      const end = v.stack === 0 || h.stack <= c, exc = Math.max(0, v.bet - h.bet - h.stack), rz = PB.realize(rua, ip, cls, eq, dr, end); A.ev.c = eq * rz * (P - exc + c) - c; A.rz = rz;
      A.bet = X => {
        const a = X - h.bet, pol = resp(v, X), va = Math.min(X - v.bet, v.stack), ae = Math.min(a, v.bet + v.stack - h.bet), all = X >= L.max || va >= v.stack; let F = 0, C = 0, Ec = 0, R = 0, Er = 0;
        for (let k = 0; k < NK; k++) if (w[k]) { const x = w[k]; F += x * pol.f[k]; C += x * pol.c[k]; Ec += x * pol.c[k] * e[k]; R += x * pol.r[k]; Er += x * pol.r[k] * e[k]; } F /= t; C /= t; Ec /= t; R /= t; Er /= t; if (all) { C += R; Ec += Er; R = Er = 0; }
        const qc = C ? Ec / C : 0, Z = all ? 1 : Math.min(1.04, PB.realize(rua, ip, cls, qc, dr, false) + .03); let ev = F * P + C * (qc * Z * (P + ae + va) - ae);
        if (R) { const Y = Math.min(half(X * 2.8), v.stack + v.bet, L.max), co = Y - h.bet, qr = Er / R, al = Y >= Math.min(L.max, v.stack + v.bet) - 1e-6; ev += R * Math.max(-a, qr * PB.realize(rua, ip, cls, qr, dr, al) * (P + co + Y - v.bet) - co); }
        return { to: X, ev, F, qc, cont: C + R };
      };
    } else {
      const N = 2600, D = this.sorteia(rv, N, used), end = h.stack <= c || rv.every(r => r.stack === 0), Us = rv.map(() => Float32Array.from({ length: N }, Math.random)); if (!D) { A.eq = 0; A.ev.c = 0; A.bet = X => ({ to: X, ev: 0, F: 0, qc: 0, cont: 0 }); return this.fecha(A, L); }
      const share = (n, inn) => { let k = 1; for (let i = 0; i < rv.length; i++) if (inn[i]) { if (D.s[i][n] > D.h[n]) return 0; if (D.s[i][n] === D.h[n]) k++; } return 1 / k; }, all1 = rv.map(() => 1); let q = 0; for (let n = 0; n < N; n++) q += share(n, all1); A.eq = q / N;
      const rz = PB.realize(rua, ip, cls, A.eq * rv.length * .75, dr, end); A.rz = rz;
      if (c === 0) A.ev.c = A.eq * rz * P;
      else {                                                            // quem ainda fala depois pode desistir
        const late = rv.map(v => !v.done && v.bet < this.cur ? PB.policy({ ...this.ctx(v.i), pot: P + c }) : null); let s = 0; const inn = [];
        for (let n = 0; n < N; n++) { let p = P + c; rv.forEach((v, i) => { inn[i] = 1; if (late[i]) { if (Us[i][n] < late[i].f[D.k[i][n]]) inn[i] = 0; else p += Math.min(this.cur - v.bet, v.stack); } }); s += share(n, inn) * rz * p - c; } A.ev.c = s / N;
      }
      A.bet = X => {
        const a = X - h.bet, pol = rv.map(v => v.stack === 0 ? null : resp(v, X)), all = X >= L.max; let s = 0, F = 0, qc = 0, nc = 0; const inn = [];
        const Z = all ? 1 : Math.min(1.04, PB.realize(rua, ip, cls, .5, dr, false) + .03);
        for (let n = 0; n < N; n++) { let p = P + a, any = 0, rr = 0; rv.forEach((v, i) => { inn[i] = 1; if (!pol[i]) { any = 1; return; } const k = D.k[i][n], u = Us[i][n]; if (u < pol[i].f[k]) inn[i] = 0; else { any = 1; if (!all && u > 1 - pol[i].r[k]) rr = 1; p += Math.min(X - v.bet, v.stack); } });
          if (!any) { F++; s += P; continue; } const g = share(n, inn); nc++; qc += g; s += rr && A.eq * rv.length < 1.1 ? -a : g * Z * p - a; }
        return { to: X, ev: s / N, F: F / N, qc: nc ? qc / nc : 0, cont: 1 - F / N };
      };
    }
    return this.fecha(A, L);
  }
  fecha(A, L) { A.o = this.opcoes().map(X => A.bet(X)); if (A.call) A.ev.f = 0; let b = { a: 'c', ev: A.ev.c }; if (A.call && b.ev < 0) b = { a: 'f', ev: 0 }; for (const o of A.o) if (o.ev > b.ev + .02) b = { a: 'r', ...o }; A.best = b; return A; }
  sorteia(rv, N, used0) {                                               // N distribuições de cartas dos rivais e da mesa
    const T = rv.map(v => { const K = [], cum = []; let t = 0; for (let k = 0; k < NK; k++) if (v.range[k] && !used0[C1[k]] && !used0[C2[k]]) { t += v.range[k]; K.push(k); cum.push(t); } return { K, cum, t }; }); if (T.some(t => !t.K.length)) return null;
    const h = this.seats[0].cards, o = { h: new Int32Array(N), s: rv.map(() => new Int32Array(N)), k: rv.map(() => new Uint16Array(N)) }, used = new Uint8Array(52), bd = this.board.slice(), b0 = bd.length; let n = 0, tr = 0;
    outer: while (n < N && tr++ < N * 60) {
      used.set(used0); const ks = []; for (const s of T) { const x = Math.random() * s.t; let lo = 0, hi = s.K.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (s.cum[m] > x) hi = m; else lo = m + 1; } const k = s.K[lo]; if (used[C1[k]] || used[C2[k]]) continue outer; used[C1[k]] = used[C2[k]] = 1; ks.push(k); }
      for (let d = b0; d < 5; d++) { let c; do c = Math.random() * 52 | 0; while (used[c]); used[c] = 1; bd[d] = c; }
      PK.setBoard(bd, 5); o.h[n] = PK.score(h[0], h[1]); ks.forEach((k, i) => { o.s[i][n] = PK.score(C1[k], C2[k]); o.k[i][n] = k; }); n++;
    }
    return n === N ? o : null;
  }
  /* nota da jogada: perda de EV em relação à melhor opção, na escala do pote */
  nota(A, a, to) {
    const o = a === 'r' ? A.bet(to) : null, ev = a === 'f' ? 0 : a === 'c' ? A.ev.c : o.ev, loss = Math.max(0, A.best.ev - ev), c = A.carta, pot = Math.max(3, A.pot); let g;
    const byLoss = l => l <= Math.max(.12, pot * .03) ? 3 : l <= Math.max(.35, pot * .08) ? 2 : l <= Math.max(1, pot * .2) ? 1 : 0;
    if (c) { if (c.pode.includes(a)) g = 3; else if (c.nome.startsWith('de ab')) { const q = PB.PFO.indexOf(CK[A.kH]) / 169, r = PD.chartFreq(c.o).r; g = a === 'c' ? 1 : Math.abs(q - r) < .09 ? 2 : Math.abs(q - r) < .2 ? 1 : 0; } else g = Math.min(2, byLoss(loss)); }
    else { g = byLoss(loss); if (!g && a !== 'r' && A.best.a === 'r' && A.best.qc < .5) g = 1; }   // deixar de blefar nunca conta como erro grave
    return { a, to, ev, loss: c && g === 3 ? 0 : loss, g, o };
  }
}
const fmt = x => (Math.round(x * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

root.PM = { Mesa, RUAS, ORD, POST, fmt, half };
if (typeof module !== 'undefined') module.exports = root.PM;
})(typeof self !== 'undefined' ? self : globalThis);
