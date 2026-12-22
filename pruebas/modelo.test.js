// Operaciones de edición, historial, práctica y forma visible.
const assert = require('assert');
const M = require('../js/modelo.js'), Hi = require('../js/comun/historial.js'), Pr = require('../js/didactica/practica.js'), Mo = require('../js/motor.js'), P = require('../js/didactica/puntuales.js'), Pa = require('../js/didactica/parabola.js'), Ej = require('../datos/ejercicios.js');
const p4 = () => M.crear(Ej.find((x) => x.id === 'p4').datos);

// arrastrar y teclear una cota llevan al mismo problema
const a = p4(), b = p4();
M.moverApoyo(a, 28, 0); M.cambiarDistancia(b, 3, 3);
assert.deepStrictEqual(a, b);
// una cota desplaza lo que queda a la derecha
M.cambiarDistancia(b, 0, 6);
assert.deepStrictEqual(M.abscisas(b), [0, 6, 16, 26, 29]);
// rechazos sin cambios
[(e) => M.moverCarga(e, e.carga.lista[0].id, 15), (e) => M.cambiarP(e, e.carga.lista[0].id, -3), (e) => M.cambiarP(e, e.carga.lista[0].id, NaN), (e) => M.moverApoyo(e, 10, 0), (e) => M.anadirCarga(e, 5.1, 2)].forEach((op) => {
  const h = new Hi(p4()), antes = JSON.stringify(h.estado);
  assert(h.aplicar(op).error);
  assert.strictEqual(JSON.stringify(h.estado), antes);
  assert.strictEqual(h.version, 1);
});
// un arrastre es un solo paso; cancelar recupera el estado
const h = new Hi(p4()), ini = JSON.stringify(h.estado), id = h.estado.carga.lista[0].id;
h.marcar(); [6, 7, 8].forEach((x) => h.aplicar((e) => M.moverCarga(e, id, x))); h.confirmar();
assert.strictEqual(h.atras.length, 1);
assert(h.deshacer()); assert.strictEqual(JSON.stringify(h.estado), ini); assert(h.rehacer()); assert.strictEqual(h.estado.carga.lista[0].x, 8); h.deshacer();
h.marcar(); h.aplicar((e) => M.moverCarga(e, id, 9)); h.cancelar();
assert.strictEqual(JSON.stringify(h.estado), ini); assert.strictEqual(h.atras.length, 0);
// borrar la carga que tiene el dato lo pasa a otra
const c = p4(); M.borrarCarga(c, c.dato.punto); assert(c.carga.lista.some((q) => q.id === c.dato.punto));
M.cambiarTipoCarga(c, 'uniforme'); assert(Mo.resolver(c, 1).valido); M.cambiarTipoCarga(c, 'puntuales'); assert(Mo.resolver(c, 1).valido);

// en práctica, la forma dibujada no depende de la solución
Ej.forEach((x) => {
  const e = M.crear(x.datos), r = Mo.resolver(e, 1), pr = new Pr();
  const ver = (q) => pr.esVisible(q);
  assert.deepStrictEqual(Pr.forma(e, r, ver).puntos, Pr.forma(e, { valido: false }, ver).puntos, x.id);
  const ps = (e.carga.tipo === 'uniforme' ? Pa : P).pasos(e, pr.opciones).pasos;
  // identificadores únicos, y cada renglón solo usa magnitudes que algún paso obtiene
  const items = ps.flatMap((q) => q.items), ids = items.map((i) => i.id);
  assert.strictEqual(new Set(ids).size, ids.length, x.id);
  const mags = new Set(items.filter((i) => i.tipo === 'res').map((i) => i.id));
  items.forEach((i) => i.usa.forEach((m) => assert(mags.has(m), `${x.id} ${i.id} usa ${m}`)));
  items.forEach((i) => assert(!/NaN|undefined|Infinity/.test((i.lhs + i.rv)), (i.lhs + i.rv)));
  pr.verTodo(ps);
  const f = Pr.forma(e, r, ver);
  assert(f.completa, x.id);
  f.puntos.forEach((q, i) => assert(Math.abs(q.f - r.puntos[i].f) < 1e-9 && Math.abs(q.x - r.puntos[i].x) < 1e-9));
});
// el progreso va con el enunciado: cambia al editar y vuelve al deshacer
const pr = new Pr(); pr.abrir('uno'); pr.revelar({ id: 'parte/num', usa: ['H'] }); assert(pr.esVisible('H'));
pr.abrir('dos'); assert(!pr.esVisible('H')); pr.abrir('uno'); assert(pr.esVisible('H')); pr.reiniciar(); assert(!pr.esVisible('H'));
pr.ocultar = false; assert(pr.esVisible('H'));
// familia: con H del ejercicio repite su solución; con cualquier otra, V suman la carga y H·f no cambia
Ej.forEach((x) => {
  const e = M.crear(x.datos), r = Mo.resolver(e, 1), C = require('../js/graficos/croquis.js'), B = C.estadoFamilia(e, r, 1), ig = (a, b, t) => assert(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${x.id} ${t}: ${a} ${b}`);
  ig(B.VA, r.Va, 'VA'); ig(B.VB, r.Vb, 'VB'); ig(B.Tmax, r.Tmax, 'Tmax');
  [0.5, 0.8, 1.7, 2].forEach((q) => { const F = C.estadoFamilia(e, r, q); ig(F.VA + F.VB, r.total, 'suma'); ig(F.H * F.f, B.H * B.f, 'H·f'); assert(!/NaN|undefined|Infinity/.test(C.familia(e, r, q) + C.familia(e, r, q, true) + C.familiaHf(e, r, q) + C.familiaBarras(e, r, q))); });
});
// ninguna serie de cambios deja un cable imposible, ni en la solución ni en el dibujo del enunciado
{
  let sem = 7; const az = (a, b) => { sem = (sem * 16807) % 2147483647; return a + (b - a) * sem / 2147483647; }, Hi = require('../js/comun/historial.js');
  let avisos = 0;
  Ej.forEach((x) => {
    const h = new Hi(M.crear(x.datos), Mo.ajustar); assert.strictEqual(Mo.ajustar(h.estado, h.estado), null, x.id);
    for (let i = 0; i < 400; i += 1) {
      const uni = h.estado.carga.tipo === 'uniforme', l = uni ? [] : h.estado.carga.lista, q = l.length ? l[Math.floor(az(0, l.length - 1e-9))].id : null;
      const ops = [(e) => M.moverApoyo(e, az(2, 60), az(-30, 30)), (e) => M.cambiarDato(e, az(-20, 40)), (e) => M.cambiarTipoCarga(e, az(0, 1) < 0.5 ? 'uniforme' : 'puntuales'), (e) => (uni ? M.cambiarW(e, az(0.1, 50)) : M.cambiarP(e, q, az(0.1, 50))), (e) => (uni ? {} : M.moverCarga(e, q, az(0, 60))), (e) => (uni ? {} : M.anadirCarga(e)), (e) => (uni ? {} : M.borrarCarga(e, q)), (e) => (uni ? {} : M.cambiarTipoDato(e, ['izq', 'der', q][Math.floor(az(0, 2.999))], az(-3, 20)))];
      const r = h.aplicar(ops[Math.floor(az(0, 7.999))]);
      if (r.nota) avisos += 1;
      const e = h.estado, s = Mo.resolver(e, 1), L = M.luz(e), dy = M.desnivel(e);
      assert(s.valido, `${x.id} ${i}: ${s.motivo}`);
      const en = Pr.esquema(e);
      if (e.carga.tipo === 'uniforme') assert(en[1].f > 0 && en[1].f > -dy); else {
        const m = en.slice(1).map((b, j) => (b.f - en[j].f) / (b.x - en[j].x));
        m.slice(1).forEach((v, j) => assert(v < m[j] + 1e-9, `${x.id} ${i}: el enunciado no cuelga ${JSON.stringify(en)}`));
      }
      assert(s.H * L < 1e9);
    }
  });
  assert(avisos > 100);
}
console.log('modelo.test.js: correcto');
