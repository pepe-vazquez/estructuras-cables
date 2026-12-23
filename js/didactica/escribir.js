/* =====================================================================
   Estructuras de cables · Escritura de ecuaciones (sin DOM)
   Mismo grafismo que Articuladas: «ΣM_A = 0:» y, a su derecha, la ecuación;
   debajo, la misma ecuación con valores; al final, el resultado.
   Un renglón: { id, tipo: 'linea' | 'res', lhs, rv, sigue, usa: [magnitudes] }
     sigue: continúa la ecuación anterior (el primer miembro no se repite)
     usa:   magnitudes cuyo valor aparece escrito en el renglón
   Un término de momentos sale de una fuerza y del punto elegido, con su
   brazo y su signo (positivo, giro antihorario): así texto, croquis y
   pruebas comparten los mismos datos.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const S = (raiz.EC && raiz.EC.Svg) || require('../comun/svg.js');
  const n = (v) => S.num(v, 2);
  const n4 = (v) => S.num(v, 4);
  const val = (v) => (n(v).startsWith('−') ? `(${n(v)})` : n(v));   // valor con signo dentro de una suma
  const R = (letra, eje) => `${letra}<sub>${eje}</sub>`;
  const SF = (eje) => `ΣF<sub>${eje}</sub>`;
  const SM = (p) => `ΣM<sub>${p}</sub>`;

  // fuerza: { eje: 'x' | 'y', sentido: ±1, x, y, simb, valor, mag }   (mag: incógnita con nombre)
  function momentos(fuerzas, O) {
    return fuerzas.map((F) => {
      const b = F.eje === 'y' ? F.x - O.x : -(F.y - O.y);
      const s = Math.sign(b) * F.sentido;
      return Math.abs(b) < 1e-9 ? null : { simb: F.simb, valor: F.valor, mag: F.mag, brazo: Math.abs(b), signo: s, aporta: s * F.valor * Math.abs(b) };
    }).filter(Boolean);
  }

  // terminos → «A_y·15,00 − 3,00·10,00». conValor(mag): ¿se escribe su valor en lugar del nombre?
  function suma(terminos, conValor) {
    return terminos.map((t, i) => {
      const f = t.mag ? (conValor && conValor(t.mag) ? val(t.valor) : t.simb) : n(t.valor);
      return (t.signo < 0 ? (i ? ' − ' : '−') : (i ? ' + ' : '')) + f + (t.brazo === undefined ? '' : `·${n(t.brazo)}`);
    }).join('');
  }

  // «a / b» con los decimales justos (de 2 a 4) para que, operado a mano, dé el resultado escrito.
  function cociente(a, b) {
    const obj = n(a / b);
    let d = 2;
    while (d < 4 && n(Number(a.toFixed(d)) / Number(b.toFixed(d))) !== obj) d += 1;
    return `${S.num(a, d)} / ${S.num(b, d)}`;
  }

  // «sen» y «tg» se escriben según el idioma (sin y tan en inglés)
  const trig = (t) => (S.t('sen') === 'sen' ? t : t.replace(/(^|[^a-zñáéíóú])sen(?= )/g, `$1${S.t('sen')}`).replace(/(^|[^a-zñáéíóú])tg(?= )/g, `$1${S.t('tg')}`));
  const linea = (id, lhs, rv, usa) => ({ id, tipo: 'linea', lhs: trig(lhs), rv: trig(rv), usa: usa || [] });
  const sigue = (id, lhs, rv, usa) => Object.assign(linea(id, lhs, rv, usa), { sigue: true });
  const res = (mag, simb, valor, unidad) => ({ id: mag, tipo: 'res', lhs: `${simb} =`, rv: `${n(valor)}${unidad === '°' ? '°' : ' ' + unidad}`, usa: [] });

  const Escribir = { n, n4, val, R, SF, SM, momentos, suma, cociente, linea, sigue, res };
  raiz.EC = raiz.EC || {};
  raiz.EC.Escribir = Escribir;
  if (typeof module !== 'undefined') module.exports = Escribir;
})(typeof window !== 'undefined' ? window : globalThis);
