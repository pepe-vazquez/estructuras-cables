// Archivos: ida y vuelta de todos los ejemplos, copias de seguridad y archivos dañados o ajenos.
const assert = require('assert');
const M = require('../js/modelo.js'), Mo = require('../js/motor.js'), A = require('../js/archivos/formato.js'), Ej = require('../datos/ejercicios.js');
const igual = (a, b) => assert.deepStrictEqual(A.aCable(a), A.aCable(b));

Ej.forEach((x) => {
  const e = M.crear(x.datos), t = A.textoCable(e, { ejemplo: x.id, parte: 'der', ocultar: false }, 'Prueba «ñ»'), r = A.leerJSON('\uFEFF' + t);
  assert(!r.error, r.error); igual(r.estado, e);
  assert.strictEqual(r.nombre, 'Prueba «ñ»'); assert.deepStrictEqual(r.ejercicio, { ejemplo: x.id, parte: 'der', ocultar: false });
  const a = Mo.resolver(e, 1), b = Mo.resolver(r.estado, 1);
  ['H', 'Va', 'Vb', 'Tmax'].forEach((k) => assert.strictEqual(a[k], b[k]));
  assert(!/"(H|Va|Vb|T|tramos|Tmax)"/.test(t), 'el archivo no lleva la solución');
});

const base = () => JSON.parse(A.textoCable(M.crear(Ej[2].datos), {}, 'x')), con = (f) => { const o = base(); f(o); return A.leerJSON(JSON.stringify(o)); };
assert(!con(() => {}).error);
[(o) => { o.app = 'estructuras-articuladas'; }, (o) => { o.app = 'ejes-principales-inercia'; }, (o) => { delete o.app; }, (o) => { o.v = 2; }, (o) => { o.v = 'uno'; }, (o) => { delete o.cable; }, (o) => { o.cable = null; },
  (o) => { o.cable.luz = '27'; }, (o) => { o.cable.luz = 1e9; }, (o) => { o.cable.luz = null; }, (o) => { o.cable.desnivel = 900; }, (o) => { delete o.cable.desnivel; },
  (o) => { o.cable.carga.cargas = []; }, (o) => { o.cable.carga.cargas = {}; }, (o) => { o.cable.carga.cargas[0].P = -3; }, (o) => { o.cable.carga.cargas[0].P = 0; }, (o) => { o.cable.carga.cargas[1].x = 5.1; }, (o) => { o.cable.carga.cargas[2].x = 26.9; }, (o) => { o.cable.carga.cargas.reverse(); }, (o) => { o.cable.carga.cargas = Array(9).fill({ x: 1, P: 1 }).map((q, i) => ({ x: 1 + i, P: 1 })); }, (o) => { o.cable.carga.cargas[0] = null; }, (o) => { o.cable.carga.tipo = 'otra'; },
  (o) => { o.cable.dato.punto = 'Z'; }, (o) => { o.cable.dato.punto = 'E'; }, (o) => { o.cable.dato.valor = -1; }, (o) => { o.cable.dato.valor = 'a'; }, (o) => { o.cable.dato.tipo = 'x'; }, (o) => { delete o.cable.dato; }, (o) => { o.cable.dato = { tipo: 'punto más bajo', valor: 3 }; }, (o) => { o.cable.dato = { tipo: 'pendiente', apoyo: 'arriba', valor: 1 }; }
].forEach((f, i) => { const r = con(f); assert(r.error && !r.estado, 'archivo mal hecho admitido: ' + i); });
['', '{', '[]', 'null', '7', '<svg/>'].forEach((t) => assert(A.leerJSON(t).error));

// copia de seguridad: no duplica lo igual, no pisa lo distinto
const it = (n, name) => ({ name, date: '', cable: A.aCable(M.crear(Ej[n].datos)), ejercicio: A.limpiarEjercicio() });
const c = A.leerJSON(A.textoCopia([it(0, 'uno'), it(1, 'dos'), { name: 'mal', cable: {} }]));
assert.strictEqual(c.tipo, 'copia'); assert.strictEqual(c.lista.length, 2); assert.strictEqual(c.malas, 1);
let f = A.fusionar([], c.lista); assert.strictEqual(f.nuevas, 2);
f = A.fusionar(f.lista, c.lista); assert.deepStrictEqual([f.nuevas, f.lista.length], [0, 2]);
f = A.fusionar(f.lista, [it(3, 'uno')]); assert.deepStrictEqual([f.nuevas, f.renombradas, f.lista[2].name], [1, 1, 'uno (2)']); igual(A.deCable(f.lista[0].cable).estado, M.crear(Ej[0].datos));
f = A.fusionar(f.lista, [it(3, 'uno')]); assert.strictEqual(f.nuevas, 0);
assert.strictEqual(A.leerGuardados('mal').length, 0); assert.strictEqual(A.leerGuardados(JSON.stringify([it(0, 'a'), 3, null])).length, 1);
assert.strictEqual(A.nombreArchivo('Ñandú: 1/2 «x»', 'c'), 'Nandu_12_x');
console.log(`archivos.test.js: correcto (${Ej.length} ejemplos, 30 archivos mal hechos)`);
