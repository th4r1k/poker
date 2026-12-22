/* worker.js — contas pesadas fora da tela */
importScripts('core.js');
onmessage = e => { const { id, fn, a } = e.data; let r = null, err = ''; try { r = PK[fn](...a); } catch (x) { err = String(x); } postMessage({ id, r, err }); };
