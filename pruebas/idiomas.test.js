// Los diccionarios de gallego e inglés: completos, con los mismos huecos y las mismas etiquetas.
const assert = require('assert');
require('../js/idiomas/gl.js'); require('../js/idiomas/en.js');
const D = globalThis.EC.IDIOMAS_DIC, claves = require('./claves.js').todas();
const huecos = (s) => (s.match(/\{\d+\}/g) || []).sort().join(), etiquetas = (s) => (s.match(/<\/?[a-z]+/g) || []).sort().join();
const fallos = [];
['gl', 'en'].forEach((l) => {
  claves.forEach((f, k) => {
    const v = D[l][k];
    if (typeof v !== 'string' || !v) { fallos.push(`${l}: falta «${k}» (${f})`); return; }
    if (huecos(k) !== huecos(v)) fallos.push(`${l}: huecos distintos en «${k}»`);
    if (etiquetas(k) !== etiquetas(v)) fallos.push(`${l}: etiquetas distintas en «${k}»`);
    if (/^\s/.test(k) !== /^\s/.test(v) || /\s$/.test(k) !== /\s$/.test(v)) fallos.push(`${l}: espacios distintos en «${k}»`);
    // los mismos números, con coma en gallego y punto en inglés
    const num = (s) => (s.replace(/<[^>]*>|\{\d+\}/g, '').replace(/(\d),(\d)/g, '$1.$2').match(/\d+(\.\d+)?/g) || []).sort().join();
    if (num(k) !== num(v) && !k.startsWith('Aplicación realizada')) fallos.push(`${l}: números distintos en «${k}»: «${v}»`);
    if (l === 'en' && /\d,\d/.test(v.replace(/<[^>]*>/g, ''))) fallos.push(`en: coma decimal en «${v}»`);
  });
  Object.keys(D[l]).forEach((k) => { if (!claves.has(k)) fallos.push(`${l}: sobra «${k}»`); });
});
assert(!fallos.length, '\n' + fallos.join('\n'));
console.log(`idiomas.test.js: correcto (${claves.size} textos en gallego y en inglés)`);
