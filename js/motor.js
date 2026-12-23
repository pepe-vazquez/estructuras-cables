/* =====================================================================
   Estructuras de cables · Motor de cálculo (sin DOM)
   Usa la viga biapoyada de la misma luz y las mismas cargas:
     flecha bajo la cuerda = M(x) / H.
   Es un camino distinto del que sigue el estudiante (js/didactica); las
   pruebas comprueban que los dos coinciden.
   Las profundidades f se miden hacia abajo desde A.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const M = (raiz.EC && raiz.EC.Modelo) || require('./modelo.js');
  const S = (raiz.EC && raiz.EC.Svg) || require('./comun/svg.js'), _t = S.t;
  const grados = (t) => Math.atan(t) * 180 / Math.PI;

  // Momento flector y reacciones de la viga biapoyada equivalente.
  function viga(e) {
    const L = M.luz(e);
    if (e.carga.tipo === 'uniforme') {
      const w = e.carga.w;
      return { A: w * L / 2, B: w * L / 2, M: (x) => w * x * (L - x) / 2 };
    }
    const l = e.carga.lista, A = l.reduce((s, c) => s + c.P * (L - c.x), 0) / L;
    return { A, B: l.reduce((s, c) => s + c.P, 0) - A, M: (x) => A * x - l.reduce((s, c) => s + (c.x < x ? c.P * (x - c.x) : 0), 0) };
  }

  const no = (motivo) => ({ valido: false, motivo });

  function resolver(e, version) {
    const L = M.luz(e), dy = M.desnivel(e), V = viga(e), d = e.dato, n = M.nombres(e);
    let H, xB = null;
    if (e.carga.tipo === 'uniforme') {
      const ya = d.valor, yc = d.valor + dy;
      if (ya <= 0) return no(_t('El punto más bajo debe quedar por debajo de A: la profundidad tiene que ser mayor que cero.'));
      if (yc <= 0) return no(_t('El punto más bajo debe quedar también por debajo de C. Con este desnivel hace falta más profundidad.'));
      const q = Math.sqrt(yc / ya);
      xB = L / (1 + q);
      H = e.carga.w * xB * xB / (2 * ya);
    } else if (d.tipo === 'flecha') {
      const c = e.carga.lista.find((k) => k.id === d.punto), s = d.valor + dy * c.x / L;
      if (s <= 1e-9) return no(_t`Con ese dato, ${n[c.id]} no queda por debajo de la recta que une los apoyos. Un cable con cargas hacia abajo siempre queda por debajo de ella: aumenta la flecha.`);
      H = V.M(c.x) / s;
    } else {
      const m = d.valor, s = d.lado === 'der' ? m - dy / L : m + dy / L;
      if (s <= 1e-9) return no(_t('Con esa pendiente, el tramo no queda por debajo de la recta que une los apoyos: aumenta la pendiente.'));
      H = (d.lado === 'der' ? V.B : V.A) / s;
    }
    const total = V.A + V.B, Va = V.A - H * dy / L, Vb = total - Va;
    const prof = (x) => V.M(x) / H - dy * x / L;
    const r = { valido: true, version, H, Va, Vb, total, prof, viga: V, xB };
    if (e.carga.tipo === 'uniforme') {
      r.puntos = [{ id: 'izq', x: 0, f: 0 }, { id: 'bajo', x: xB, f: d.valor }, { id: 'der', x: L, f: -dy }];
      r.extremos = [{ id: 'izq', V: Va }, { id: 'der', V: Vb }].map((q) => ({ id: q.id, V: q.V, T: Math.hypot(H, q.V), ang: grados(q.V / H) }));
      r.Tmax = Math.max(...r.extremos.map((q) => q.T));
      const q = Math.sqrt((d.valor + dy) / d.valor);
      r.otraRaiz = Math.abs(1 - q) < 1e-9 ? null : L / (1 - q);
    } else {
      r.puntos = [{ id: 'izq', x: 0, f: 0 }, ...e.carga.lista.map((c) => ({ id: c.id, x: c.x, f: prof(c.x) })), { id: 'der', x: L, f: -dy }];
      let v = Va;
      r.tramos = r.puntos.slice(1).map((b, i) => {
        const a = r.puntos[i];
        if (i) v -= e.carga.lista[i - 1].P;
        return { id: a.id + '-' + b.id, a: a.id, b: b.id, nombre: n[a.id] + n[b.id], dx: b.x - a.x, df: b.f - a.f, V: v, T: Math.hypot(H, v), ang: grados(Math.abs(v) / H), largo: Math.hypot(b.x - a.x, b.f - a.f) };
      });
      r.Tmax = Math.max(...r.tramos.map((t) => t.T));
    }
    return r;
  }

  // Menor valor del dato con el que el cable cuelga de forma natural. rel es la profundidad mínima del
  // cable, como fracción de la luz, bajo el apoyo más bajo (uniforme) o bajo la recta de los apoyos.
  function minimo(e, rel) {
    const L = M.luz(e), dy = M.desnivel(e), d = e.dato;
    if (d.tipo === 'bajo') return Math.max(0, -dy) + rel * L;
    const V = viga(e), H = Math.max(...e.carga.lista.map((c) => V.M(c.x))) / (rel * L);      // la H más alta admitida
    if (d.tipo === 'flecha') { const x = e.carga.lista.find((c) => c.id === d.punto).x; return V.M(x) / H - dy * x / L; }
    return d.lado === 'der' ? V.B / H + dy / L : V.A / H - dy / L;
  }

  // Tras cada cambio: si el dato ya no corresponde a un cable que cuelga, lo lleva al valor natural más
  // próximo. Al mover el propio dato, el cable se detiene en el límite; al mover apoyos o cargas, el dato
  // los acompaña con algo más de profundidad.   → aviso para mostrar, o null
  function ajustar(e, antes) {
    const lim = minimo(e, 0.01);
    if (!(e.dato.valor < lim - 1e-9)) return null;
    const suyo = antes.dato.tipo === e.dato.tipo && antes.dato.valor !== e.dato.valor, paso = e.dato.tipo === 'pendiente' ? 0.01 : 0.05, n = M.nombres(e);
    e.dato.valor = Math.round(Math.ceil((suyo ? lim : minimo(e, 0.05)) / paso - 1e-9) * paso * 1e6) / 1e6;
    const v = S.num(e.dato.valor, 2);
    const por = e.dato.tipo === 'bajo'
      ? _t`el punto más bajo tiene que quedar por debajo de los dos apoyos`
      : _t('un cable con cargas hacia abajo siempre queda por debajo de la recta que une los apoyos');
    return _t`Posición imposible: ${por}. ${e.dato.tipo === 'pendiente' ? _t('La pendiente dada') : _t`La flecha de ${n[e.dato.tipo === 'bajo' ? 'bajo' : e.dato.punto]}`} pasa a ${v}${e.dato.tipo === 'pendiente' ? '' : ' m'}.`;
  }

  const Motor = { resolver, viga, minimo, ajustar };
  raiz.EC = raiz.EC || {};
  raiz.EC.Motor = Motor;
  if (typeof module !== 'undefined') module.exports = Motor;
})(typeof window !== 'undefined' ? window : globalThis);
