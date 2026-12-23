/* Textos que la aplicación traduce: los reúne de los .js, de los ejercicios y de index.html. */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const JS = ['js/modelo.js', 'js/motor.js', 'js/editor.js', 'js/app.js', 'js/comun/svg.js', 'js/graficos/cable.js', 'js/graficos/croquis.js', 'js/graficos/teoria.js', 'js/didactica/escribir.js', 'js/didactica/puntuales.js', 'js/didactica/parabola.js', 'js/didactica/practica.js', 'js/archivos/formato.js', 'js/archivos/pdf.js', 'js/archivos/panel.js'];
const valor = (s) => Function('return ' + s)();

// Lee desde la comilla i: { fin, clave } (las plantillas numeran sus huecos: {0}, {1}…).
function cadena(s, i) {
  const q = s[i];
  let k = i + 1, n = 0, t = '';
  while (s[k] !== q) {
    if (s[k] === '\\') { t += s.slice(k, k + 2); k += 2; }
    else if (q === '`' && s[k] === '$' && s[k + 1] === '{') { t += `{${n}}`; n += 1; k = cierre(s, k + 1) + 1; }
    else { t += s[k]; k += 1; }
  }
  return { fin: k, clave: valor(q + t + q), huecos: n };
}
function cierre(s, i) {
  let h = 0;
  for (let k = i; k < s.length; k += 1) {
    if ('\'"`'.includes(s[k])) { k = cadena(s, k).fin; continue; }
    if ('({['.includes(s[k])) h += 1;
    if (')}]'.includes(s[k])) { h -= 1; if (!h) return k; }
  }
  throw new Error('sin cerrar');
}
function deJS(s) {
  const out = [], re = /\b_t([(`])/g;
  let m;
  while ((m = re.exec(s))) {
    const i = m.index + 2;
    if (m[1] === '`') { out.push(cadena(s, i).clave); continue; }
    // solo los textos del primer argumento, a su mismo nivel (también a ? 'x' : 'y')
    let h = 0;
    for (let k = i; k < s.length; k += 1) {
      if ('\'"`'.includes(s[k])) { const c = cadena(s, k); if (h === 1 && !/[=[(]\s*$/.test(s.slice(0, k)) | s[k - 1] === '(' && h === 1) out.push(c.clave); k = c.fin; continue; }
      if ('({['.includes(s[k])) h += 1;
      if (')}]'.includes(s[k])) { h -= 1; if (!h) break; }
      if (s[k] === ',' && h === 1) break;
    }
  }
  return out;
}
function deHTML(s) {
  s = s.slice(s.indexOf('<title>')).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '').replace(/<(\w+)([^>]*) data-no-t([^>]*)>[^<]*(?=<\/\1>)/g, '<$1$2$3>');
  const out = [], limpia = (t) => t.replace(/\s+/g, ' ').trim();
  s = s.replace(/<(\w+)([^>]*) data-t(?=[ >])([^>]*)>([\s\S]*?)<\/\1>/g, (_, a, b, c, d) => { out.push(limpia(d)); return `<${a}${b}${c}>`; });
  s.replace(/>([^<>]*[^\W\d_]{2}[^<>]*)</g, (_, t) => { out.push(limpia(t.replace(/&nbsp;/g, '\u00a0'))); return _; });
  s.replace(/ (?:title|aria-label|placeholder|alt)="([^"]+)"/g, (_, t) => { out.push(limpia(t)); });
  return out;
}
function todas() {
  const m = new Map([['Idioma', 'js/i18n.js']]), pon = (k, f) => { if (/[^\W\d_]/u.test(k) && !m.has(k)) m.set(k, f); };
  JS.forEach((f) => deJS(fs.readFileSync(path.join(R, f), 'utf8')).forEach((k) => pon(k, f)));
  require('../datos/ejercicios.js').forEach((q) => [q.grupo, q.nombre, q.objetivo, ...q.texto].forEach((k) => pon(k, 'datos/ejercicios.js')));
  deHTML(fs.readFileSync(path.join(R, 'index.html'), 'utf8')).forEach((k) => pon(k, 'index.html'));
  return m;
}
module.exports = { todas, JS };
if (require.main === module) todas().forEach((f, k) => console.log(f.padEnd(28) + JSON.stringify(k)));
