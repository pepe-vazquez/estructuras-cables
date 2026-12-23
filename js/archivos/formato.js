/* =====================================================================
   Estructuras de cables · Archivos (sin DOM)
   Cable actual · JSON
     { app: 'estructuras-cables', v: 1, tipo: 'cable', name, unidades,
       cable: { luz, desnivel,
                carga: { tipo: 'puntuales', cargas: [{ punto: 'B', x, P }] } | { tipo: 'uniforme', w },
                dato:  { tipo: 'flecha', punto: 'C', valor } | { tipo: 'pendiente', apoyo: 'izquierdo' | 'derecho', valor }
                       | { tipo: 'punto más bajo', valor } },
       ejercicio: { ejemplo, parte, ocultar } }
     · Solo el enunciado: las soluciones se calculan siempre al abrirlo.
     · Los números van con toda su precisión y sin formato de idioma.
   Todos mis cables · JSON (copia de seguridad): { app, v, cables: [{ name, date, cable, ejercicio }] }
   Mis cables (este navegador): localStorage['cables.guardados.v1'], la misma lista.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const EC = raiz.EC || {};
  const _t = (EC.Svg || require('../comun/svg.js')).t;
  const M = EC.Modelo || require('../modelo.js');
  const Motor = EC.Motor || require('../motor.js');
  const APP = 'estructuras-cables', V = 1, CLAVE = 'cables.guardados.v1', MAX_NOMBRE = 60;
  const UNIDADES = { longitud: 'm', fuerza: 'kN', ejes: 'x hacia la derecha desde A; desnivel: altura del apoyo derecho sobre A; flechas hacia abajo desde A' };
  const num = (v) => typeof v === 'number' && Number.isFinite(v);

  function aCable(e) {
    const nom = M.nombres(e), d = e.dato;
    return {
      luz: M.luz(e), desnivel: M.desnivel(e),
      carga: e.carga.tipo === 'uniforme' ? { tipo: 'uniforme', w: e.carga.w } : { tipo: 'puntuales', cargas: e.carga.lista.map((q) => ({ punto: nom[q.id], x: q.x, P: q.P })) },
      dato: d.tipo === 'flecha' ? { tipo: 'flecha', punto: nom[d.punto], valor: d.valor } : d.tipo === 'pendiente' ? { tipo: 'pendiente', apoyo: d.lado === 'izq' ? 'izquierdo' : 'derecho', valor: d.valor } : { tipo: 'punto más bajo', valor: d.valor }
    };
  }

  // → { estado } comprobado, o { error } sin tocar nada
  function deCable(c) {
    const mal = (error) => ({ error });
    if (!c || typeof c !== 'object' || !c.carga || !c.dato) return mal(_t('Al archivo le faltan datos del cable.'));
    const { luz: L, desnivel: dy, carga: q, dato: d } = c;
    if (!num(L) || L < M.SEP || L > M.MAX_L || !num(dy) || Math.abs(dy) > M.MAX_L) return mal(_t('Los apoyos del archivo no son válidos.'));
    if (!num(d.valor) || Math.abs(d.valor) > 1e4) return mal(_t('El dato adicional del archivo no es válido.'));
    let datos;
    if (q.tipo === 'uniforme') {
      if (!num(q.w) || q.w <= 0 || q.w > 1e6) return mal(_t('Hay una carga con datos no válidos.'));
      if (d.tipo !== 'punto más bajo') return mal(_t('El dato adicional del archivo no es válido.'));
      datos = { L, desnivel: dy, w: q.w, bajo: d.valor };
    } else if (q.tipo === 'puntuales') {
      const l = q.cargas;
      if (!Array.isArray(l) || !l.length || l.length > M.MAX_CARGAS || !l.every((k) => k && num(k.x) && num(k.P) && k.P > 0 && k.P <= 1e6)) return mal(_t('Hay una carga con datos no válidos.'));
      const xs = [0, ...l.map((k) => k.x), L];
      if (xs.some((x, i) => i && x - xs[i - 1] < M.SEP - 1e-9)) return mal(_t('Dos puntos del cable deben estar separados al menos 0,50 m en horizontal.'));
      datos = { L, desnivel: dy, cargas: l.map((k) => [k.x, k.P]) };
      const i = typeof d.punto === 'string' && d.punto.length === 1 ? d.punto.charCodeAt(0) - 66 : -1;
      if (d.tipo === 'flecha' && i >= 0 && i < l.length) datos.flecha = [i, d.valor];
      else if (d.tipo === 'pendiente' && (d.apoyo === 'izquierdo' || d.apoyo === 'derecho')) datos.pendiente = [d.apoyo === 'izquierdo' ? 'izq' : 'der', d.valor];
      else return mal(_t('El dato adicional del archivo no es válido.'));
    } else return mal(_t('Hay una carga con datos no válidos.'));
    const estado = M.crear(datos), r = Motor.resolver(estado, 0);
    return r.valido ? { estado } : mal(r.motivo);
  }

  function limpiarEjercicio(x) {
    x = x && typeof x === 'object' ? x : {};
    return { ejemplo: typeof x.ejemplo === 'string' ? x.ejemplo.slice(0, 20) : null, parte: x.parte === 'izq' || x.parte === 'der' ? x.parte : null, ocultar: x.ocultar !== false };
  }

  const textoCable = (e, ejercicio, name) => JSON.stringify({ app: APP, v: V, tipo: 'cable', name, unidades: UNIDADES, cable: aCable(e), ejercicio }, null, 1);
  const textoCopia = (lista) => JSON.stringify({ app: APP, v: V, cables: lista }, null, 1);

  // → { tipo: 'cable', nombre, estado, ejercicio } | { tipo: 'copia', lista, malas } | { error }
  function leerJSON(texto) {
    const ajeno = { error: _t('No se ha podido leer el archivo: debe ser un archivo exportado desde esta página.') };
    let o;
    try { o = JSON.parse(String(texto).replace(/^\uFEFF/, '')); } catch (_) { return ajeno; }
    if (!o || typeof o !== 'object') return ajeno;
    if (o.app && o.app !== APP) return { error: _t('Es un archivo de otra aplicación de estructuras y no describe un cable: no se puede abrir aquí.') };
    if (o.app !== APP || !Number.isInteger(o.v) || o.v < 1) return ajeno;
    if (o.v > V) return { error: _t('El archivo es de una versión más moderna de la aplicación. Actualiza la página.') };
    if (Array.isArray(o.cables)) {
      const lista = [];
      o.cables.forEach((it) => {
        const r = it && typeof it.name === 'string' && it.name.trim() ? deCable(it.cable) : { error: 1 };
        if (!r.error) lista.push({ name: it.name.trim().slice(0, MAX_NOMBRE), date: String(it.date || '').slice(0, 30), cable: aCable(r.estado), ejercicio: limpiarEjercicio(it.ejercicio) });
      });
      return lista.length ? { tipo: 'copia', lista, malas: o.cables.length - lista.length } : { error: _t('La copia de seguridad no contiene ningún cable válido.') };
    }
    const r = deCable(o.cable);
    return r.error ? r : { tipo: 'cable', nombre: typeof o.name === 'string' ? o.name.trim().slice(0, MAX_NOMBRE) : '', estado: r.estado, ejercicio: limpiarEjercicio(o.ejercicio) };
  }

  // Restaurar una copia: lo idéntico se salta y un nombre repetido con otro cable pasa a «nombre (2)».
  function fusionar(actual, entrantes) {
    const lista = actual.slice(), clave = (it) => JSON.stringify(it.cable);
    let nuevas = 0, renombradas = 0;
    entrantes.forEach((it) => {
      const base = it.name.slice(0, MAX_NOMBRE - 6), mismo = (q) => q === it.name || (q.startsWith(base + ' (') && /\(\d+\)$/.test(q));
      if (lista.some((z) => mismo(z.name) && clave(z) === clave(it))) return;
      let name = it.name, k = 2;
      while (lista.some((z) => z.name === name)) { name = `${base} (${k})`; k += 1; }
      if (name !== it.name) renombradas += 1;
      lista.push({ ...it, name });
      nuevas += 1;
    });
    return { lista, nuevas, renombradas };
  }

  // Lista guardada en el navegador: lo que no se entiende se ignora.
  function leerGuardados(texto) {
    let a;
    try { a = JSON.parse(texto || '[]'); } catch (_) { return []; }
    return Array.isArray(a) ? a.filter((it) => it && typeof it.name === 'string' && !deCable(it.cable).error) : [];
  }

  const nombreArchivo = (s, def) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _.-]+/g, '').trim().replace(/\s+/g, '_') || def;

  const Archivos = { APP, V, CLAVE, MAX_NOMBRE, aCable, deCable, limpiarEjercicio, textoCable, textoCopia, leerJSON, fusionar, leerGuardados, nombreArchivo };
  raiz.EC = raiz.EC || {};
  raiz.EC.Archivos = Archivos;
  if (typeof module !== 'undefined') module.exports = Archivos;
})(typeof window !== 'undefined' ? window : globalThis);
