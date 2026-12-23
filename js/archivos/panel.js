/* =====================================================================
   Estructuras de cables · Mis cables, exportar, importar y PDF (página)
   El mismo panel que Articuladas e Inercias: nombre y «Guardar» (con
   «¿Sobrescribir?»), papelera (con «¿Borrar?»), menú «Exportar» e «Importar».
   Un cable abierto sustituye al actual como un paso que se puede deshacer.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const { app, Archivos: Ar, Svg: S, Modelo: M, Practica, Cable, PDF } = raiz.EC, _t = S.t;
  const $ = (id) => document.getElementById(id), n = (v) => S.num(v, 2);
  let memoria = null;       // si el navegador no deja guardar, la lista vive solo en esta sesión
  let actual = null;        // nombre del cable guardado que está en el editor
  let guardado = null;      // { name, key }: lo último guardado o abierto, para «Guardado ✓»
  let reloj = 0;

  function lista() {
    if (memoria) return memoria;
    try { return Ar.leerGuardados(localStorage.getItem(Ar.CLAVE)); } catch (_) { return []; }
  }
  function guardarLista(a) {
    try { localStorage.setItem(Ar.CLAVE, JSON.stringify(a)); memoria = null; return true; } catch (_) { memoria = a; return false; }
  }
  function nota(t, err) {
    const el = $('bmsg');
    el.textContent = t; el.hidden = !t; el.classList.toggle('err', !!err);
    clearTimeout(reloj);
    if (t) reloj = setTimeout(() => { el.hidden = true; }, 9000);
  }
  const NO_FIJO = () => ' ' + _t('Este navegador no permite guardar de forma permanente: expórtalo como archivo JSON para no perderlo.');
  const clave = () => JSON.stringify(Ar.aCable(app.hist.estado));
  const nombre = () => $('msname').value.trim();
  const titulo = () => { const e = app.ejemplo(); return e ? _t(e.ej.nombre) : ''; };
  const ejercicio = () => { const e = app.ejemplo(); return { ejemplo: e ? e.ej.id : null, parte: app.practica.opciones.parte, ocultar: app.practica.ocultar }; };

  /* ---------- mis cables ---------- */
  function opciones() {
    const a = lista();
    return `<optgroup label="${_t('Mis cables')}">${a.length ? a.map((it, i) => `<option value="u:${i}">${S.esc(it.name)} · ${it.cable.carga.tipo === 'uniforme' ? _t('carga uniforme') : it.cable.carga.cargas.length === 1 ? _t('1 carga') : _t`${it.cable.carga.cargas.length} cargas`}</option>`).join('') : `<option value="" disabled>${_t('Aún no hay cables guardados')}</option>`}</optgroup>`;
  }
  function estado() {
    const b = $('mssave'), del = $('msdel'), nm = nombre(), limpio = !!guardado && guardado.name === nm && guardado.key === clave();
    if (!b.hidden) {
      b.disabled = limpio; b.classList.toggle('saved', limpio);
      b.textContent = limpio ? _t('Guardado ✓') : _t('Guardar');
      b.title = limpio ? _t('No hay cambios desde la última vez que lo guardaste') : _t('Guardar en «Mis cables» de este navegador');
    }
    del.hidden = b.hidden || !(actual && lista().some((z) => z.name === actual));
    if (!del.hidden) { del.title = _t`Borrar «${actual}» de mis cables`; del.setAttribute('aria-label', del.title); }
  }
  function normal() { $('mssave').hidden = false; $('mscf').hidden = true; $('msdcf').hidden = true; delete $('mssave').dataset.c; estado(); }
  function abrir(e, ej, nm) { normal(); $('msname').value = String(nm || '').slice(0, Ar.MAX_NOMBRE); app.abrirEstado(e, ej); }

  function cargar(i) {
    const it = lista()[i], r = it && Ar.deCable(it.cable);
    if (!r || r.error) return;
    abrir(r.estado, Ar.limpiarEjercicio(it.ejercicio), it.name);
    actual = it.name; guardado = { name: it.name, key: clave() };
    app.pintarLista(); estado();
    nota(_t`Abierto «${it.name}».`);
  }
  function guardar() {
    const nm = nombre(), sb = $('mssave');
    if (!nm) { nota(_t('Escribe un nombre para guardar el cable en el navegador.'), true); $('msname').focus(); return; }
    const a = lista().slice(), d = new Date(), k = a.findIndex((z) => z.name === nm);
    if (k >= 0 && sb.dataset.c !== '1') {
      sb.hidden = true; $('msdel').hidden = true; $('mscf').hidden = false;
      nota(_t`Ya existe un cable llamado «${nm}». ¿Quieres sobrescribirlo con el actual?`, true);
      $('msyes').focus();
      return;
    }
    const it = { name: nm, date: d.toISOString().slice(0, 16).replace('T', ' '), cable: Ar.aCable(app.hist.estado), ejercicio: ejercicio() };
    if (k >= 0) a[k] = it; else a.push(it);
    const ok = guardarLista(a);
    actual = nm; guardado = { name: nm, key: clave() };
    normal(); app.pintarLista();
    nota((k >= 0 ? _t`Actualizado «${nm}».` : _t`Guardado «${nm}».`) + (ok ? '' : NO_FIJO()), !ok);
  }
  $('mssave').addEventListener('click', guardar);
  $('msname').addEventListener('input', normal);
  $('msname').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); guardar(); } });
  $('msyes').addEventListener('click', () => { $('mssave').dataset.c = '1'; guardar(); });
  $('msno').addEventListener('click', () => { normal(); nota(_t('No se ha guardado. Cambia el nombre para guardarlo como un cable nuevo.')); $('msname').focus(); });
  $('msdel').addEventListener('click', () => { $('mssave').hidden = true; $('msdel').hidden = true; $('msdcf').hidden = false; nota(_t`¿Seguro que quieres borrar «${actual}» de mis cables? El cable seguirá en el editor.`, true); $('msdno').focus(); });
  $('msdno').addEventListener('click', () => { normal(); nota(_t('No se ha borrado nada.')); });
  $('msdyes').addEventListener('click', () => {
    const nm = actual;
    guardarLista(lista().filter((z) => z.name !== nm));
    actual = null; guardado = null;
    normal(); app.pintarLista();
    nota(_t`Borrado «${nm}» de mis cables. El cable sigue en el editor.`);
  });

  /* ---------- descargar ---------- */
  // Con la herramienta de descargas del visor que aloja la página, si la hay, o con un enlace.
  const visor = (() => { try { return raiz.claude && typeof raiz.claude.use === 'function' ? raiz.claude.use('downloads').catch(() => null) : Promise.resolve(null); } catch (_) { return Promise.resolve(null); } })();
  async function descargar(filename, data, type) {
    const dl = await Promise.race([visor, new Promise((r) => setTimeout(r, 6000, null))]);
    try {
      if (dl) { await dl.save({ filename, data }); return ''; }
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type }));
      a.href = u; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      return '';
    } catch (e) { return e && e.code === 'declined' ? _t('Descarga cancelada.') : _t('No se ha podido descargar el archivo en esta vista.'); }
  }
  async function exportarUno() {
    const fn = Ar.nombreArchivo(nombre() || titulo(), _t('cable')) + '.json';
    const err = await descargar(fn, Ar.textoCable(app.hist.estado, ejercicio(), nombre() || titulo()), 'application/json');
    nota(err || _t`Descargado «${fn}» (solo el cable actual).`, !!err);
  }
  async function exportarTodos() {
    const a = lista(), fn = _t('mis-cables') + '.json';
    if (!a.length) { nota(_t('No hay cables guardados que exportar.'), true); return; }
    const err = await descargar(fn, Ar.textoCopia(a), 'application/json');
    nota(err || (a.length === 1 ? _t`Descargado «${fn}»: copia del cable guardado.` : _t`Descargado «${fn}»: copia de los ${a.length} cables guardados.`), !!err);
  }
  function menu(on) { $('msmenu').hidden = !on; $('msexp').setAttribute('aria-expanded', on); }
  $('msexp').addEventListener('click', (ev) => { ev.stopPropagation(); menu($('msmenu').hidden); if (!$('msmenu').hidden && !ev.detail) $('msmenu').querySelector('button').focus(); });
  $('msmenu').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-x]');
    if (!b) return;
    menu(false);
    ({ one: exportarUno, json: exportarTodos, pdf: abrirPDF })[b.dataset.x]();
  });
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.mexp')) menu(false); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !$('msmenu').hidden) { menu(false); $('msexp').focus(); } });

  /* ---------- importar ---------- */
  // El archivo se comprueba entero antes de tocar nada.
  function importar(archivo, texto) {
    const r = Ar.leerJSON(texto);
    if (r.error) { nota(r.error, true); return; }
    if (r.tipo === 'copia') {
      const f = Ar.fusionar(lista(), r.lista), ok = guardarLista(f.lista), t = [f.nuevas === 0 ? _t('No había cables nuevos que importar.') : f.nuevas === 1 ? _t('Copia importada: 1 cable añadido a Mis cables.') : _t`Copia importada: ${f.nuevas} cables añadidos a Mis cables.`];
      if (f.renombradas) t.push(_t('Los que tenían el nombre de otro guardado se han añadido con un número: «nombre (2)».'));
      if (r.malas) t.push(_t`Se han ignorado ${r.malas} entradas no válidas.`);
      app.pintarLista(); estado();
      nota(t.join(' ') + (ok ? '' : NO_FIJO()), !ok);
      return;
    }
    const nm = r.nombre || archivo.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim();
    actual = null; guardado = null;
    abrir(r.estado, r.ejercicio, nm);
    nota(_t`Importado el cable «${nm}». Pulsa Guardar si quieres tenerlo en Mis cables.`);
  }
  $('msimpb').addEventListener('click', () => $('msimp').click());
  $('msimp').addEventListener('change', async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    let texto = null;
    try { texto = await f.text(); } catch (_) { nota(_t('No se ha podido leer el archivo.'), true); }
    ev.target.value = '';
    if (texto !== null) importar(f.name, texto);
  });

  /* ---------- ejercicio en PDF ---------- */
  const casillas = () => [...document.querySelectorAll('#pdfdlg [data-pb]')];
  function abrirPDF() {
    const r = app.resultado(), oculto = app.practica.ocultar;
    casillas().forEach((c) => { c.disabled = !r.valido; c.checked = r.valido && !oculto; c.closest('label').classList.toggle('dis', !r.valido); });
    $('pdfon').textContent = !r.valido ? r.motivo : oculto ? _t('Los resultados están ocultos: marca los apartados de la solución que quieras incluir. Sin ninguno, se descarga solo el enunciado.') : _t('Desmarca todos los apartados para descargar solo el enunciado.');
    $('pdferr').textContent = '';
    $('pdfdlg').hidden = false;
    $('pdfgo').disabled = false; $('pdfgo').textContent = _t('Generar PDF');
    $('pdfgo').focus();
  }
  const cerrarPDF = () => { $('pdfdlg').hidden = true; $('msexp').focus(); };
  $('pdfno').addEventListener('click', cerrarPDF);
  $('pdfdlg').addEventListener('click', (ev) => { if (ev.target === $('pdfdlg')) cerrarPDF(); });
  $('pdfdlg').addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { cerrarPDF(); return; }
    if (ev.key !== 'Tab') return;
    const f = [...$('pdfdlg').querySelectorAll('input:not(:disabled),button:not(:disabled)')], i = ev.shiftKey ? 0 : f.length - 1;
    if (document.activeElement === f[i]) { ev.preventDefault(); f[f.length - 1 - i].focus(); }
  });

  function datosPDF(sel) {
    const e = app.hist.estado, r = app.resultado(), nom = M.nombres(e), uni = e.carga.tipo === 'uniforme', d = e.dato, ej = app.ejemplo();
    const h = (t) => PDF.htmlSegs(t), T = (t) => ({ segs: h(t), th: true }), TD = (t) => ({ segs: h(t), th: true, der: true }), C = (t) => ({ segs: h(t) }), D = (t) => ({ segs: h(t), der: true });
    const W = 760, H = 440, dibujo = (ver, capas) => ({ W, H, svg: Cable.pintar(e, r, ver, Object.assign({ W, H, sel: null, ver: capas }, Cable.marco(e, r, ver, W, H))) });
    const capas = { cargas: true, cotas: true, reacciones: true, angulos: true, tracciones: true };
    const modificado = ej && !app.igualAlEjemplo(), nm = nombre(), t0 = ej ? (modificado ? _t`Modificación de «${titulo()}»` : titulo()) : '';
    const letraD = d.tipo === 'flecha' ? nom[d.punto] : nom.bajo;
    const dato = d.tipo === 'flecha' ? _t`Dato adicional: f<sub>${letraD}</sub> = ${n(d.valor)} m, la profundidad de ${letraD} bajo la horizontal de A.`
      : d.tipo === 'bajo' ? _t`Dato adicional: f<sub>B</sub> = ${n(d.valor)} m, la profundidad del punto más bajo, B, bajo la horizontal de A.`
        : _t`Dato adicional: la tangente del ángulo del tramo ${d.lado === 'izq' ? nom.izq + nom[e.carga.lista[0].id] : nom[e.carga.lista[e.carga.lista.length - 1].id] + nom.der} con la horizontal vale ${S.num(d.valor, 4)}.`;
    const filas = [[T(_t('Punto')), TD('x (m)'), TD('y (m)'), T(_t('Carga'))], [C('<b>A</b>'), D(n(0)), D(n(0)), C(_t('apoyo fijo'))]];
    if (uni) filas.push([C('<b>B</b>'), D('?'), D(n(-d.valor)), C(_t('punto más bajo'))]);
    else e.carga.lista.forEach((q) => filas.push([C(`<b>${nom[q.id]}</b>`), D(n(q.x)), D(d.punto === q.id ? n(-d.valor) : '?'), C(`${n(q.P)} kN`)]));
    filas.push([C(`<b>${nom.der}</b>`), D(n(M.luz(e))), D(n(M.desnivel(e))), C(_t('apoyo fijo'))]);
    const sentido = (v, a, b) => (v < -5e-3 ? a : b);
    const reac = r.valido && [[T(_t('Reacción')), TD(_t('Valor (kN)')), T(_t('Sentido'))],
      [C('H'), D(n(r.H)), C(_t('horizontal, hacia fuera en los dos apoyos'))],
      ...[['izq', r.Va], ['der', r.Vb]].map(([id, v]) => [C(`${nom[id]}<sub>y</sub>`), D(n(Math.abs(v))), C(sentido(v, _t('hacia abajo'), _t('hacia arriba')))])];
    const puntos = r.valido && [[T(_t('Punto')), TD('x (m)'), TD(_t('Profundidad bajo A (m)'))], ...r.puntos.map((q) => [C(`<b>${nom[q.id]}</b>`), D(n(q.x)), D(n(q.f))])];
    const tramos = r.valido && (uni
      ? [[T(_t('Punto')), TD('T (kN)'), TD('α (°)'), TD('V (kN)')], ...r.extremos.map((q) => [C(`<b>${nom[q.id]}</b>${Math.abs(q.T - r.Tmax) < 1e-6 ? ' · ' + _t('máx.') : ''}`), D(n(q.T)), D(n(q.ang)), D(n(Math.abs(q.V)))]), [C(`<b>B</b> · ${_t('mín.')}`), D(n(r.H)), D(n(0)), D(n(0))]]
      : [[T(_t('Tramo')), TD('T (kN)'), TD('α (°)'), TD('V (kN)'), TD(_t('Longitud (m)'))], ...r.tramos.map((t) => [C(`<b>${t.nombre}</b>${Math.abs(t.T - r.Tmax) < 1e-6 ? ' · ' + _t('máx.') : ''}`), D(n(t.T)), D(n(t.ang)), D(n(Math.abs(t.V))), D(n(t.largo))])]);
    return {
      sel, nombre: nm || titulo(), titulo: [t0, nm !== t0 ? nm : ''].filter(Boolean).join(' · '),
      enunciado: [_t('La figura muestra un cable colgado de dos apoyos fijos, con cargas verticales y peso propio despreciable. El trazo rojo es orientativo: la forma real está por determinar. Las cotas están en m y las cargas en kN.'), ...(ej && !modificado ? ej.ej.texto.slice(0, -1).map((q) => S.esc(_t(q))) : [])].join(' '),
      enunciadoSVG: dibujo(() => false, capas), finalSVG: sel.T && dibujo(() => true, capas),
      datos: filas, dato,
      pide: uni ? [_t('La posición del punto más bajo y la tracción horizontal H.'), _t('Las reacciones en los dos apoyos.'), _t('La tracción máxima y la mínima del cable, y dónde se producen.')]
        : [_t('Las reacciones en los dos apoyos.'), _t('La posición de todos los puntos del cable.'), _t('La tracción de cada tramo y su ángulo con la horizontal.'), _t('El polígono de fuerzas.')],
      tablas: r.valido ? [reac, puntos, tramos] : [],
      leyenda: _t('En rojo a trazos, el cable del enunciado; en azul, el cable resuelto, más grueso cuanto mayor es la tracción. V es la componente vertical de la tracción.'),
      version: document.querySelector('h1 .ver').textContent
    };
  }

  // Los apartados se leen de la página: si están ocultos, se pintan mientras dura la lectura.
  function componer(sel) {
    const p = app.practica, antes = p.ocultar;
    p.ocultar = false; app.pintarPasos();
    let datos;
    try { datos = PDF.capturar(datosPDF(sel)); } finally { p.ocultar = antes; app.pintarPasos(); }
    return PDF.componer(datos);
  }
  $('pdfgo').addEventListener('click', async () => {
    const sel = {};
    casillas().forEach((c) => { sel[c.dataset.pb] = c.checked && !c.disabled; });
    $('pdfgo').disabled = true;
    let doc;
    try { doc = componer(sel); } catch (e) { console.warn(e); $('pdferr').textContent = _t('No se ha podido generar el PDF.'); $('pdfgo').disabled = false; return; }
    const err = await descargar(doc.fn, doc.bytes, 'application/pdf');
    cerrarPDF();
    nota(err || (doc.paginas === 1 ? _t`Descargado «${doc.fn}» (1 página).` : _t`Descargado «${doc.fn}» (${doc.paginas} páginas).`), !!err);
  });

  raiz.EC.Panel = { opciones, cargar, estado, importar, componer, normal };
  app.panel = raiz.EC.Panel;
  app.pintarLista(); estado();
})(window);
