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
