/* =====================================================================
   Estructuras de cables · Práctica (sin DOM)
   Estado de la práctica, independiente del problema y de la vista: qué se
   ha descubierto, qué pistas están abiertas y qué camino se ha elegido.

   Todo lo que se puede tapar tiene un identificador estable:
     magnitudes  'H', 'Va', 'Vb', 'xB', 'f:<punto>', 'T:<tramo>', 'ang:<tramo>'
     renglones   '<paso>/<renglón>', por ejemplo 'parte/num'
   Dibujo, croquis, tablas y textos preguntan siempre a esVisible(id).

   El progreso se guarda por enunciado: si se cambia un dato empieza de nuevo,
   y al deshacer el cambio se recupera.
   ===================================================================== */
(function (raiz) {
  'use strict';

  class Practica {
    constructor() {
      this.ocultar = true;
      this.opciones = { parte: null, comp: {} };
      this.guardado = new Map();
      this.abrir('');
    }

    // clave: el enunciado escrito como texto.
    abrir(clave) {
      this.clave = clave;
      if (!this.guardado.has(clave)) {
        if (this.guardado.size > 100) this.guardado.delete(this.guardado.keys().next().value);
        this.guardado.set(clave, { vistos: new Set(), pistas: new Set() });
      }
      const g = this.guardado.get(clave);
      this.vistos = g.vistos;
      this.pistas = g.pistas;
    }

    get empezada() { return this.vistos.size > 0; }
    esVisible(id) { return !this.ocultar || this.vistos.has(id); }

    // Descubrir un renglón descubre también las magnitudes que lleva escritas.
    revelar(item) {
      this.vistos.add(item.id);
      (item.usa || []).forEach((m) => this.vistos.add(m));
    }

    verPaso(paso) { paso.items.forEach((i) => this.revelar(i)); }
    verTodo(pasos) { pasos.forEach((p) => this.verPaso(p)); }
    pista(id) { if (this.pistas.has(id)) this.pistas.delete(id); else this.pistas.add(id); }
    reiniciar() { this.vistos.clear(); this.pistas.clear(); }
  }

  // Forma del enunciado: una curva orientativa que pasa por los apoyos y por el punto conocido. Es
  // fija y no usa las cargas ni la solución: dice «poligonal colgada», no cuánto baja cada punto.
  function esquema(e) {
    const L = e.apoyos.der.x, dy = e.apoyos.der.y, d = e.dato;
    if (e.carga.tipo === 'uniforme') return [{ id: 'izq', x: 0, f: 0, dato: true }, { id: 'bajo', x: L / 2, f: d.valor, dato: false }, { id: 'der', x: L, f: -dy, dato: true }];
    const l = e.carga.lista, q = d.tipo === 'flecha' ? l.find((c) => c.id === d.punto) : l[d.lado === 'izq' ? 0 : l.length - 1];
    const fq = d.tipo === 'flecha' ? d.valor : d.lado === 'izq' ? d.valor * q.x : -dy + d.valor * (L - q.x);
    const cuerda = (x) => -dy * x / L, k = (fq - cuerda(q.x)) / (q.x * (L - q.x));
    return [{ id: 'izq', x: 0, f: 0, dato: true }, ...l.map((c) => ({ id: c.id, x: c.x, f: c === q ? fq : cuerda(c.x) + k * c.x * (L - c.x), dato: c === q })), { id: 'der', x: L, f: -dy, dato: true }];
  }

  // Forma que se puede dibujar sin revelar nada: lo dado y lo descubierto, en su sitio; lo demás,
  // como en el enunciado.   → { puntos: [{ id, x, f, conocido }], completa }
  function forma(e, r, visible) {
    const ok = !!r && r.valido, uni = e.carga.tipo === 'uniforme';
    const puntos = esquema(e).map((q) => {
      if (q.dato) return { id: q.id, x: q.x, f: q.f, conocido: true };
      if (ok && visible(uni ? 'xB' : 'f:' + q.id)) return { id: q.id, x: uni ? r.xB : q.x, f: uni ? q.f : r.prof(q.x), conocido: true };
      return { id: q.id, x: q.x, f: q.f, conocido: false };
    });
    return { puntos, completa: ok && puntos.every((q) => q.conocido) };
  }

  Practica.esquema = esquema;
  Practica.forma = forma;
  raiz.EC = raiz.EC || {};
  raiz.EC.Practica = Practica;
  if (typeof module !== 'undefined') module.exports = Practica;
})(typeof window !== 'undefined' ? window : globalThis);
