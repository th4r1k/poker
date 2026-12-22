/* app.js — estado, sincronização, navegação, cartas, busca, ajustes e tela inicial */
(function () {
'use strict';
const PK = window.PK, $ = id => document.getElementById(id), qa = (s, r) => [...(r || document).querySelectorAll(s)];
const nf = (x, d = 1) => Number(x).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }), pc = (x, d = 1) => nf(100 * x, d) + '%', sg = (x, d = 1) => { const t = nf(Math.abs(x), d); return (/[1-9]/.test(t) ? (x > 0 ? '+' : '−') : '') + t; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hojeK = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ---------- cartas ---------- */
const SY = { s: '♠', h: '♥', d: '♦', c: '♣' }, SN = { s: 'espadas', h: 'copas', d: 'ouros', c: 'paus' }, RN = { T: '10', J: 'valete', Q: 'dama', K: 'rei', A: 'ás' };
const carta = (c, cls = '') => { if (c === null || c === undefined) return `<span class="card vz ${cls}"></span>`; const n = PK.cname(c), r = n[0], s = n[1]; return `<span class="card ${s} ${cls}" role="img" aria-label="${RN[r] || r} de ${SN[s]}"><b>${r === 'T' ? 10 : r}</b><i></i></span>`; };
const verso = () => '<span class="card bk" role="img" aria-label="carta fechada"></span>';
const mini = c => { const n = PK.cname(c); return `<span class="k ${n[1]}">${n[0]}<i>${SY[n[1]]}</i></span>`; }, minis = cs => cs.map(mini).join('');
/* texto comum -> HTML seguro, com "A♠" virando carta */
const comCartas = t => esc(t).replace(/([2-9TJQKA])([♠♥♦♣])/g, (m, r, s) => mini(PK.card(r + Object.keys(SY).find(k => SY[k] === s))));
const IC = { ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>', no: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' };

/* ---------- estado ----------
   prog fica na conta (banco do artefato) e no aparelho; f são os campos das ferramentas. */
const KEY = 'poker-campeoes-v2', OLD = 'poker-guia-checklist-v1';
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const vazio = () => ({ d: {}, dias: {}, ck: {}, rd: {}, mesa: { h: 0, bb: 0, n: 0, ok: 0, t: 0 }, miss: [], z: 0 });
const S = Object.assign({ f: {}, cfg: { d4: true, perfis: true, fb: true, rapido: false, jog: true }, prog: vazio() }, ls.get(KEY) || {});
S.prog = Object.assign(vazio(), S.prog); S.cfg = Object.assign({ d4: true, perfis: true, fb: true, rapido: false, jog: true }, S.cfg);
{ const o = ls.get(OLD); if (o && !S.f._mig) { for (const k in o) if (!S.prog.ck[k]) S.prog.ck[k] = 1; S.f._mig = 1; } }   // checklists da versão anterior
/* junta dois progressos: em cada item vale o registro mais adiantado */
function junta(a, b) {
  if (!b) return a; b = JSON.parse(JSON.stringify(b));                  // o que vem do banco é congelado
  b.d = b.d || {};  if ((b.z || 0) > (a.z || 0)) a = Object.assign(vazio(), { z: b.z }); else if ((a.z || 0) > (b.z || 0)) return a;
  const o = JSON.parse(JSON.stringify(a)); for (const k in b.d || {}) if (!o.d[k] || b.d[k].n > o.d[k].n) o.d[k] = b.d[k];
  for (const k in b.dias || {}) o.dias[k] = Math.max(o.dias[k] || 0, b.dias[k]); for (const g of ['ck', 'rd']) for (const k in b[g] || {}) if (!o[g][k] || Math.abs(b[g][k]) > Math.abs(o[g][k])) o[g][k] = b[g][k];
  if (b.mesa && b.mesa.h > o.mesa.h) o.mesa = b.mesa; const seen = new Set(o.miss.map(m => JSON.stringify([m.s, m.p]))); for (const m of b.miss || []) if (!seen.has(JSON.stringify([m.s, m.p]))) o.miss.push(m); o.miss = o.miss.slice(-60); return o;
}
let ref = null, pronto = false, sujo = false, indo = false, tm = 0, modo = 'aparelho';
function salva(remoto = true) { ls.set(KEY, S); if (remoto) { sujo = true; clearTimeout(tm); tm = setTimeout(envia, 2500); } }
async function envia() {
  if (!ref || !pronto || !sujo || indo) return; indo = true; sujo = false;
  try { await ref.set(JSON.parse(JSON.stringify(S.prog))); modo = 'conta'; } catch (e) { sujo = true; if (e && (e.code === 'invalid_argument' || e.code === 'revoked')) ref = null; modo = 'aparelho'; }
  indo = false; pintaSync(); if (sujo && ref) { clearTimeout(tm); tm = setTimeout(envia, 8000); }
}
async function liga() {
  try {
    if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    ref = db.doc('data/users/' + id + '/progresso');
    ref.onSnapshot(s => { if (s.metadata.hasPendingWrites) return; if (s.exists) { const a = JSON.stringify(S.prog); S.prog = Object.assign(vazio(), junta(S.prog, s.data())); if (JSON.stringify(S.prog) !== a) { ls.set(KEY, S); refaz(); } } if (!s.metadata.fromCache) { if (!pronto) { pronto = true; modo = 'conta'; if (!s.exists ? temProgresso() : JSON.stringify(s.data()) !== JSON.stringify(S.prog)) { sujo = true; envia(); } } pintaSync(); } }, () => { ref = null; modo = 'aparelho'; pintaSync(); });
  } catch (e) { ref = null; }
}
const temProgresso = () => Object.keys(S.prog.d).length + Object.keys(S.prog.ck).length + Object.keys(S.prog.rd).length + S.prog.mesa.h > 0;
const pintaSync = () => { const e = $('sync'); if (e) e.textContent = modo === 'conta' ? 'Progresso salvo na sua conta: continua igual no celular e no computador.' : 'Progresso salvo só neste aparelho. Para levar a outro, abra Ajustes.'; };
document.addEventListener('visibilitychange', () => { if (document.hidden) envia(); });

/* copia um texto; sem permissão para a área de transferência, tenta o jeito antigo */
function copiar(t) {
  const velho = () => { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;left:0;height:1px;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); return ok; };
  try { return navigator.clipboard.writeText(t).then(() => true, velho); } catch (e) { return Promise.resolve(velho()); }
}

/* leva o progresso de um lugar para outro por um código de texto */
const COD = 'POKER1.', num = (x, m = 1e9) => Number.isFinite(+x) ? Math.max(-m, Math.min(m, +x)) : 0;
const codigo = () => { let s = ''; for (const b of new TextEncoder().encode(JSON.stringify(S.prog))) s += String.fromCharCode(b); return COD + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
/* só aceita o que tem a forma esperada: o código vem de fora */
function limpa(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const r = vazio(), E = x => Object.entries(x && typeof x === 'object' ? x : {}), id = /^[a-z]{2,12}$/;
  for (const [k, d] of E(o.d)) if (id.test(k) && d && typeof d === 'object') { const n = Math.max(0, Math.floor(num(d.n))); r.d[k] = { n, c: Math.max(0, Math.min(n, Math.floor(num(d.c)))), u: String(d.u || '').replace(/[^01]/g, '').slice(-30) }; }
  for (const [k, v] of E(o.dias)) if (/^\d{4}-\d\d-\d\d$/.test(k)) r.dias[k] = Math.max(0, Math.floor(num(v)));
  for (const g of ['ck', 'rd']) for (const [k, v] of E(o[g])) if (/^[a-z0-9-]{1,20}$/.test(k)) r[g][k] = num(v, 1e14);
  for (const k in r.mesa) r.mesa[k] = num(o.mesa && o.mesa[k]);
  r.miss = (Array.isArray(o.miss) ? o.miss : []).filter(m => m && id.test(m.s) && m.p && typeof m.p === 'object' && !/[<>&]/.test(JSON.stringify(m.p))).map(m => ({ s: m.s, p: m.p })).slice(-60); return r;
}
function decodifica(t) {
  t = String(t).replace(/\s+/g, ''); const i = t.indexOf(COD); if (i < 0) return null; t = t.slice(i + COD.length).match(/^[\w-]*/)[0].replace(/-/g, '+').replace(/_/g, '/');
  try { return limpa(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t), c => c.charCodeAt(0))))); } catch (e) { return null; }
}
{
  const diz = (t, ruim) => { $('pgM').textContent = t; $('pgM').className = ruim ? 'ruim' : ''; }, un = (n, a, b) => nf(n, 0) + ' ' + (n === 1 ? a : b);
  const entra = () => {
    if (!$('pgT').value.trim()) return diz('Cole o código no campo acima.', true); const o = decodifica($('pgT').value); if (!o) return diz('O código veio incompleto. Copie de novo no outro lugar e cole o texto inteiro.', true);
    o.z = S.prog.z; S.prog = Object.assign(vazio(), junta(S.prog, o)); salva(); refaz(); $('pgB').hidden = true;
    diz(`Pronto. Agora aqui há ${un(Object.values(S.prog.d).reduce((s, d) => s + d.n, 0), 'resposta', 'respostas')} nos treinos, ${un(S.prog.mesa.h, 'mão', 'mãos')} na mesa e ${un(Object.values(S.prog.rd).filter(x => x > 0).length, 'capítulo concluído', 'capítulos concluídos')}.`);
  };
  $('pgC').addEventListener('click', async () => {
    $('pgB').hidden = true; if (!temProgresso()) return diz('Ainda não há progresso para copiar.'); const c = codigo(); if (await copiar(c)) return diz('Código copiado. No outro lugar, abra Ajustes e toque em Colar código.');
    $('pgB').hidden = false; $('pgJ').hidden = true; $('pgT').value = c; $('pgT').focus(); $('pgT').select(); diz('Não deu para copiar sozinho. Segure o texto acima, escolha Selecionar Tudo e depois Copiar.', true);
  });
  $('pgV').addEventListener('click', async () => { $('pgB').hidden = false; $('pgJ').hidden = false; $('pgT').value = ''; diz(''); let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { } if (t.includes(COD)) { $('pgT').value = t.trim(); entra(); } else $('pgT').focus(); });
  $('pgJ').addEventListener('click', entra);
  $('bAjustes').addEventListener('click', () => { $('pgB').hidden = true; diz(''); });
}

/* registra uma resposta de treino ou de mesa */
function anota(id, certo) {
  const d = S.prog.d[id] || (S.prog.d[id] = { n: 0, c: 0, u: '' }); d.n++; if (certo) d.c++; d.u = (d.u + (certo ? 1 : 0)).slice(-30); const k = hojeK(); S.prog.dias[k] = (S.prog.dias[k] || 0) + 1;
  const ks = Object.keys(S.prog.dias).sort(); while (ks.length > 120) delete S.prog.dias[ks.shift()]; salva();
}
const taxa = id => { const d = S.prog.d[id]; return d && d.u ? { n: d.n, r: [...d.u].filter(x => x === '1').length / d.u.length, u: d.u.length } : null; };
const nivel = t => !t ? 'Sem respostas' : t.n < 10 ? 'Começando' : t.r < .6 ? 'Precisa de treino' : t.r < .75 ? 'Em evolução' : t.r < .9 || t.n < 20 ? 'Sólido' : 'Nível de campeão';
function seguidos() { let n = 0; const d = new Date(); if (!S.prog.dias[hojeK(d)]) d.setDate(d.getDate() - 1); while (S.prog.dias[hojeK(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }

/* ---------- contas no worker, com plano B na própria página ---------- */
let wk = null, wid = 0; const wq = new Map();
try { wk = new Worker('js/worker.js'); wk.onmessage = e => { const p = wq.get(e.data.id); if (p) { wq.delete(e.data.id); e.data.err ? p.j(new Error(e.data.err)) : p.r(e.data.r); } }; wk.onerror = () => { wk = null; for (const p of wq.values()) p.local(); wq.clear(); }; } catch (e) { wk = null; }
const conta = (fn, ...a) => new Promise((r, j) => { const local = () => setTimeout(() => { try { r(PK[fn](...a)); } catch (x) { j(x); } }, 10); if (!wk) return local(); const id = ++wid; wq.set(id, { r, j, local }); wk.postMessage({ id, fn, a }); });

/* ---------- navegação ---------- */
const VIS = ['inicio', 'treino', 'mesa', 'ferramentas', 'guia'], TOOLS = ['equity', 'ranges', 'apostas', 'outs', 'pushfold', 'icm', 'banca-calc'], hook = {}, CAPS = qa('.cap').map(e => e.id.slice(2));
let rota = '';
function vai() {
  let h = decodeURIComponent(location.hash.slice(1)) || 'inicio'; if (h === 'quiz') h = 'treino'; if (h === 'topo') h = 'inicio'; let v = h, cap = '', tool = '';
  if (TOOLS.includes(h)) { v = 'ferramentas'; tool = h; } else if (h === 'ferramentas') tool = S.f._tool || 'equity'; else if (CAPS.includes(h)) { v = 'guia'; cap = h; } else if (!VIS.includes(h)) { v = 'inicio'; h = 'inicio'; }
  const muda = rota !== h; if (muda && hook.sai) { const f = hook.sai; hook.sai = null; f(); } rota = h;
  for (const x of VIS) $('v-' + x).hidden = x !== v; document.documentElement.classList.toggle('foco', v === 'mesa');
  qa('.dock a,.abas a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v === 'guia') { $('g-idx').hidden = !!cap; qa('.cap').forEach(e => e.hidden = e.id !== 'c-' + cap); }
  if (tool) { S.f._tool = tool; ls.set(KEY, S); qa('.fer').forEach(e => e.hidden = e.id !== 't-' + tool); qa('.fb a').forEach(a => { const on = a.getAttribute('href') === '#' + tool; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) a.parentNode.scrollLeft = a.offsetLeft - 60; }); if (hook.tool) hook.tool(tool); }
  if (hook[v]) hook[v](); if (muda) scrollTo(0, 0);
}
addEventListener('hashchange', vai);

/* ---------- busca ---------- */
let idx = null; const dB = $('dBusca');
function indice() {
  idx = []; for (const c of qa('.cap')) { const t = c.querySelector('h1').textContent; let sub = ''; for (const e of qa('h3,h4,p,li,dt,td,.mr b', c)) { if (e.closest('.pe')) continue; if (e.matches('h3,h4')) sub = e.textContent; const x = (e.matches('dt') ? e.textContent + ': ' + (e.nextElementSibling || e).textContent : e.textContent).replace(/\s+/g, ' ').trim(); if (x.length > 2) idx.push({ e, x, n: norm(x), t, sub: sub && sub !== x ? sub : '', h: c.id.slice(2), p: e.matches('dt') ? 0 : e.matches('h3,h4') ? 1 : 2 }); } }
}
function busca() {
  if (!idx) indice(); const v = norm($('bq').value.trim()), o = $('bres'); if (v.length < 2) { o.innerHTML = '<li class="nt">Digite um termo, como MDF, squeeze ou bolha.</li>'; return; }
  const hs = idx.filter(i => i.n.includes(v)).sort((a, b) => a.p - b.p || a.n.indexOf(v) - b.n.indexOf(v)).slice(0, 14);
  o.innerHTML = hs.length ? hs.map((h, i) => { const p = h.n.indexOf(v), a = Math.max(0, p - 44), z = Math.min(h.x.length, p + v.length + 90); return `<li><a href="#${h.h}" data-i="${i}"><b>${esc(h.t)}${h.sub ? ': ' + esc(h.sub) : ''}</b>${a ? '…' : ''}${esc(h.x.slice(a, p))}<mark>${esc(h.x.slice(p, p + v.length))}</mark>${esc(h.x.slice(p + v.length, z))}${z < h.x.length ? '…' : ''}</a></li>`; }).join('') : '<li class="nt">Nada encontrado. Tente o termo em inglês ou uma palavra menor.</li>'; o._h = hs;
}
$('bq').addEventListener('input', busca); $('bBusca').addEventListener('click', () => { dB.showModal(); busca(); $('bq').focus(); });
$('bres').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const h = $('bres')._h[+a.dataset.i]; dB.close(); location.hash = h.h; setTimeout(() => { h.e.scrollIntoView({ block: 'center' }); h.e.classList.add('alvo'); setTimeout(() => h.e.classList.remove('alvo'), 2400); }, 60); });
$('fBusca').addEventListener('submit', e => { e.preventDefault(); const a = $('bres').querySelector('a'); if (a) a.click(); });
qa('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }));

/* ---------- ajustes ---------- */
const aplica = () => { document.documentElement.dataset.deck = S.cfg.d4 ? 4 : 2; };
qa('#dAjustes [data-c]').forEach(i => { i.checked = !!S.cfg[i.dataset.c]; i.addEventListener('change', () => { S.cfg[i.dataset.c] = i.checked; aplica(); salva(false); if (hook.cfg) hook.cfg(); }); });
$('bAjustes').addEventListener('click', () => { $('dAjustes').showModal(); $('zera').textContent = 'Apagar meu progresso'; });
$('zera').addEventListener('click', e => { const b = e.currentTarget; if (b.textContent !== 'Toque de novo para apagar tudo') { b.textContent = 'Toque de novo para apagar tudo'; return; } S.prog = Object.assign(vazio(), { z: Date.now() }); salva(); b.textContent = 'Progresso apagado'; refaz(); });
aplica();

/* ---------- início: a mão da TV ---------- */
const TV = {
  a: PK.cards('Jh Th'), b: PK.cards('As Ad'), m: PK.cards('9h 8h 2c 3s Qd'), eq: [.2172, .5626, .3409, 1],
  h: ['Ases contra valete e dez: 78% para os ases', 'Valete alto é favorito contra dois ases', 'Uma carta em branco e os ases voltam na frente', 'A dama fecha a sequência'],
  t: ['Antes do flop, o par de ases ganha quase quatro em cada cinco. É a melhor situação que existe para ir all-in.', 'Quinze cartas dão a mão a quem ainda não tem nem um par: nove de copas e seis que fecham sequência. Quem só olha para a própria mão folda aqui.', 'O 3 não ajudou ninguém, mas agora só falta uma carta. Os mesmos quinze outs valem metade.', 'Ganhou quem tinha 34% no turn. O resultado não diz se o all-in foi bom. A conta do flop diz: foi.']
};
let tvi = 1, mao = TV;
function pintaTV(anim) {
  const n = [0, 3, 4, 5][tvi], e = mao.eq[tvi]; if (anim !== false) { $('tvA').innerHTML = mao.a.map(c => carta(c)).join(''); $('tvB').innerHTML = mao.b.map(c => carta(c)).join(''); }
  $('tvM').innerHTML = [0, 1, 2, 3, 4].map(i => i < n ? carta(mao.m[i]) : carta(null)).join(''); $('tvH').textContent = mao.h[tvi]; $('tvT').textContent = mao.t[tvi];
  $('tvP').firstElementChild.style.width = Math.max(e === 0 ? 0 : 26, Math.min(e === 1 ? 100 : 74, e * 100)) + '%'; $('tvP').firstElementChild.style.display = e === 0 ? 'none' : ''; $('tvP').lastElementChild.style.display = e === 1 ? 'none' : ''; $('tvEA').textContent = pc(e, 0); $('tvEB').textContent = pc(1 - e, 0); qa('#tvS button').forEach((b, i) => b.setAttribute('aria-pressed', i === tvi));
}
$('tvS').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tvi = +b.dataset.i; pintaTV(false); });
$('tvN').addEventListener('click', async e => {
  const bt = e.currentTarget; bt.disabled = true; const d = shuf([...Array(52).keys()]), a = d.slice(0, 2).sort((x, y) => y - x), b = d.slice(2, 4).sort((x, y) => y - x), m = d.slice(4, 9), r = [];
  try { for (const n of [0, 3, 4, 5]) r.push((await conta('hands', [a, b], m.slice(0, n))).eq[0]); } catch (x) { bt.disabled = false; return; }
  const na = PK.CL[PK.classOf(...a)], nb = PK.CL[PK.classOf(...b)], lid = x => Math.abs(x - .5) < .005 ? 'Empate técnico' : x > .5 ? 'Você na frente, com ' + pc(x, 0) : 'O rival na frente, com ' + pc(1 - x, 0), sA = PK.evalHand([...a, ...m]), sB = PK.evalHand([...b, ...m]);
  mao = { a, b, m, eq: r, h: [na + ' contra ' + nb + ', all-in no pré-flop', lid(r[1]), lid(r[2]), sA > sB ? 'Você leva com ' + PK.describe(sA) : sA < sB ? 'O rival leva com ' + PK.describe(sB) : 'Pote dividido'], t: [`Para pagar um all-in sem mais nada no pote você precisaria de 50%. Aqui você tem ${pc(r[0])}.`, `O flop levou sua chance de ${pc(r[0], 0)} para ${pc(r[1], 0)}.`, r[2] === 0 || r[2] === 1 ? 'A mão está decidida: nenhuma carta do river muda o vencedor.' : `Falta uma carta. ${Math.round(r[2] * 44)} das 44 possíveis são suas.`, sA === sB ? 'Os dois jogam a mesma mão de cinco cartas.' : (r[1] > .5) === (sA > sB) ? 'Ganhou quem era favorito no flop.' : 'Ganhou quem estava atrás no flop. Acontece, e não muda quem decidiu melhor.'] };
  tvi = 0; pintaTV(); bt.disabled = false; bt.textContent = 'Distribuir outra';
});

/* ---------- início: progresso ---------- */
const META = 20;
function pintaInicio() {
  const n = S.prog.dias[hojeK()] || 0, s = seguidos(); $('hjN').textContent = n; $('hjB').style.width = Math.min(100, 100 * n / META) + '%'; $('hjT').textContent = n >= META ? 'Meta do dia cumprida.' : `respostas hoje, de ${META}`; $('hjS').textContent = s > 1 ? s + ' dias seguidos' : s === 1 ? 'Primeiro dia da sequência' : 'Comece uma sequência hoje';
  if (window.TREINO) {                                                 // as quatro que mais pedem treino: as nunca feitas vêm na ordem de aprender
    const L = window.TREINO.lista(), of = ['abrir', 'ganha', 'odds', 'outs', 'defender', 'flop', 'combos', 'equity', 'push', 'nuts', 'tresbet', 'teoria', 'icm'], v = h => { const t = taxa(h.id); return t ? (t.n < 10 ? .5 : t.r) : .74 + of.indexOf(h.id) / 100; }; $('hab').innerHTML = L.slice().sort((a, b) => v(a) - v(b)).slice(0, 4).map(linhaHab).join(''); }
  const m = S.prog.mesa; $('msN').innerHTML = m.h ? `<div><b>${nf(m.h, 0)}</b><span>mãos jogadas</span></div><div><b>${sg(m.bb, 1)}</b><span>BB no total</span></div><div><b>${m.n ? pc(m.ok / m.n, 0) : '0%'}</b><span>decisões boas ou ótimas</span></div>` : ''; $('msT').textContent = m.h ? 'Cada decisão sua recebe uma nota pelo EV que deixou na mesa.' : 'Cinco adversários com estilos diferentes. Cada decisão sua recebe uma nota, e no fim da mão você vê o range real de cada um.';
  const px = CAPS.find(c => !(S.prog.rd[c] > 0)), lidos = CAPS.filter(c => S.prog.rd[c] > 0).length; $('cpT').textContent = px ? $('c-' + px).querySelector('h1').textContent : 'Você concluiu todos os capítulos'; $('cpD').textContent = px ? $('c-' + px).dataset.d : 'Volte ao que esquecer pela busca.'; $('cpA').href = '#' + (px || 'guia'); $('cpA').textContent = px ? (lidos ? 'Continuar o guia' : 'Começar o guia') : 'Ver capítulos'; $('cpN').textContent = `${lidos} de ${CAPS.length} capítulos concluídos`; pintaSync();
}
const linhaHab = h => { const t = taxa(h.id); return `<li><button type="button" data-t="${h.id}"><b>${h.n}</b><small>${h.d}</small>${t ? `<em>${pc(t.r, 0)}<small>${nivel(t)}</small></em><span class="barra"><i style="width:${100 * t.r}%"></i></span>` : '<em><small>Novo</small></em>'}</button></li>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b && window.TREINO) { e.preventDefault(); window.TREINO.abre(b.dataset.t, b.dataset.f ? JSON.parse(b.dataset.f) : null); } });
hook.inicio = pintaInicio;

/* ---------- guia: índice, conclusão e checklists ---------- */
function pintaGuia() {
  $('gLista').innerHTML = CAPS.map((c, i) => { const e = $('c-' + c), min = Math.max(1, Math.round(e.textContent.split(/\s+/).length / 200)), ok = S.prog.rd[c] > 0; return `<li class="${ok ? 'ld' : ''}"><a href="#${c}"><i>${'A23456789TJQK'[i % 13].replace('T', '10')}</i><b>${e.querySelector('h1').textContent}</b><small>${e.dataset.d}</small><em>${ok ? 'concluído' : min + ' min'}</em></a></li>`; }).join('');
  qa('.pe [data-ok]').forEach(b => { const ok = S.prog.rd[b.dataset.ok] > 0; b.textContent = ok ? 'Concluído. Desmarcar' : 'Concluí este capítulo'; b.classList.toggle('g', ok); const z = b.parentNode.querySelector('a.b'); z.classList.toggle('g', !ok); });
  qa('.ck input').forEach(i => i.checked = S.prog.ck[i.id] > 0); qa('[data-h]').forEach(e => { const t = taxa(e.dataset.h); e.textContent = t ? `Nos treinos: ${pc(t.r, 0)} nas últimas ${t.u}` : 'Ainda sem treino'; }); qa('.nivel').forEach(n => { const c = qa('input', n); n.querySelector('.barra i').style.width = 100 * c.filter(x => x.checked).length / c.length + '%'; });
}
CAPS.forEach((c, i) => { const e = $('c-' + c), a = CAPS[i - 1], z = CAPS[i + 1], tr = e.dataset.tr; e.querySelector('.cc').insertAdjacentHTML('beforeend', `<div class="pe"><button type="button" class="b s" data-ok="${c}"></button>${tr ? `<button type="button" class="b s g" data-t="${tr}">Treinar este tema</button>` : ''}<span></span>${z ? `<a class="b s g" href="#${z}">Próximo: ${$('c-' + z).querySelector('h1').textContent}</a>` : '<a class="b s g" href="#guia">Todos os capítulos</a>'}</div>`); });
$('v-guia').addEventListener('click', e => { const b = e.target.closest('[data-ok]'); if (!b) return; const k = b.dataset.ok; S.prog.rd[k] = S.prog.rd[k] > 0 ? -Date.now() : Date.now(); salva(); pintaGuia(); });
$('v-guia').addEventListener('change', e => { const i = e.target; if (!i.closest('.ck')) return; S.prog.ck[i.id] = i.checked ? Date.now() : -Date.now(); salva(); pintaGuia(); });
{ const it = qa('#glist>div'), rows = it.map(d => ({ Termo: d.children[0].textContent, 'Definição': d.children[1].textContent })), up = () => { const v = norm($('gq').value.trim()); let n = 0; it.forEach(d => { const ok = !v || norm(d.textContent).includes(v); d.hidden = !ok; if (ok) n++; }); $('gn').textContent = v ? `${n} de ${it.length} termos` : `${it.length} termos`; }; $('gq').addEventListener('input', up); up(); addEventListener('claude:export', e => { if (e.detail && e.detail.setRows) e.detail.setRows('#glist', rows); }); }
qa('.stack').forEach(t => { const h = [...t.rows[0].cells].map(c => c.textContent); qa('tbody tr', t).forEach(r => [...r.cells].forEach((c, i) => c.dataset.l = h[i] || '')); });
hook.guia = pintaGuia;

/* pergunta ao Claude, com a cota de quem está usando; some se não estiver disponível */
let sample = null; const ia = { ok: false, copia: !window.claude, async pede(txt, el) { const c = new AbortController(); el.hidden = false; el.innerHTML = '<p></p>'; const p = el.firstChild; p.textContent = 'Pensando…'; try { const r = await sample(txt, { signal: c.signal, onText: o => { p.textContent = o.text; } }); el.innerHTML = r.text.split(/\n{2,}/).map(x => `<p>${esc(x).replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`).join(''); return true; } catch (e) { p.textContent = e && e.code === 'rate_limited' ? 'Muitas perguntas seguidas. Espere um pouco e tente de novo.' : e && e.code === 'not_granted' ? 'O acesso ao Claude não foi liberado nesta página.' : 'Não deu para responder agora. Tente de novo.'; return false; } } };
(async () => { try { sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; if (sample) { ia.ok = true; if (hook.ia) hook.ia(); } } catch (e) { } })();

const refaz = () => { const v = VIS.find(x => !$('v-' + x).hidden); if (hook[v] && v !== 'mesa') hook[v](); };
const guarda = (id, d) => { const e = $(id); if (S.f[id] !== undefined) { if (e.type === 'checkbox') e.checked = S.f[id]; else e.value = S.f[id]; if (e.tagName === 'SELECT' && e.selectedIndex < 0) e.value = d; } else if (d !== undefined) e.value = d; const g = () => { S.f[id] = e.type === 'checkbox' ? e.checked : e.value; salva(false); }; e.addEventListener('input', g); e.addEventListener('change', g); return e; };
window.APP = { copiar, $, qa, nf, pc, sg, esc, norm, rnd, pick, shuf, carta, verso, mini, minis, comCartas, IC, S, salva, anota, taxa, nivel, linhaHab, conta, hook, ia, guarda, vai, hojeK };
window.APP.inicia = () => { pintaTV(); pintaGuia(); vai(); liga(); const h = window.claude && window.claude.hot; if (h && h.snapshot) h.snapshot(() => ({ S, h: location.hash })); if (h && h.ready) h.ready(d => { if (d && d.S && !ls.get(KEY)) { S.prog = junta(S.prog, d.S.prog); Object.assign(S.f, d.S.f); Object.assign(S.cfg, d.S.cfg); refaz(); } if (d && d.h && !location.hash) location.hash = d.h; }); };
})();
