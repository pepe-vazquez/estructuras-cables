// Motor y método manual: casos de clase con valores de referencia y problemas al azar.
const assert = require('assert');
const M = require('../js/modelo.js'), Mo = require('../js/motor.js'), P = require('../js/didactica/puntuales.js'), U = require('../js/didactica/parabola.js'), Ej = require('../datos/ejercicios.js');
const cerca = (a, b, t, m) => assert(Math.abs(a - b) <= t, `${m}: ${a} frente a ${b}`);

// H, vertical izquierda, vertical derecha, tracción máxima (kN)
const REF = {
  p1: [1.20, 2.40, 1.60, 2.68], p3: [6.88, 13.75, 11.25, 15.37], p4: [6.30, 4.52, 6.48, 9.04],
  d1: [5.82, 5.51, 7.49, 9.48], d3: [16, 14, -2, 21.26], u0: [100, 40, 40, 107.70], u2: [30.88, 49.71, 70.29, 76.78],
  u4: [29.64, 54.45, 45.55, 61.99], e1: [33, 11, 11, 34.79], e2: [11.65, 13.57, 5.43, 17.89], e3: [80, 40, 40, 89.44], e4: [153.13, 43.75, 43.75, 159.25]
};
assert.deepStrictEqual(Object.keys(REF).sort(), Ej.map((x) => x.id).sort());
Ej.forEach((x) => {
  const r = Mo.resolver(M.crear(x.datos), 1);
  assert(r.valido, x.id);
  [r.H, r.Va, r.Vb, r.Tmax].forEach((v, i) => cerca(v, REF[x.id][i], 0.0051, x.id + ' valor ' + i));
});
// flechas y ángulos de clase
const p4 = Mo.resolver(M.crear(Ej.find((x) => x.id === 'p4').datos), 1);
[0, 3.59, 6, 2.06, 0].forEach((v, i) => cerca(p4.puntos[i].f, v, 0.005, 'flecha'));
[35.67, 13.56, 21.51, 45.83].forEach((v, i) => cerca(p4.tramos[i].ang, v, 0.005, 'ángulo'));
cerca(Mo.resolver(M.crear(Ej.find((x) => x.id === 'e3').datos), 1).puntos[3].f, 7.5, 1e-9, 'h del examen 2016/17');

// el recorrido manual coincide con el motor, por todos los caminos
let casos = 0;
function contrastar(e) {
  const r = Mo.resolver(e, 1);
  if (!r.valido) return false;
  const esc = Math.max(1, r.Tmax);
  if (e.carga.tipo === 'uniforme') {
    const v = U.pasos(e).valores;
    [[v.H, r.H], [v.Va, r.Va], [v.Vb, r.Vb], [v.x, r.xB], [Math.max(v.TA, v.TC), r.Tmax]].forEach(([a, b]) => cerca(a, b, 1e-6 * esc, 'parábola'));
    if (r.otraRaiz !== null) cerca(v.otra, r.otraRaiz, 1e-6 * Math.max(1, Math.abs(r.otraRaiz)), 'otra raíz');
    cerca(v.restos[0], 0, 1e-6 * esc * M.luz(e), 'ΣM'); cerca(v.restos[1], 0, 1e-6 * (1 + v.Va / v.H), 'tangente');
    for (const punto of ['izq', 'bajo', 'der']) for (const parte of ['izq', 'der']) cerca(U.pasos(e, { comp: { punto, parte } }).valores.restos[0], 0, 1e-6 * esc * M.luz(e), 'ΣM en ' + punto);
  } else for (const parte of ['izq', 'der']) for (const q of [{ id: undefined }, ...r.puntos]) {
    const v = P.pasos(e, { parte, comp: { punto: q.id, parte: q.id && parte } }).valores;
    [[v.H, r.H], [v.Va, r.Va], [v.Vb, r.Vb]].forEach(([a, b]) => cerca(a, b, 1e-6 * esc, 'reacciones ' + JSON.stringify(e)));
    r.puntos.forEach((p) => cerca(v.f[p.id], p.f, 1e-6 * (1 + Math.abs(p.f)), 'flecha'));
    r.tramos.forEach((t, i) => { cerca(v.tramos[i].T, t.T, 1e-6 * esc, 'T'); cerca(v.tramos[i].ang, t.ang, 1e-5, 'ángulo'); cerca(v.tramos[i].V, t.V, 1e-6 * esc, 'V'); });
    v.restos.forEach((q) => cerca(q, 0, 1e-6 * esc * M.luz(e), 'comprobación'));
  }
  casos += 1;
  return true;
}
Ej.forEach((x) => assert(contrastar(M.crear(x.datos))));
let s = 7;
const az = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
for (let i = 0; i < 2000; i += 1) {
  const L = az(4, 60), desnivel = i % 3 ? az(-6, 6) : 0;
  if (i % 2) { contrastar(M.crear({ L, desnivel, w: az(1, 30), bajo: az(0.5, 15) })); continue; }
  const k = 1 + Math.floor(az(0, 5.99)), cargas = [...Array(k)].map((_, j) => [L * (j + az(0.6, 1.2)) / (k + 0.7), az(1, 30)]);
  contrastar(M.crear(i % 4 ? { L, desnivel, cargas, flecha: [Math.floor(az(0, k - 0.01)), az(0.5, 15)] } : { L, desnivel, cargas, pendiente: [i % 8 ? 'izq' : 'der', az(0.1, 2)] }));
}
assert(casos > 1500, 'casos: ' + casos);

// la ley de equilibrio directa: en cada nudo, las verticales suman la carga
p4.tramos.slice(1).forEach((t, i) => cerca(p4.tramos[i].V - t.V, [3, 4, 4][i], 1e-9, 'nudo'));

// los dos lados de cada ejemplo llevan al mismo resultado, y la comprobación propuesta toma momentos en un punto no usado
const puntosDeMomentos = (l) => l.filter((q) => q.figura && q.figura.O !== undefined).map((q) => q.figura.O);
[...Ej.map((x) => [x.id, x.datos]), ...[3, -3].map((desnivel) => ['una carga, desnivel ' + desnivel, { L: 8, desnivel, cargas: [[3, 5]], flecha: [0, 5] }])].forEach(([id, datos]) => {
  const e = M.crear(datos), uni = e.carga.tipo === 'uniforme';
  const [i, d] = ['izq', 'der'].map((parte) => (uni ? U.pasos(e, { comp: { punto: 'bajo', parte } }) : P.pasos(e, { parte })));
  ['H', 'Va', 'Vb'].forEach((m) => cerca(i.valores[m], d.valores[m], 1e-9, `${id}: ${m} por los dos lados`));
  [i, d].forEach((r) => { const O = puntosDeMomentos(r.pasos), fin = O.pop(); assert(!O.includes(fin), `${id}: la comprobación repite el punto de momentos`); cerca(r.valores.restos[uni ? 0 : 1], 0, 1e-9, id); });
});

// datos imposibles: motivo y ningún resultado
[{ L: 10, cargas: [[5, 3]], flecha: [0, 0] }, { L: 10, cargas: [[5, 3]], flecha: [0, -2] }, { L: 10, desnivel: -4, cargas: [[5, 3]], flecha: [0, 1.5] }, { L: 10, w: 5, bajo: 0 }, { L: 10, desnivel: -4, w: 5, bajo: 3 }, { L: 10, desnivel: 4, cargas: [[5, 3]], pendiente: ['der', 0.4] }].forEach((d) => {
  const r = Mo.resolver(M.crear(d), 1);
  assert(!r.valido && r.motivo && r.H === undefined);
});
console.log(`calculo.test.js: correcto (${casos} cables contrastados)`);
