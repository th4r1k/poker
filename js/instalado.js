/* instalado.js — só na versão instalável: convite para instalar, uso sem internet e aviso de versão nova */
(function () {
'use strict';
const { $, S, salva } = window.APP, app = document.documentElement.classList.contains('app'), nav = navigator;

/* convite: passos no iPhone e no iPad, botão direto onde o navegador oferece */
const cv = $('convite'), ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1), some = () => { cv.hidden = true; S.f._conv = 1; salva(false); };
$('cvN').addEventListener('click', some);
if (!app && !S.f._conv) {
  if (ios) cv.hidden = false;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); cv.classList.add('direto'); cv.hidden = false; $('cvI').onclick = () => { cv.hidden = true; e.prompt(); }; });
  addEventListener('appinstalled', some);
}
/* algumas versões do iOS 26 e 27 põem a página por baixo do relógio e informam margem zero; aí a faixa usa a altura comum */
if (app && ios) {
  const r = document.documentElement, f = $('faixa'), mede = () => { r.style.removeProperty('--st'); if (!f.offsetHeight && innerHeight > innerWidth && screen.height > 800 && innerHeight > screen.height - 3) r.style.setProperty('--st', '59px'); };
  mede(); setTimeout(mede, 600); addEventListener('resize', mede);
}
/* a ilha deste app, na página principal. O barco na barra de cima some dentro de um capítulo do guia; no app instalado ele não aparece */
const barco = $('barco'), indice = $('g-idx'), guia = $('v-guia'), links = document.querySelectorAll('#barco,#ilhas a');
const rema = () => { barco.hidden = !guia.hidden && indice.hidden; }; addEventListener('hashchange', rema); rema();
/* o app só existe em português: quem veio da página em inglês volta para ela */
let en = /\/en\/$/.test(document.referrer); try { en = en || localStorage.idioma === 'en'; } catch (e) { }
if (en) links.forEach(a => { a.href = '/en/' + a.hash; });
/* se a página das ilhas ficou aberta antes desta, volta para ela como estava, sem carregar de novo */
links.forEach(a => a.addEventListener('click', e => {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  try { const n = navigation, v = n.entries().slice(0, n.currentEntry.index).reverse().find(x => x.url === a.href); if (v) { e.preventDefault(); n.traverseTo(v.key); } } catch (x) { }
}));

/* pede ao aparelho para não apagar o progresso quando faltar espaço */
if (app && nav.storage && nav.storage.persist) nav.storage.persist().catch(() => { });

/* sem internet: o sw.js guarda o app inteiro na primeira visita */
const sem = $('semNet'); if (!('serviceWorker' in nav)) { sem.textContent = 'Este navegador não guarda o app para uso sem internet.'; return; }
let quero = false, ult = Date.now();
const nova = w => { $('nova').hidden = false; $('novaB').onclick = () => { quero = true; $('novaB').disabled = true; w.postMessage('atualiza'); }; };
nav.serviceWorker.addEventListener('controllerchange', () => { if (quero) location.reload(); });
nav.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
  if (r.waiting && nav.serviceWorker.controller) nova(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && nav.serviceWorker.controller) nova(w); }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ult > 18e5) { ult = Date.now(); r.update().catch(() => { }); } });
}).catch(() => { sem.textContent = 'O modo sem internet não pôde ser ligado aqui.'; });
nav.serviceWorker.ready.then(() => { sem.textContent = 'Guardado neste aparelho: abre sem internet.'; });
})();
