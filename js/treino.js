/* treino.js — perguntas geradas na hora. Cada treino tem novo(filtro) -> parâmetros e monta(parâmetros) -> pergunta,
   então um erro guardado pode ser refeito igual depois. */
(function () {
'use strict';
const { $, qa, nf, pc, esc, rnd, pick, shuf, carta, mini, minis, comCartas, IC, S, salva, anota, taxa, nivel, hook } = window.APP, PK = window.PK, PD = window.PD, PB = window.PB;
const { CL, NC, CLI, GR, C1, C2, CK, NK } = PK, P6 = ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'], P9 = ['UTG', 'UTG+1', 'UTG+2', ...P6], bb = x => nf(x, x % 1 ? 1 : 0);

/* ---------- ajudas ---------- */
const fila = (ps, eu, vi, tv, te) => { const a = ps.indexOf(eu), b = vi ? ps.indexOf(vi) : -1, fim = Math.max(a, b); return `<div class="fila">${ps.map((p, i) => `<div class="${p === eu ? 'eu' : p === vi ? 'vi' : ''}">${p}<small>${p === eu ? te || 'você' : p === vi ? tv : i < fim ? 'fold' : p === 'SB' ? '½' : p === 'BB' ? '1' : '–'}</small></div>`).join('')}</div>`; };
const mao = cs => `<div class="mao">${cs.map(c => carta(c)).join('')}</div>`, board = cs => `<div class="bd">${cs.map(c => carta(c)).join('')}</div>`;
const comboDe = i => { const ks = []; for (let k = 0; k < NK; k++) if (CK[k] === i) ks.push(k); const k = pick(ks); return [C1[k], C2[k]]; };
/* sorteia uma mão, com preferência pela fronteira do range, que é onde se erra */
function perto(o, base) {
  const w = CL.map((_, i) => { if (base && !base[i]) return 0; const r = i / 13 | 0, c = i % 13; let v = 0, n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = r + a, y = c + b; if (x < 0 || y < 0 || x > 12 || y > 12) continue; n++; if ((o[x * 13 + y] > 0) !== (o[i] > 0) || (o[i] && o[x * 13 + y] !== o[i])) v++; } return Math.sqrt(NC[i]) * (.12 + v / n * 1.3 + (o[i] ? .12 : 0)) * (o[i] > 2 ? .5 : 1); });
  let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 169; i++) if ((x -= w[i]) <= 0) return i; return 0;
}
/* range -> texto compacto */
function texto(w, so) {
  const out = [], run = (l, f, top) => { let i = 0; while (i < l.length) { if (!w[CLI[l[i]]]) { i++; continue; } let j = i; while (j + 1 < l.length && w[CLI[l[j + 1]]]) j++; out.push(i === j ? l[i] : i === 0 && top ? l[j] + '+' : l[i] + '-' + l[j]); i = j + 1; } };
  if (!so || so.length === 2) run([...GR].map(r => r + r), 0, true); for (const ty of ['s', 'o']) for (let h = 0; h < 12; h++) if (!so || (so[0] === GR[h] && so[2] === ty)) run([...GR].slice(h + 1).map(r => GR[h] + r + ty), 0, true); return out.join(', ');
}
const NM = { A: 'ases', K: 'reis', Q: 'damas', J: 'valetes', T: 'dez', 9: 'noves', 8: 'oitos', 7: 'setes', 6: 'seis', 5: 'cincos', 4: 'quatros', 3: 'três', 2: 'dois' }, resta = (q, r) => q + (r === '2' || r === '3' ? (q === 1 ? ' carta' : ' cartas') + ' de valor ' + r : ' ' + (q === 1 ? { A: 'ás', K: 'rei', Q: 'dama', J: 'valete', T: 'dez', 9: 'nove', 8: 'oito', 7: 'sete', 6: 'seis', 5: 'cinco', 4: 'quatro' }[r] : NM[r]));
const linha = (o, n) => { const t = texto(o, n), nm = NM[n[0]]; return n.length === 2 ? (t ? `Dos pares, entram ${t}.` : 'Nenhum par entra aqui.') : t ? `Da família ${nm} ${n[2] === 's' ? 'suited' : 'offsuit'}, entram ${t}.` : `Nenhuma mão da família ${nm} ${n[2] === 's' ? 'suited' : 'offsuit'} entra aqui.`; };
const grade = (o, me, leg) => `<div class="gr">${CL.map((n, i) => `<span class="${o[i] ? 'a' + o[i] : ''}${i === me ? ' me' : ''}">${n}</span>`).join('')}</div>${leg}`;
const legenda = (o, r = 'aumenta', c = 'paga') => { const u = new Set(o); return `<p class="leg">${[[1, r], [2, c], [3, r + ' ou ' + c], [4, r + ' ou folda'], [5, c + ' ou folda'], [0, 'folda']].filter(x => u.has(x[0])).map(x => `<span><i class="a${x[0]}"></i>${x[1]}</span>`).join('')}</p>`; };
const nums = (certo, erradas, f) => { const l = [certo]; for (const x of shuf(erradas)) if (l.length < 4 && x > 0 && !l.some(y => f(y) === f(x))) l.push(x); return l.sort((a, b) => a - b).map(x => ({ k: x === certo ? 'ok' : 'n' + x, t: f(x) })); };
const COD = [['f'], ['r'], ['c'], ['r', 'c'], ['r', 'f'], ['c', 'f']];
const G = {};

/* ---------- pré-flop ---------- */
G.abrir = {
  n: 'Abrir por posição', d: 'Aumentar ou foldar quando ninguém entrou', g: 'Pré-flop', cap: 'preflop',
  novo(f) { const m = f && f.m ? f.m : Math.random() < .25 ? 9 : 6, p = f && f.p ? f.p : pick(Object.keys(PD.RFI[m])), o = PD.chart(PD.RFI[m][p]); return { m, p, h: comboDe(perto(o)) }; },
  monta({ m, p, h }) {
    const o = PD.chart(PD.RFI[m][p]), i = PK.classOf(...h), n = CL[i], c = o[i], fr = PD.chartFreq(o).r;
    return { vis: fila(m === 9 ? P9 : P6, p) + mao(h), perg: p === 'SB' ? 'Todos foldaram até você no small blind. E agora?' : `Todos foldaram até você, no ${p}. E agora?`, linha: 1, ops: [{ k: 'r', t: 'Aumentar' }, { k: 'f', t: 'Foldar' }], certo: COD[c], q: `${n} no ${p}`,
      exp: `<p>${c === 4 ? `<strong>${n}</strong> é mão de fronteira no ${p}: abrir ou foldar dá quase no mesmo.` : c ? `<strong>${n}</strong> abre no ${p}.` : `<strong>${n}</strong> fica fora no ${p}.`} ${linha(o, n)}</p><p>No total, o ${p} abre ${pc(fr)} das mãos${m === 9 ? ' em mesa cheia' : ''}.</p>`, extra: grade(o, i, legenda(o)) };
  }
};
G.defender = {
  n: 'Defender contra open', d: '3-bet, call ou fold depois de um aumento', g: 'Pré-flop', cap: 'preflop',
  novo(f) { const e = f && f.e ? f.e : pick(['HJ', 'CO', 'BTN', 'BTN', 'SB', 'SB', 'BB', 'BB', 'BB']), a = f && f.a ? f.a : pick(Object.keys(PD.VS_OPEN[e])); return { e, a, h: comboDe(perto(PD.chart(PD.VS_OPEN[e][a]))) }; },
  monta({ e, a, h }) {
    const o = PD.chart(PD.VS_OPEN[e][a]), i = PK.classOf(...h), n = CL[i], c = o[i], v = PD.raiseW(PD.chart(PD.RFI[6][a])), eq = PD.preEq(i, v), fr = PD.chartFreq(o), sz = PD.OPENS[a], ax = n[0] === 'A' && n[2] === 's' && '5432'.includes(n[1]);
    let pq = c === 0 ? (e === 'BB' ? `Tem ${pc(eq, 0)} de equity bruta contra quem abre do ${a}, mas joga mal fora de posição e não realiza tudo isso.` : `Com ${pc(eq, 0)} de equity contra o range do ${a}${e === 'SB' ? ' e fora de posição em todas as ruas' : ' e gente ainda para falar'}, não compensa.`)
      : ax && c !== 2 ? 'O ás tira combos de AA e AK do rival, e a mão faz nut flush e sequência quando é paga.' : c === 1 ? `Está à frente do que o ${a} continua jogando: ${pc(eq, 0)} contra o range inteiro dele.` : c === 2 || c === 5 ? (e === 'BB' ? `Você fecha a ação e paga ${bb(sz - 1)} para um pote final de ${bb(a === 'SB' ? 2 * sz : 2 * sz + .5)}. Com ${pc(eq, 0)} de equity bruta, dá para ver o flop.` : `Joga bem depois do flop, e em posição rende mais pagando do que inflando o pote.`) : 'Forte o bastante para aumentar, mas também funciona pagando.';
    if (e === 'SB' && c === 0) pq += ' Do small blind, o plano é 3-bet ou fold.';
    return { vis: fila(P6, e, a, 'abre ' + bb(sz)) + mao(h), perg: `O ${a} abriu para ${bb(sz)} BB e a ação está em você, no ${e}.`, linha: 1, ops: [{ k: 'r', t: '3-bet' }, { k: 'c', t: 'Pagar' }, { k: 'f', t: 'Foldar' }], certo: COD[c], q: `${n} no ${e} contra ${a}`,
      exp: `<p><strong>${n}</strong>: ${['folda', '3-bet', 'paga', '3-bet ou call, tanto faz', '3-bet ou fold, tanto faz', 'call ou fold, tanto faz'][c]}. ${pq}</p><p>Nesta situação: 3-bet com ${pc(fr.r)}, call com ${pc(fr.c)} e fold com o resto.</p>`, extra: grade(o, i, legenda(o, '3-bet', 'paga')) };
  }
};
G.tresbet = {
  n: 'Reagir a 3-bet', d: 'Você abriu e levou um re-raise', g: 'Pré-flop', cap: 'preflop',
  novo(f) { const k = f && f.k ? f.k : pick(Object.keys(PD.VS_3BET)); return { k, h: comboDe(perto(PD.chart(PD.VS_3BET[k]), PD.raiseW(PD.chart(PD.RFI[6][k.split(' ')[0]])))) }; },
  monta({ k, h }) {
    const c0 = PD.VS_3BET[k], o = PD.chart(c0), i = PK.classOf(...h), n = CL[i], c = o[i], eu = k.split(' ')[0], vi = k.endsWith('blinds') ? 'BB' : k.split(' x ')[1], sz = c0.ip ? 10.5 : eu === 'SB' ? 9.5 : 7.5, w = PD.raiseW(PD.chart(PD.RFI[6][eu])); let t = 0, a = 0, b = 0; for (let j = 0; j < 169; j++) { const x = w[j] * NC[j]; t += x; a += x * PD.PR[o[j]]; b += x * PD.PC[o[j]]; }
    const oo = Uint8Array.from(o, (x, j) => w[j] ? x : 0), pq = c === 0 ? (c0.ip ? 'Mesmo em posição, falta força ou jogabilidade contra um range de 3-bet.' : 'Fora de posição e com o pote inflado, esta mão realiza pouco da equity.') : c === 1 && /^A[2-5]s/.test(n) ? 'Bom blefe de 4-bet: bloqueia AA e AK e larga fácil se vier all-in.' : c === 1 ? 'Forte demais para só pagar: 4-bet por valor.' : c === 2 || c === 5 ? 'Boa para ver o flop, sem força para inflar mais.' : 'Fica entre valor e blefe: misturar é o ideal.';
    return { vis: fila(P6, eu, vi, '3-bet ' + bb(sz), 'abriu ' + bb(PD.OPENS[eu])) + mao(h), perg: `Você abriu do ${eu} e o ${k.endsWith('blinds') ? 'BB' : vi} deu 3-bet para ${bb(sz)} BB.`, linha: 1, ops: [{ k: 'r', t: '4-bet' }, { k: 'c', t: 'Pagar' }, { k: 'f', t: 'Foldar' }], certo: COD[c], q: `${n}, ${c0.t}`,
      exp: `<p><strong>${n}</strong>: ${['folda', '4-bet', 'paga', '4-bet ou call, tanto faz', '4-bet ou fold, tanto faz', 'call ou fold, tanto faz'][c]}. ${pq}</p><p>Do que o ${eu} abriu: 4-bet com ${pc(a / t, 0)}, call com ${pc(b / t, 0)} e fold com ${pc(1 - (a + b) / t, 0)}.</p>`, extra: grade(oo, i, legenda(oo, '4-bet', 'paga')) };
  }
};
G.push = {
  n: 'Push/fold', d: 'Stack curto, all-in ou fold, no equilíbrio de Nash', g: 'Torneio', cap: 'torneios',
  novo() { for (;;) { const a = pick(['n', 'a']), m = pick(['p', 'c']), s = pick([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20]), i = perto(Uint8Array.from(PD.NASH[a][m], x => x >= s ? 1 : 0)), l = PD.NASH[a][m][i]; if (Math.abs(l - s) >= 1 || (l > 20 && s <= 20)) return { a, m, s, h: comboDe(i) }; } },
  monta({ a, m, s, h }) {
    const T = PD.NASH[a][m], i = PK.classOf(...h), n = CL[i], ok = T[i] >= s, l = T[i] > 20 ? '20 BB ou mais' : nf(T[i], 1) + ' BB', o = Uint8Array.from(T, x => x >= s ? 1 : 0); let c = 0; o.forEach((x, j) => { if (x) c += NC[j]; });
    return { vis: `<p class="rot">${s} BB efetivos, ${a === 'a' ? 'com BB ante' : 'sem ante'}</p>` + fila(P6, m === 'p' ? 'SB' : 'BB', m === 'p' ? null : 'SB', 'all-in') + mao(h), perg: m === 'p' ? 'Folda até você no small blind. All-in ou fold?' : 'O small blind foi all-in. Você, no big blind, paga?', linha: 1, ops: [{ k: 'r', t: m === 'p' ? 'All-in' : 'Pagar' }, { k: 'f', t: 'Foldar' }], certo: [ok ? 'r' : 'f'], q: `${n} com ${s} BB (${m === 'p' ? 'push' : 'call'})`,
      exp: `<p><strong>${n}</strong> ${m === 'p' ? 'vai all-in' : 'paga'} até ${l} ${a === 'a' ? 'com BB ante' : 'sem ante'}. Com ${s} BB, ${ok ? 'entra' : 'fica fora'}.</p><p>Com esse stack, ${m === 'p' ? 'o SB empurra' : 'o BB paga com'} ${pc(c / NK)} das mãos. Conta em fichas, sem ICM.</p>`, extra: grade(o, i, `<p class="leg"><span><i class="a1"></i>${m === 'p' ? 'all-in' : 'paga'}</span><span><i></i>folda</span></p>`) };
  }
};

/* ---------- matemática ---------- */
const FR = [[.25, 'um quarto do pote'], [1 / 3, 'um terço do pote'], [.5, 'meio pote'], [2 / 3, 'dois terços do pote'], [.75, 'três quartos do pote'], [1, 'o pote'], [1.5, 'uma vez e meia o pote'], [2, 'duas vezes o pote']];
G.odds = {
  n: 'Odds e MDF', d: 'Quanto precisa para pagar, blefar e defender', g: 'Matemática', cap: 'matematica',
  novo() { const t = pick(['need', 'need', 'mdf', 'alpha', 'draw', 'draw', 'ev']), f = pick(FR), P = pick([12, 24, 30, 36, 48, 60, 90, 120, 180, 240]), B = Math.round(P * f[0]); if (t === 'draw') { const d = pick([['um flush draw', 9], ['uma sequência aberta', 8], ['um gutshot', 4], ['flush draw e gutshot', 12], ['flush draw e sequência aberta', 15]]); return { t, P, B, d }; } if (t === 'ev') return { t, P, B, e: pick([20, 25, 30, 35, 40, 45, 60]) }; return { t, P, B }; },
  monta({ t, P, B, d, e }) {
    const need = B / (P + 2 * B), mdf = P / (P + B), al = 1 - mdf, f = x => pc(x, 0), pot = `<p class="rot">Pote ${P}, aposta ${B}</p><div class="nums" style="margin:0;justify-content:center"><div><b>${P}</b><span style="color:var(--onfm)">no pote</span></div><div><b>${B}</b><span style="color:var(--onfm)">aposta</span></div></div>`;
    if (t === 'need') return { vis: pot, perg: `O rival aposta ${B} num pote de ${P}. Quanta equity você precisa para pagar?`, linha: 1, ops: nums(need, [al, mdf, need + .08, need - .07, need / 2, B / P * .5, need + .14], f), certo: ['ok'], q: `Equity para pagar ${B} em ${P}`, exp: `<p>Você paga ${B} para um pote final de ${P + 2 * B}: ${B} ÷ ${P + 2 * B} = <strong>${pc(need)}</strong>.</p>` };
    if (t === 'mdf') return { vis: pot, perg: `O rival aposta ${B} num pote de ${P}. Que parte do seu range precisa continuar para que um blefe qualquer dele não lucre?`, linha: 1, ops: nums(mdf, [al, need, mdf - .12, mdf + .1, 1 - need, mdf - .2], f), certo: ['ok'], q: `MDF de ${B} em ${P}`, exp: `<p>MDF = pote ÷ (pote + aposta) = ${P} ÷ ${P + B} = <strong>${pc(mdf)}</strong>. Contra quem blefa pouco, dá para foldar mais.</p>` };
    if (t === 'alpha') return { vis: pot, perg: `Você blefa ${B} num pote de ${P}, sem nenhuma chance se for pago. Quantas vezes o rival precisa foldar para empatar?`, linha: 1, ops: nums(al, [mdf, need, al + .1, al - .1, al + .18, al / 2], f), certo: ['ok'], q: `Alpha de ${B} em ${P}`, exp: `<p>Aposta ÷ (pote + aposta) = ${B} ÷ ${P + B} = <strong>${pc(al)}</strong>. Acima disso, o blefe lucra.</p>` };
    if (t === 'ev') { const v = e / 100 * (P + B) - (1 - e / 100) * B, g = x => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x), 1), l = [v]; for (const x of [e / 100 * P - (1 - e / 100) * B, -v, e / 100 * (P + 2 * B), v + B / 2, v - B / 2, v + B]) if (l.length < 4 && !l.some(y => g(y) === g(x))) l.push(x); return { vis: pot, perg: `Aposta de ${B} num pote de ${P}, e você tem ${e}% de equity. Quanto vale pagar, em média?`, linha: 1, ops: l.sort((a, b) => a - b).map(x => ({ k: x === v ? 'ok' : 'n' + x, t: g(x) })), certo: ['ok'], q: `EV do call: ${B} em ${P} com ${e}%`, exp: `<p>Ganha ${P + B} em ${e}% das vezes e perde ${B} em ${100 - e}%: ${nf(e / 100, 2)} × ${P + B} − ${nf(1 - e / 100, 2)} × ${B} = <strong>${g(v)}</strong>.</p>` }; }
    const eq = d[1] / 46, ok = eq > need; return { vis: pot + `<p class="rot">Turn, ${d[0]}: ${d[1]} outs</p>`, perg: `Turn, e falta uma carta. Você tem ${d[0]} e o rival vai all-in de ${B} num pote de ${P}. Pagar?`, linha: 1, ops: [{ k: 'c', t: 'Pagar' }, { k: 'f', t: 'Foldar' }], certo: [ok ? 'c' : 'f'], q: `${d[1]} outs no turn por ${B} em ${P}`, exp: `<p>${d[1]} outs em 46 cartas: ${pc(eq)} (atalho: ${d[1]} × 2 = ${d[1] * 2}%). O preço pede ${pc(need)}. ${ok ? '<strong>Pagar lucra.</strong>' : '<strong>Fold.</strong> Contra all-in não existem implied odds.'}</p>` };
  }
};
const distribui = n => shuf([...Array(52).keys()]).slice(0, n), ord = a => a.slice().sort((x, y) => y - x);
function outsDe(h, v, b) { const u = new Set([...h, ...v, ...b]), g = [], t = []; for (let c = 0; c < 52; c++) if (!u.has(c)) { const m = [...b, c]; PK.setBoard(m, m.length); const x = PK.score(...h), y = PK.score(...v); if (x > y) g.push(c); else if (x === y) t.push(c); } return { g, t }; }
G.outs = {
  n: 'Contar outs', d: 'Que cartas viram o jogo a seu favor', g: 'Matemática', cap: 'matematica',
  novo() { const alvo = pick([[2, 3], [4, 5], [6, 7], [8, 8], [9, 9], [10, 13], [14, 18]]); let z = null; for (let i = 0; i < 9000; i++) { const d = distribui(8), h = ord(d.slice(0, 2)), v = ord(d.slice(2, 4)), b = d.slice(4); PK.setBoard(b, 4); const x = PK.score(...h), y = PK.score(...v); if (x >= y || (y >> 24) < 1) continue; const o = outsDe(h, v, b); if (o.t.length || o.g.length < 2) continue; z = z || { h, v, b }; if (o.g.length >= alvo[0] && o.g.length <= alvo[1]) return { h, v, b }; } return z || G.outs.novo(); },
  monta({ h, v, b }) {
    const o = outsDe(h, v, b).g, n = o.length; PK.setBoard(b, 4); const a = PK.describe(PK.score(...h)), z = PK.describe(PK.score(...v));
    return { vis: `${board(b)}<div class="lados"><div>${mao(h)}<span class="rot">Você</span></div><div>${mao(v)}<span class="rot">Rival</span></div></div>`, perg: 'Falta o river. Quantas cartas dão o pote a você?', linha: 1, ops: nums(n, [n - 1, n + 1, n - 2, n + 2, n + 3, n - 3, n + 4, 4, 9, 8].filter(x => x > 0), x => String(x)), certo: ['ok'], q: `Outs de ${h.map(PK.cname).join('')} em ${b.map(PK.cname).join(' ')}`,
      exp: `<p>Hoje você tem ${a} contra ${z}. ${n === 1 ? 'A carta que vira' : 'As cartas que viram'}: ${minis(ord(o))}</p><p>${n} em 44 cartas possíveis = <strong>${pc(n / 44)}</strong>. Na mesa, sem ver a mão dele, a conta seria sobre 46.</p>` };
  }
};
function porque(a, b) {
  const x = CL[a], y = CL[b], g = n => [GR.indexOf(n[0]), GR.indexOf(n[1])], [a1, a2] = g(x), [b1, b2] = g(y), p = x.length === 2, q = y.length === 2;
  if (p && q) return 'Par maior contra par menor: perto de 80%.'; if (p || q) { const [P, A, B, s] = p ? [a1, b1, b2, 'o par'] : [b1, a1, a2, 'o par']; if (A === P || B === P) return 'Par contra mão que tem uma das cartas dele: ' + s + ' é muito favorito, perto de 90% se a outra for menor.'; if (A < P && B < P) return 'Par contra duas cartas maiores: a "moeda", com o par em 52% a 57%.'; if (A < P) return 'Par contra uma carta maior e uma menor: perto de 70% para o par.'; return 'Par contra duas cartas menores: perto de 80% para o par.'; }
  if (a1 === b1 || a2 === b2 || a1 === b2 || a2 === b1) return a1 === b1 && a2 === b2 ? 'Mesma mão: só o naipe desempata.' : 'Uma carta em comum: quem tem a outra maior domina, com 65% a 75%.'; const hi = a1 < b1 ? [a1, a2, b1, b2] : [b1, b2, a1, a2]; return hi[1] < hi[2] ? 'Duas cartas maiores contra duas menores: 58% a 65%.' : 'Cartas intercaladas: a mais alta leva 55% a 63%.';
}
G.equity = {
  n: 'Estimar equity', d: 'Sua chance num all-in, de cabeça', g: 'Matemática', cap: 'matematica',
  novo() { if (Math.random() < .5) { const top = PB.PFO.slice(0, 90); let a, b; do { a = pick(top); b = pick(top); } while (a === b); return { a: comboDe(a), b: comboDe(b) }; } for (;;) { const d = distribui(7), a = ord(d.slice(0, 2)), b = ord(d.slice(2, 4)), f = d.slice(4), e = PK.hands([a, b], f).eq[0]; if (e > .12 && e < .9 && PB.PFO.indexOf(PK.classOf(...a)) < 110 && PB.PFO.indexOf(PK.classOf(...b)) < 110) return { a, b, f }; } },
  monta({ a, b, f }) {
    let e, x; if (!f && a.some(c => b.includes(c))) { b = b.map(c => a.includes(c) ? (c & ~3) | (c + 1 & 3) : c); }
    if (f) { e = PK.hands([a, b], f).eq[0]; PK.setBoard(f, 3); const s = PK.score(...a), t = PK.score(...b), at = s < t, o = at ? outsDe(a, b, f) : outsDe(b, a, f), n = o.g.length; x = `${at ? 'Você está atrás' : 'Você está na frente'} (${PK.describe(s)} contra ${PK.describe(t)}). ${at ? 'Você' : 'O rival'} tem ${n} ${n === 1 ? 'carta' : 'cartas'} que viram o jogo no turn${n > 1 ? `: pelo atalho, ${n} × 4 = ${Math.min(99, n > 8 ? 4 * n - (n - 8) : 4 * n)}% até o river` : ''}.`; }
    else { e = PD.E[PK.classOf(...a) * 169 + PK.classOf(...b)]; x = porque(PK.classOf(...a), PK.classOf(...b)); }
    const v = Math.round(e * 100), l = [v]; for (const d of shuf([-39, -27, -15, 14, 26, 38, -50, 50])) if (l.length < 4 && v + d > 3 && v + d < 98 && l.every(y => Math.abs(y - v - d) > 10)) l.push(v + d);
    return { vis: `${f ? board(f) : '<p class="rot">All-in no pré-flop</p>'}<div class="lados"><div>${mao(a)}<span class="rot">Você</span></div><div>${mao(b)}<span class="rot">Rival</span></div></div>`, perg: f ? 'All-in no flop. Qual é a sua equity, mais ou menos?' : 'Qual é a sua equity, mais ou menos?', linha: 1, ops: l.sort((p, q) => p - q).map(y => ({ k: y === v ? 'ok' : 'n' + y, t: y + '%' })), certo: ['ok'], q: `${a.map(PK.cname).join('')} contra ${b.map(PK.cname).join('')}${f ? ' em ' + f.map(PK.cname).join(' ') : ''}`, exp: `<p><strong>${pc(e)}</strong>. ${x}</p>` };
  }
};
G.combos = {
  n: 'Contar combos', d: 'Quantas formas o rival tem de segurar uma mão', g: 'Matemática', cap: 'matematica',
  novo() { const d = distribui(5), h = ord(d.slice(0, 2)), b = d.slice(2), rs = [...h, ...b].map(c => c >> 2), r = pick(rs), t = pick(['par', 'mao', 'mao', 'suited']); if (t === 'par') return { h, b, n: PK.RK[Math.random() < .75 ? r : rnd(13)].repeat(2) }; let o; do o = Math.random() < .5 ? pick(rs) : 12 - rnd(6); while (o === r); const a = Math.max(o, r), z = Math.min(o, r); return { h, b, n: PK.RK[a] + PK.RK[z] + (t === 'suited' ? 's' : '') }; },
  monta({ h, b, n }) {
    const u = new Set([...h, ...b]), cls = n.length === 3 || n[0] === n[1] ? [CLI[n]] : [CLI[n + 's'], CLI[n + 'o']]; let q = 0; for (let k = 0; k < NK; k++) if (cls.includes(CK[k]) && !u.has(C1[k]) && !u.has(C2[k])) q++;
    const L = r => [0, 1, 2, 3].filter(s => !u.has(PK.RK.indexOf(r) * 4 + s)).length, a = L(n[0]), z = L(n[1]); const f = q > 0 ? [q + 1, q + 2, q + 3, q - 1, q - 2, q - 3, q + 4, 16, 6, 12].filter(x => x > 0) : [1, 2, 3, 4];
    const l = [q]; for (const x of shuf(f)) if (l.length < 4 && !l.includes(x)) l.push(x);
    return { vis: `${board(b)}<div class="lados"><div>${mao(h)}<span class="rot">Você</span></div></div>`, perg: `Quantos combos de ${n}${n.length === 2 && n[0] !== n[1] ? ' (suited e offsuit)' : ''} o rival pode ter?`, linha: 1, ops: l.sort((x, y) => x - y).map(x => ({ k: x === q ? 'ok' : 'n' + x, t: String(x) })), certo: ['ok'], q: `Combos de ${n} em ${b.map(PK.cname).join(' ')}`,
      exp: `<p>${n[0] === n[1] ? `${a === 1 ? 'Resta' : 'Restam'} ${resta(a, n[0])} no baralho: ${a} × ${Math.max(0, a - 1)} ÷ 2 = <strong>${q}</strong>.` : n.length === 3 ? `Só valem os naipes em que as duas cartas ainda existem: <strong>${q}</strong> de 4.` : `Restam ${resta(a, n[0])} e ${resta(z, n[1])}: ${a} × ${z} = <strong>${q}</strong>.`} Cada carta sua ou da mesa que ele não pode ter reduz a conta: isso é um blocker.</p>` };
  }
};

/* ---------- leitura da mesa ---------- */
G.ganha = {
  n: 'Quem ganha o pote', d: 'Ler o showdown sem hesitar, kicker incluído', g: 'Leitura da mesa', cap: 'ranking',
  novo() { const tie = Math.random() < .16; for (let t = 0; t < 6000; t++) { const d = distribui(11), b = d.slice(0, 5), hs = [ord(d.slice(5, 7)), ord(d.slice(7, 9)), ord(d.slice(9))]; PK.setBoard(b, 5); const s = hs.map(h => PK.score(...h)), o = s.slice().sort((x, y) => y - x); if (tie ? o[0] === o[1] && (o[0] >> 24) > 0 : o[0] > o[1] && (o[0] >> 24) === (o[1] >> 24) && (o[0] >> 24) > 0) return { b, hs }; } return G.ganha.novo(); },
  monta({ b, hs }) {
    PK.setBoard(b, 5); const s = hs.map(h => PK.score(...h)), mx = Math.max(...s), g = s.map((x, i) => x === mx ? i : -1).filter(i => i >= 0), N = ['Ana', 'Beto', 'Caio'];
    return { vis: `${board(b)}<div class="lados">${hs.map((h, i) => `<div>${mao(h)}<span class="rot">${N[i]}</span></div>`).join('')}</div>`, perg: 'Showdown. Quem leva o pote?', linha: 1, nomes: 1, ops: [...N.map((n, i) => ({ k: 'j' + i, t: n })), { k: 'd', t: 'Divide' }], certo: [g.length > 1 ? 'd' : 'j' + g[0]], q: `Showdown em ${b.map(PK.cname).join(' ')}`,
      exp: `<p>${N.map((n, i) => `<strong>${n}</strong>: ${PK.describeK(s[i])}`).join('<br>')}</p><p>${g.length > 1 ? `${g.map(i => N[i]).join(' e ')} jogam as mesmas cinco cartas e dividem.` : s.filter(x => (x >> 24) === (mx >> 24)).length > 1 && s.filter(x => PK.describe(x) === PK.describe(mx)).length > 1 ? 'A mão é igual, e o kicker decide.' : `${N[g[0]]} tem a melhor mão de cinco cartas.`}</p>` };
  }
};
G.nuts = {
  n: 'Achar o nuts', d: 'A melhor mão possível em cada mesa', g: 'Leitura da mesa', cap: 'ranking',
  novo() { const b = distribui(pick([3, 4, 5, 5])), n = b.length; PK.setBoard(b, n); const L = []; for (let k = 0; k < NK; k++) if (!b.includes(C1[k]) && !b.includes(C2[k])) L.push([PK.score(C1[k], C2[k]), k]); L.sort((x, y) => y[0] - x[0]); const lv = [...new Set(L.map(x => x[0]))]; if (lv.length < 8) return G.nuts.novo(); const de = s => pick(L.filter(x => x[0] === s))[1], ks = [de(lv[0])], us = new Set([C1[ks[0]], C2[ks[0]]]); for (const j of [1, 2 + rnd(2), 4 + rnd(4)]) { for (let t = 0; t < 20; t++) { const k = de(lv[Math.min(lv.length - 1, j + (t > 12 ? t - 12 : 0))]); if (!ks.includes(k)) { ks.push(k); break; } } } return { b, o: shuf(ks.map(k => [C1[k], C2[k]])) }; },
  monta({ b, o }) {
    PK.setBoard(b, b.length); const s = o.map(h => PK.score(...h)), mx = Math.max(...s), i = s.indexOf(mx);
    return { vis: board(b), perg: `Qual destas mãos é o nuts ${b.length === 3 ? 'no flop' : b.length === 4 ? 'no turn' : 'no river'}?`, ops: o.map((h, j) => ({ k: 'h' + j, t: h.map(c => carta(c)).join('') })), certo: ['h' + i], par: 1, q: `Nuts em ${b.map(PK.cname).join(' ')}`,
      exp: `<p>O nuts é <strong>${PK.describeK(mx)}</strong> com ${minis(o[i])}.</p><p>${o.map((h, j) => j === i ? '' : `${minis(h)} faz ${PK.describeK(s[j])}`).filter(Boolean).join('<br>')}</p>` };
  }
};
const rBTN = PK.toCombos(PD.raiseW(PD.chart(PD.RFI[6].BTN))), rBB = PK.toCombos(PD.callW(PD.chart(PD.VS_OPEN.BB.BTN)));
const topo = (w, b) => { const T = PB.strength(b); let a = 0, s = 0; for (const k of T.ks) { s += w[k]; if (T.hs[k] >= .95) a += w[k]; } return a / s; };
G.flop = {
  n: 'De quem é o flop', d: 'Quem tem mais mãos fortes, BTN ou BB', g: 'Leitura da mesa', cap: 'posflop',
  novo() { const q = Math.random() < .5 ? 1 : -1; let z; for (let t = 0; t < 60; t++) { const b = ord(distribui(3)), d = topo(rBTN, b) - topo(rBB, b); if (Math.abs(d) < .012) continue; z = b; if (d * q > 0) return { b }; } return { b: z || PK.cards('7h 6h 5c') }; },
  monta({ b }) {
    const x = topo(rBTN, b), y = topo(rBB, b), k = [PK.breakdown(rBTN, b), PK.breakdown(rBB, b)], f = i => k[i][0] + k[i][1] + k[i][2];
    return { vis: fila(P6, 'BB', 'BTN', 'abre 2,5', 'paga') + board(b), perg: 'O BTN abriu e o BB pagou. Quem tem mais mãos no topo deste flop?', linha: 1, nomes: 1, ops: [{ k: 'a', t: 'BTN' }, { k: 'b', t: 'BB' }], certo: [x > y ? 'a' : 'b'], q: `Dono do flop ${b.map(PK.cname).join(' ')}`,
      exp: `<p>Entre os 5% de mãos mais fortes possíveis aqui: <strong>BTN com ${pc(x)}</strong> do range dele, <strong>BB com ${pc(y)}</strong>. Dois pares ou melhor: BTN ${pc(f(0))}, BB ${pc(f(1))}.</p><p>${x > y ? 'O BTN pode apostar com frequência.' : 'O BTN deve dar mais mesa, e o BB pode dar mais check-raise.'} Conta feita com os ranges deste guia.</p>` };
  }
};

/* ---------- torneio ---------- */
G.icm = {
  n: 'Pagar ou foldar na bolha', d: 'O preço do all-in quando o prêmio pesa', g: 'Torneio', cap: 'torneios',
  novo() { for (;;) { const n = pick([4, 5, 6]), pay = { 4: [50, 30, 20], 5: [40, 30, 20, 10], 6: [36, 26, 18, 12, 8] }[n], st = Array.from({ length: n }, () => pick([8, 10, 12, 15, 18, 20, 25, 30, 35, 40, 50, 60])), h = 0, v = 1 + rnd(n - 1), r = PK.icmAllin(st, pay, h, v); if (!(r.need > .5 && r.need < .84)) continue; const d = pick([-9, -7, -5, 4, 6, 8]) / 100, e = Math.round((r.need + d) * 100) / 100; if (e < .45 || e > .9 || Math.abs(e - r.need) < .03 || (e < .5 && Math.random() < .8)) continue; return { st, pay, v, e }; } },
  monta({ st, pay, v, e }) {
    const r = PK.icmAllin(st, pay, 0, v), ok = e > r.need, mx = Math.max(...st);
    return { vis: `<p class="rot">Bolha: ${st.length} jogadores, ${pay.length} pagos (${pay.join('/')})</p><div style="display:grid;gap:5px;width:100%;max-width:400px">${st.map((x, i) => `<div style="display:grid;grid-template-columns:5.4em 1fr 3.8em;gap:10px;align-items:center;font-size:15px;font-weight:650"><span>${i === 0 ? 'Você' : i === v ? 'All-in' : 'Rival ' + i}</span><i style="display:block;height:13px;border-radius:0 4px 4px 0;width:${100 * x / mx}%;background:${i === 0 ? 'var(--sky)' : i === v ? '#fff' : '#ffffff4d'}"></i><span style="text-align:right">${x} BB</span></div>`).join('')}</div>`,
      perg: `O jogador de ${st[v]} BB vai all-in. Contra o range dele, você tem ${pc(e, 0)} de equity. Pagar?`, linha: 1, ops: [{ k: 'c', t: 'Pagar' }, { k: 'f', t: 'Foldar' }], certo: [ok ? 'c' : 'f'], q: `ICM: ${st.join('/')} com ${pc(e, 0)}`,
      exp: `<p>Em fichas bastariam 50%. Pelo ICM você precisa de <strong>${pc(r.need)}</strong> (bubble factor ${nf(r.bf, 2)}). Com ${pc(e, 0)}, ${ok ? 'o call lucra' : 'é fold, mesmo sendo favorito'}.</p><p>Seu stack vale ${nf(r.fold, 1)}% do prêmio. Ganhando, ${nf(r.win, 1)}%; perdendo, ${nf(r.lose, 1)}%. Blinds e antes ficaram fora da conta.</p>` };
  }
};
G.teoria = {
  n: 'Teoria', d: `${window.TEORIA.length} perguntas de conceito, dos perfis ao jogo mental`, g: 'Leitura da mesa', cap: 'gto',
  novo() { const v = S.f._teo || (S.f._teo = []); let i; do i = rnd(window.TEORIA.length); while (v.includes(i)); v.push(i); while (v.length > window.TEORIA.length * .6) v.shift(); const q = window.TEORIA[i]; return { i, o: q[1].some(x => /^[±<]?\d/.test(x) || /\d/.test(x)) ? [0, 1, 2, 3] : shuf([0, 1, 2, 3]) }; },
  monta({ i, o }) { const q = window.TEORIA[i]; return { vis: '', perg: comCartas(q[0]), ops: o.map(j => ({ k: 'o' + j, t: comCartas(q[1][j]) })), certo: ['o' + q[2]], q: q[0], exp: `<p>${comCartas(q[3])}</p>`, cap: q[4] }; }
};
for (const k in G) G[k].id = k;
const LISTA = ['abrir', 'defender', 'tresbet', 'odds', 'outs', 'equity', 'combos', 'ganha', 'nuts', 'flop', 'teoria', 'push', 'icm'].map(k => G[k]);

/* ---------- sessão ---------- */
let Z = null, espera = null;
const peso = id => { const t = taxa(id); return t ? .35 + (1 - t.r) * 2.2 + (t.n < 15 ? .7 : 0) : 1.6; };
function sorteia() { if (Z.fila.length) return Z.fila.shift(); let id = Z.id; if (id === 'misto') { let x = Math.random(), w = LISTA.map(g => g.id === Z.ult ? 0 : peso(g.id)); x *= w.reduce((a, b) => a + b, 0); id = LISTA.find((g, i) => (x -= w[i]) <= 0).id; } Z.ult = id; return { s: id, p: G[id].novo(Z.f) }; }
function abre(id, f) { espera = { id, f }; if (location.hash.slice(1) !== 'treino') location.hash = 'treino'; else inicia(); }
function inicia() { const { id, f } = espera; espera = null; const m = id === 'erros' ? shuf(S.prog.miss).slice(0, 10) : []; if (id === 'erros' && !m.length) return; Z = { id, f, n: id === 'erros' ? m.length : +(S.f._tn || 10), i: 0, r: [], fila: m.map(x => ({ s: x.s, p: x.p })), er: [], t: Date.now(), ult: '' }; $('tr-home').hidden = true; $('sess').hidden = false; document.documentElement.classList.add('foco'); hook.sai = fecha; proxima(); }
function fecha() { Z = null; $('sess').hidden = true; $('sess').innerHTML = ''; $('tr-home').hidden = false; document.documentElement.classList.remove('foco'); home(); }
const barra = () => `<div class="sbar"><button type="button" class="ib" data-sair aria-label="Sair do treino"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="pts" aria-hidden="true">${Array.from({ length: Z.n }, (_, i) => `<i class="${i < Z.r.length ? (Z.r[i].ok ? 'ok' : 'no') : i === Z.i ? 'at' : ''}"></i>`).join('')}</div><small>${Math.min(Z.n, Z.i + 1)} de ${Z.n}</small></div>`;
function proxima() {
  if (Z.i >= Z.n) return resumo(); const c = sorteia(); Z.c = c; const q = Z.q = G[c.s].monta(c.p); Z.feito = false;
  $('sess').innerHTML = `<div class="sess"><div class="felt">${barra()}${q.vis ? `<div class="vis">${q.vis}</div>` : '<div style="height:14px"></div>'}</div><div class="perg"><h2>${q.perg}</h2><div class="ops ${q.linha ? 'l' : ''}" style="${q.par ? 'grid-template-columns:1fr 1fr' : '--n:' + (q.ops.length === 4 && q.ops.some(o => o.t.length > 6) ? 2 : q.ops.length)}">${q.ops.map((o, i) => `<button type="button" class="op" data-k="${o.k}" data-i="${i + 1}">${o.t}</button>`).join('')}</div><div id="vd" aria-live="polite"></div><div class="prox" id="px" hidden><button type="button" class="b" data-prox>${Z.i + 1 >= Z.n ? 'Ver resultado' : 'Próxima'}</button></div></div></div>`; scrollTo(0, 0);
}
function responde(k) {
  if (!Z || Z.feito) return; Z.feito = true; const q = Z.q, ok = q.certo.includes(k), { s, p } = Z.c, ch = JSON.stringify([s, p]); Z.r.push({ s, ok }); anota(s, ok);
  const j = S.prog.miss.findIndex(m => JSON.stringify([m.s, m.p]) === ch); if (ok) { if (j >= 0) S.prog.miss.splice(j, 1); } else { Z.er.push({ s, p, q: q.q }); if (j < 0) S.prog.miss.push({ s, p }); S.prog.miss = S.prog.miss.slice(-60); } salva();
  qa('.op', $('sess')).forEach(b => { b.disabled = true; const c = q.certo.includes(b.dataset.k); b.classList.add(c ? 'ok' : b.dataset.k === k ? 'no' : 'fx'); });
  const cap = q.cap || G[s].cap; $('sess').firstChild.classList.add('fx'); $('vd').innerHTML = `<div class="vd ${ok ? 'ok' : 'no'}"><b>${ok ? IC.ok + (q.certo.length > 1 ? 'Certo, e a outra opção também serve' : 'Certo') : IC.no + (q.linha ? 'Errado. O certo é ' + q.ops.filter(o => q.certo.includes(o.k)).map(o => q.nomes ? o.t : o.t.toLowerCase()).join(' ou ') : 'Errado. Veja a certa acima')}</b>${q.exp}${q.extra || ''}<p class="nt"><a href="#${cap}">Ler sobre isso no guia</a></p></div>`;
  $('sess').querySelector('.pts').children[Z.i].className = ok ? 'ok' : 'no'; Z.i++; $('px').hidden = false; $('px').firstChild.focus({ preventScroll: true }); const r = $('vd').getBoundingClientRect(); if (r.top > innerHeight - 170) $('vd').scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function resumo() {
  const n = Z.r.length, ok = Z.r.filter(x => x.ok).length, seg = Math.round((Date.now() - Z.t) / 1000 / n), por = {}; Z.r.forEach(x => { const a = por[x.s] = por[x.s] || [0, 0]; a[1]++; if (x.ok) a[0]++; }); const pior = Object.keys(por).filter(k => por[k][0] < por[k][1]).sort((a, b) => por[a][0] / por[a][1] - por[b][0] / por[b][1])[0], er = Z.er.slice(), id = Z.id, f = Z.f;
  $('sess').innerHTML = `<div class="sess"><div class="felt">${barra()}<div class="vis"><div class="hoje" style="justify-content:center"><b style="font-size:76px">${ok}</b><span style="font-size:22px;font-weight:650">de ${n}</span></div><p class="rot">${ok === n ? 'Sessão perfeita.' : ok / n >= .8 ? 'Boa sessão. Ajuste o que falhou.' : ok / n >= .5 ? 'Metade do caminho. Vale refazer os erros.' : 'Leia o capítulo antes da próxima.'} ${seg} s por pergunta, em média.</p></div></div><div class="perg"><h2>Por habilidade</h2><ul class="hab">${Object.keys(por).map(k => `<li><button type="button" data-t="${k}"><b>${G[k].n}</b><small>${nivel(taxa(k))}</small><em>${por[k][0]}/${por[k][1]}</em></button></li>`).join('')}</ul>${er.length ? `<div><h3 style="margin:8px 0">Para rever</h3><ul>${er.map(x => `<li>${esc(x.q)}</li>`).join('')}</ul></div>` : ''}<div class="cta">${er.length ? `<button type="button" class="b" data-t="erros">Refazer erros</button>` : `<button type="button" class="b" data-de="1">Mais ${Z.n}</button>`}${er.length ? '<button type="button" class="b g" data-de="1">Mais ' + Z.n + '</button>' : '<button type="button" class="b g" data-sair>Terminar</button>'}</div>${pior ? `<p class="nt"><a href="#${G[pior].cap}">Reler o capítulo sobre ${G[pior].n.toLowerCase()}</a></p>` : ''}${er.length ? '<button type="button" class="b s g" data-sair>Terminar</button>' : ''}</div></div>`;
  $('sess').querySelector('[data-de]').addEventListener('click', () => abre(id === 'erros' ? 'misto' : id, f)); scrollTo(0, 0); Z.fim = true;
}
$('sess').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) responde(b.dataset.k); else if ('prox' in b.dataset) proxima(); else if ('sair' in b.dataset) { hook.sai = null; fecha(); scrollTo(0, 0); } });
addEventListener('keydown', e => { if (!Z || Z.fim || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return; if (!Z.feito && /^[1-4]$/.test(e.key)) { const b = $('sess').querySelector(`.op[data-i="${e.key}"]`); if (b) b.click(); } });

/* ---------- lista de treinos ---------- */
function home() {
  const gs = {}; LISTA.forEach(g => (gs[g.g] = gs[g.g] || []).push(g)); $('trL').innerHTML = Object.keys(gs).map(k => `<div class="grupo"><h2>${k}</h2><ul class="hab">${gs[k].map(window.APP.linhaHab).join('')}</ul></div>`).join('');
  const n = S.prog.miss.length; $('trE').hidden = !n; $('trE').textContent = n === 1 ? 'Refazer 1 erro' : `Refazer erros (${n})`; qa('#trN button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === String(S.f._tn || 10)));
}
$('trN').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.f._tn = +b.dataset.n; salva(false); home(); });
hook.treino = () => { if (espera) inicia(); else if (!Z) home(); };
window.TREINO = { abre, lista: () => LISTA, G, texto, legenda, grade };
})();
