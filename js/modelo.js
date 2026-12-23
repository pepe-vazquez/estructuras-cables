/* =====================================================================
   Estructuras de cables · Modelo del problema (sin DOM ni cálculo)
   Unidades: m y kN. Eje x hacia la derecha, eje y hacia arriba.

   Estado:
     apoyos: { izq: { id, x: 0, y: 0 }, der: { id, x, y } }   A es siempre el origen
     carga:  { tipo: 'puntuales', lista: [{ id, x, P }] }     verticales hacia abajo, P > 0
             { tipo: 'uniforme', w }                          kN por metro de proyección
                                                              horizontal, en todo el vano
     dato:   dato adicional que determina el cable, además de los apoyos y las cargas
             { tipo: 'flecha', punto: idCarga, valor }        profundidad bajo A
             { tipo: 'pendiente', lado: 'izq' | 'der', valor } tangente del tramo extremo
             { tipo: 'bajo', valor }                          profundidad del punto más bajo

   Las flechas desconocidas no se guardan: son resultados.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const _t = ((raiz.EC && raiz.EC.Svg) || require('./comun/svg.js')).t;
  const SEP = 0.5;            // separación horizontal mínima entre puntos (m)
  const MAX_CARGAS = 8;
  const MAX_L = 500;
  const LETRAS = 'ABCDEFGHIJKLMNOP';
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  const num = (v) => typeof v === 'number' && Number.isFinite(v);

  function crear(d) {
    const e = {
      apoyos: { izq: { id: 'n1', x: 0, y: 0 }, der: { id: 'n2', x: d.L, y: d.desnivel || 0 } },
      carga: null, dato: null, siguiente: 3
    };
    if (d.w !== undefined) {
      e.carga = { tipo: 'uniforme', w: d.w };
      e.dato = { tipo: 'bajo', valor: d.bajo };
    } else {
      e.carga = { tipo: 'puntuales', lista: d.cargas.map(([x, P]) => ({ id: 'n' + e.siguiente++, x, P })) };
      e.dato = d.flecha
        ? { tipo: 'flecha', punto: e.carga.lista[d.flecha[0]].id, valor: d.flecha[1] }
        : { tipo: 'pendiente', lado: d.pendiente[0], valor: d.pendiente[1] };
    }
    return e;
  }

  // Puntos con nombre, de izquierda a derecha. En carga uniforme, B es el punto más bajo.
  function nombres(e) {
    const ids = e.carga.tipo === 'uniforme' ? ['izq', 'bajo', 'der'] : ['izq', ...e.carga.lista.map((c) => c.id), 'der'];
    const m = {};
    ids.forEach((id, i) => { m[id] = LETRAS[i]; });
    return m;
  }

  const luz = (e) => e.apoyos.der.x;
  const desnivel = (e) => e.apoyos.der.y;
  const abscisas = (e) => [0, ...(e.carga.tipo === 'puntuales' ? e.carga.lista.map((c) => c.x) : []), luz(e)];

  /* ---------- operaciones ---------- */

  function moverCarga(e, id, x) {
    const l = e.carga.lista, i = l.findIndex((c) => c.id === id);
    if (i < 0 || !num(x)) return { error: _t('Escribe un número.') };
    const a = i ? l[i - 1].x : 0, b = i < l.length - 1 ? l[i + 1].x : luz(e);
    if (x < a + SEP - 1e-9 || x > b - SEP + 1e-9) return { error: _t('Dos puntos del cable deben estar separados al menos 0,50 m en horizontal.') };
    l[i].x = r6(x);
    return {};
  }

  // Cambia la distancia entre dos puntos consecutivos: se desplaza todo lo que queda a la derecha.
  function cambiarDistancia(e, i, valor) {
    const xs = abscisas(e);
    if (!num(valor) || valor < SEP) return { error: _t('La distancia debe ser de 0,50 m como mínimo.') };
    const d = valor - (xs[i + 1] - xs[i]);
    if (luz(e) + d > MAX_L) return { error: _t('La luz máxima es de 500 m.') };
    if (e.carga.tipo === 'puntuales') e.carga.lista.forEach((c, j) => { if (j >= i) c.x = r6(c.x + d); });
    e.apoyos.der.x = r6(luz(e) + d);
    return {};
  }

  function moverApoyo(e, x, y) {
    const xs = abscisas(e);
    if (!num(x) || !num(y)) return { error: _t('Escribe un número.') };
    if (x < xs[xs.length - 2] + SEP - 1e-9) return { error: _t('El apoyo derecho debe quedar a la derecha de todas las cargas, a 0,50 m como mínimo.') };
    if (x > MAX_L) return { error: _t('La luz máxima es de 500 m.') };
    e.apoyos.der.x = r6(x);
    e.apoyos.der.y = r6(y);
    return {};
  }

  function cambiarP(e, id, P) {
    const c = e.carga.lista.find((q) => q.id === id);
    if (!c || !num(P) || P <= 0) return { error: _t('La carga debe ser mayor que cero: el cable solo admite cargas verticales hacia abajo.') };
    c.P = r6(P);
    return {};
  }

  function anadirCarga(e, x, P) {
    const l = e.carga.lista;
    if (l.length >= MAX_CARGAS) return { error: _t('El máximo es de 8 cargas.') };
    if (x === undefined) {
      // en el centro del hueco más ancho
      const xs = abscisas(e);
      let k = 0;
      for (let i = 1; i < xs.length - 1; i += 1) if (xs[i + 1] - xs[i] > xs[k + 1] - xs[k] + 1e-9) k = i;
      if (xs[k + 1] - xs[k] < 2 * SEP) return { error: _t('No queda sitio para otra carga: aumenta la luz.') };
      x = (xs[k] + xs[k + 1]) / 2;
    }
    if (abscisas(e).some((a) => Math.abs(a - x) < SEP - 1e-9) || x < 0 || x > luz(e)) return { error: _t('Dos puntos del cable deben estar separados al menos 0,50 m en horizontal.') };
    const c = { id: 'n' + e.siguiente++, x: r6(x), P: P || 5 };
    l.push(c);
    l.sort((a, b) => a.x - b.x);
    return { id: c.id };
  }

  function borrarCarga(e, id) {
    const l = e.carga.lista, i = l.findIndex((c) => c.id === id);
    if (i < 0) return {};
    if (l.length === 1) return { error: _t('El cable necesita al menos una carga.') };
    l.splice(i, 1);
    if (e.dato.tipo === 'flecha' && e.dato.punto === id) e.dato.punto = l[Math.min(i, l.length - 1)].id;
    return {};
  }

  function cambiarW(e, w) {
    if (!num(w) || w <= 0) return { error: _t('La carga debe ser mayor que cero.') };
    e.carga.w = r6(w);
    return {};
  }

  // clave: 'izq', 'der' (pendiente de ese tramo) o el id de una carga (su flecha).
  function cambiarTipoDato(e, clave, valor) {
    if (!num(valor)) return { error: _t('Escribe un número.') };
    e.dato = clave === 'izq' || clave === 'der'
      ? { tipo: 'pendiente', lado: clave, valor: r6(valor) }
      : { tipo: 'flecha', punto: clave, valor: r6(valor) };
    return {};
  }

  function cambiarDato(e, valor) {
    if (!num(valor)) return { error: _t('Escribe un número.') };
    e.dato.valor = r6(valor);
    return {};
  }

  function cambiarTipoCarga(e, tipo) {
    if (tipo === e.carga.tipo) return {};
    const L = luz(e), prof = Math.max(1, Math.round(L / 5), 1 - Math.min(0, Math.floor(desnivel(e))));
    if (tipo === 'uniforme') {
      e.carga = { tipo, w: 5 };
      e.dato = { tipo: 'bajo', valor: prof };
    } else {
      const c = { id: 'n' + e.siguiente++, x: r6(L / 2), P: 10 };
      e.carga = { tipo, lista: [c] };
      e.dato = { tipo: 'flecha', punto: c.id, valor: prof };
    }
    return {};
  }

  const Modelo = { SEP, MAX_CARGAS, MAX_L, crear, nombres, luz, desnivel, abscisas, moverCarga, cambiarDistancia, moverApoyo, cambiarP, anadirCarga, borrarCarga, cambiarW, cambiarTipoDato, cambiarDato, cambiarTipoCarga };
  raiz.EC = raiz.EC || {};
  raiz.EC.Modelo = Modelo;
  if (typeof module !== 'undefined') module.exports = Modelo;
})(typeof window !== 'undefined' ? window : globalThis);
