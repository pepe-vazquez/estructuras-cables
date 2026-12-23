/* =====================================================================
   Estructuras de cables · Aplicación
   Une el historial, la práctica, el editor y las vistas. Ninguna vista
   guarda resultados: todas se escriben a partir del estado y preguntan a
   la práctica qué se puede mostrar. Lo tapado no llega a la página.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const { Modelo: M, Motor, Historial, Practica, Puntuales, Parabola, Croquis, Ejercicios, Editor, Cable, Svg: S, I18n, Teoria } = raiz.EC, _t = S.t;
  const $ = (id) => document.getElementById(id);
  const n = (v) => S.num(v, 2);
  // en los campos, dos decimales; más solo si el dato los tiene (una pendiente, por ejemplo)
  const campo = Editor.escribir;
  const clave = (e) => JSON.stringify(raiz.EC.Archivos.aCable(e));

  const hist = new Historial(M.crear(Ejercicios[0].datos), Motor.ajustar);
  const practica = new Practica();
  let ej = { ej: Ejercicios[0], clave: clave(hist.estado) };
  let cache = null, factor = 1, ultimo = null;

  function resultado() {
    if (!cache || cache.version !== hist.version) cache = { version: hist.version, r: Motor.resolver(hist.estado, hist.version) };
    return cache.r;
  }

  const app = { hist, practica, resultado, avisar, operar, alCambiar, enVivo, alSeleccionar, abrirEstado, pintarLista, pintarPasos, ejemplo: () => ej, igualAlEjemplo: () => !!ej && clave(hist.estado) === ej.clave };
  const editor = new Editor($('sv'), $('svw'), app);

  /* ---------- mensajes ---------- */
  function avisar(t, cls) { $('msgs').innerHTML = t ? `<p class="msg ${cls || 'wa'}">${S.esc(t)}</p>` : ''; }

  /* ---------- cambios ---------- */
  function operar(op) {
    const antes = practica.empezada, v = hist.version, r = hist.aplicar(op) || {};
    if (r.error) { avisar(r.error); pintarLado(); editor.dibujar(); return r; }
    if (hist.version !== v) alCambiar(false, antes); else { editor.dibujar(); pintarLado(); }
    if (r.nota) avisar(r.nota);
    return r;
  }

  // arrastrando: solo dibujo y columna, sin abrir una práctica para cada posición intermedia.
  function alCambiar(arrastrando, empezadaAntes) {
    if (arrastrando) { practica.abrir(''); editor.dibujar(); pintarLado(); return; }
    practica.abrir(clave(hist.estado));
    avisar(empezadaAntes && !practica.empezada && practica.ocultar ? _t('Has cambiado el enunciado y la práctica empieza de nuevo. Si deshaces el cambio, recuperas lo que habías descubierto.') : '');
    factor = 1;
    pintarTodo();
  }

  // Mientras se teclea o se gira la rueda: solo el dibujo. Los campos no se rehacen para no perder el foco.
  function enVivo() {
    practica.abrir(''); editor.dibujar();
    if (!document.activeElement.closest('#listas')) pintarLado(); else pintarTotales();
  }

  function alSeleccionar(id) {
    document.querySelectorAll('#listas .row[data-id]').forEach((f) => f.classList.toggle('sel', f.dataset.id === id));
  }

  function mover(que) {
    editor.terminar(true);              // un valor a medio cambiar cuenta como un paso
    if (!hist[que]()) return;
    editor.sel = null;
    alCambiar(false);
  }

  function pintarTodo() { if (app.panel) app.panel.estado(); editor.dibujar(); pintarCabecera(); pintarLado(); pintarPasos(); pintarFamilia(); }

  /* ---------- 1. definición ---------- */
  function pintarCabecera() {
    $('undo').disabled = !hist.atras.length;
    $('redo').disabled = !hist.adelante.length;
    const el = $('exinfo');
    if (!ej) { el.hidden = true; $('ejemplo').value = ''; return; }
    const mod = clave(hist.estado) !== ej.clave;
    // al modificar el ejemplo el bloque conserva su altura: si no, el dibujo y los botones saltan bajo el puntero
    if (mod && !el.classList.contains('mod')) el.style.minHeight = el.offsetHeight + 'px'; else if (!mod) el.style.minHeight = '';
    el.classList.toggle('mod', mod);
    el.innerHTML = `<p class="exn"><span class="t">${mod ? _t('Modificación del ejemplo') : _t('Ejemplo')}</span> <b>${S.esc(_t(ej.ej.nombre))}</b>${mod ? ` <span class="exmod">${_t('El cable se ha cambiado respecto al ejemplo original.')}</span>` : ''}</p>` +
      (mod ? '' : `<p class="exnota exenun"><span class="t">${_t('Enunciado')}</span> ${S.esc(ej.ej.texto.map((q) => _t(q)).join(' '))}</p><p class="exnota exenun exobj"><span class="t">${_t('Qué se practica')}</span> ${S.esc(_t(ej.ej.objetivo))}</p>`);
    el.hidden = false;
  }

  const ICO = {
    puntuales: '<path d="M3 6L11 19L21 19L29 6" class="ib-b" fill="none"/><path d="M11 20v8M21 20v8" class="ib-t"/><path d="M11 31l-3-5h6zM21 31l-3-5h6z" class="ib-f"/>',
    uniforme: '<path d="M3 4Q16 27 29 4" class="ib-b" fill="none"/><path d="M4 22h24M6 22v5M16 22v5M26 22v5" class="ib-t"/><path d="M6 31l-2.5-4h5zM16 31l-2.5-4h5zM26 31l-2.5-4h5z" class="ib-f"/>',
    anadir: '<path d="M12 4v18" class="ib-t"/><path d="M12 30l-4-8h8z" class="ib-f"/><path d="M24 8v10M19 13h10" class="ib-t"/>'
  };
  const ICX = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ic"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function pintarLado() {
    const e = hist.estado, nom = M.nombres(e), uni = e.carga.tipo === 'uniforme', d = e.dato;
    const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    const inp = (k, v, et, tam) => `<input type="text" inputmode="${Editor.teclado(k)}" data-k="${k}" value="${campo(v)}" size="${tam || 5}" aria-label="${et}">`;
    $('herr').innerHTML = [['puntuales', _t('Cargas puntuales')], ['uniforme', _t('Carga uniforme')]].map(([t, r]) => `<button type="button" data-tipo="${t}" data-k="tipo-${t}" aria-pressed="${e.carga.tipo === t}"><svg viewBox="0 0 32 32" aria-hidden="true">${ICO[t]}</svg><span>${r}</span></button>`).join('') +
      `<button type="button" data-anadir="1" data-k="anadir" ${uni ? 'disabled' : ''} title="${_t('Púlsalo para añadir una carga en el hueco más ancho, o arrástralo hasta su sitio en el dibujo')}"><svg viewBox="0 0 32 32" aria-hidden="true">${ICO.anadir}</svg><span>${_t('Añadir carga')}</span></button>`;

    let h = `<div class="box"><h3>${_t('Apoyos')} <span class="u">(m)</span></h3><div class="lst">
<div class="row"><span class="nm">${nom.izq}</span><span class="u">${_t('Origen: x = 0, y = 0')}</span></div>
<div class="row" data-id="der"><span class="nm">${nom.der}</span><label class="fld"><span class="ul">L</span>${inp('L', M.luz(e), _t('Luz entre apoyos, en metros'))}</label><label class="fld"><span class="ul">y</span>${inp('dy', M.desnivel(e), _t('Altura del apoyo derecho sobre A, en metros'))}</label><span class="nota">${_t`y es la altura de ${nom.der} sobre ${nom.izq}: negativa si ${nom.der} está más abajo.`}</span></div>
</div></div>`;
    if (uni) {
      h += `<div class="box"><h3>${_t('Carga uniforme')}</h3><div class="lst"><div class="row"><label class="fld"><span class="ul">w</span>${inp('w', e.carga.w, _t('Carga uniforme, en kN por metro'))}<span class="u">kN/m</span></label><span class="nota">${_t('Por metro de proyección horizontal, en toda la luz.')}</span></div></div></div>`;
      h += `<div class="box"><h3>${_t('Dato adicional')}</h3><div class="lst"><div class="row"><span class="u">${_t('Profundidad del punto más bajo, bajo A')}</span><label class="fld"><span class="ul">f<sub>B</sub></span>${inp('dato', d.valor, _t('Profundidad del punto más bajo, en metros'))}<span class="u">m</span></label></div></div></div>`;
    } else {
      h += `<div class="box"><h3>${_t('Cargas')} <span class="u">${_t('(m y kN)')}</span></h3><p class="nota0">${_t('x es la distancia horizontal desde A.')}</p><div class="lst">` + e.carga.lista.map((q) => `<div class="row${editor.sel === q.id ? ' sel' : ''}" data-id="${q.id}"><span class="nm">${nom[q.id]}</span><label class="fld"><span class="ul">x</span>${inp('x:' + q.id, q.x, _t`Posición de ${nom[q.id]}, en metros`)}</label><label class="fld"><span class="ul">P</span>${inp('P:' + q.id, q.P, _t`Carga en ${nom[q.id]}, en kN`)}</label><button type="button" class="del" data-borrar="${q.id}" aria-label="${_t`Borrar la carga de ${nom[q.id]}`}" title="${_t('Borrar la carga')}"${e.carga.lista.length < 2 ? ' disabled' : ''}>${ICX}</button></div>`).join('') + '</div></div>';
      const l = e.carga.lista, sel = d.tipo === 'flecha' ? d.punto : d.lado;
      const ops = [...l.map((q) => [q.id, _t`Flecha de ${nom[q.id]}`]), ['izq', _t`Pendiente de ${nom.izq}${nom[l[0].id]}`], ['der', _t`Pendiente de ${nom[l[l.length - 1].id]}${nom.der}`]];
      h += `<div class="box"><h3>${_t('Dato adicional')}</h3><div class="lst"><div class="row"><select data-k="datoTipo" aria-label="${_t('Qué se conoce del cable')}">${ops.map(([v, t]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${t}</option>`).join('')}</select><label class="fld"><span class="ul">${d.tipo === 'flecha' ? `f<sub>${nom[d.punto]}</sub>` : _t('tg') + ' α'}</span>${inp('dato', d.valor, _t('Valor del dato'), 7)}<span class="u">${d.tipo === 'flecha' ? 'm' : ''}</span></label><span class="nota">${d.tipo === 'flecha' ? _t('Profundidad bajo la horizontal de A.') : d.lado === 'izq' ? _t('Positiva si el tramo baja desde A.') : _t`Positiva si el tramo sube hacia ${nom.der}.`}</span></div></div></div>`;
    }
    $('listas').innerHTML = h;
    if (foco) { const f = document.querySelector(`.side [data-k="${CSS.escape(foco)}"]`); if (f && f !== document.activeElement) { f.focus({ preventScroll: true }); if (f.select) f.select(); } }
    pintarTotales();
  }

  function pintarTotales() {
    const e = hist.estado, total = e.carga.tipo === 'uniforme' ? e.carga.w * M.luz(e) : e.carga.lista.reduce((s, q) => s + q.P, 0);
    $('rec').innerHTML = `<span>${_t('Luz:')} <b>${n(M.luz(e))} m</b></span><span>${_t('Carga total:')} <b>${n(total)} kN</b></span>`;
  }

  // Valor de partida al cambiar de dato. Sale de la cuerda entre apoyos, nunca de la solución.
  function valorInicial(e, k) {
    const m = M.desnivel(e) / M.luz(e);
    if (k === 'izq') return Math.round((-m + 0.5) * 100) / 100;
    if (k === 'der') return Math.round((m + 0.5) * 100) / 100;
    const cuerda = -m * e.carga.lista.find((q) => q.id === k).x;
    return e.dato.tipo === 'flecha' && e.dato.valor > cuerda + 0.25 ? e.dato.valor : Math.ceil(cuerda + M.luz(e) / 5);
  }

  // Campos de la columna: el dibujo cambia mientras se teclea o se gira la rueda (con el campo activo).
  let tRueda = null;
  const campoDe = (ev) => (ev.target.matches && ev.target.matches('input[data-k]') ? ev.target : null);
  $('listas').addEventListener('input', (ev) => { const i = campoDe(ev), v = i && Editor.leer(i.value); if (i && Number.isFinite(v)) editor.vivo(i.dataset.k, v); });
  $('listas').addEventListener('wheel', (ev) => {
    const i = campoDe(ev);
    if (!i || document.activeElement !== i) return;
    editor.rueda(ev, i, i.dataset.k);
    clearTimeout(tRueda);
    tRueda = setTimeout(() => editor.terminar(true), 600);
  }, { passive: false });
  $('listas').addEventListener('focusout', (ev) => { if (campoDe(ev) && editor.sesion) { clearTimeout(tRueda); tRueda = null; setTimeout(() => editor.terminar(true)); } });
  $('listas').addEventListener('change', (ev) => {
    const k = ev.target.dataset.k;
    if (!k) return;
    if (k === 'datoTipo') { const t = ev.target.value; operar((e) => M.cambiarTipoDato(e, t, valorInicial(e, t))); return; }
    const v = Editor.leer(ev.target.value);
    clearTimeout(tRueda); tRueda = null;
    if (!editor.sesion && v === editor.valorDe(k)) return;      // Intro ya lo había aplicado
    // en la tarea siguiente: así el tabulador ya ha llevado el foco al campo que toca
    setTimeout(() => {
      const r = editor.vivo(k, v);
      editor.terminar(!r.error);
      pintarLado();
      if (r.error) avisar(r.error);
    });
  });
  $('listas').addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && campoDe(ev)) { clearTimeout(tRueda); editor.terminar(false); pintarLado(); } });
  $('listas').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches('input')) ev.target.dispatchEvent(new Event('change', { bubbles: true })); });
  $('listas').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-borrar]');
    if (b) { editor.sel = null; operar((e) => M.borrarCarga(e, b.dataset.borrar)); return; }
    const f = ev.target.closest('.row[data-id]');
    if (f) { editor.sel = f.dataset.id; editor.dibujar(); alSeleccionar(editor.sel); }
  });
  function anadir(x) {
    const r = operar((e) => M.anadirCarga(e, x));
    if (r.id) { editor.sel = r.id; editor.dibujar(); alSeleccionar(r.id); }
  }
  // Arrastrar el botón «Añadir carga» hasta el dibujo
  let llevada = null, soltada = false;
  $('herr').addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('[data-anadir]');
    soltada = false;
    if (b && !b.disabled && !ev.button) { llevada = { x: ev.clientX, y: ev.clientY, html: b.querySelector('svg').outerHTML }; if (ev.target.releasePointerCapture && ev.target.hasPointerCapture(ev.pointerId)) ev.target.releasePointerCapture(ev.pointerId); }
  });
  document.addEventListener('pointermove', (ev) => {
    if (!llevada) return;
    if (!llevada.el) {
      if (Math.hypot(ev.clientX - llevada.x, ev.clientY - llevada.y) < 6) return;
      llevada.el = document.createElement('div'); llevada.el.className = 'llevada'; llevada.el.innerHTML = llevada.html; document.body.appendChild(llevada.el);
    }
    llevada.el.style.left = ev.clientX + 'px'; llevada.el.style.top = ev.clientY + 'px';
  });
  const soltar = (ev) => {
    const a = llevada;
    llevada = null;
    if (!a || !a.el) return;
    a.el.remove();
    soltada = true; setTimeout(() => { soltada = false; });
    const b = $('sv').getBoundingClientRect();
    if (ev.type === 'pointerup' && ev.clientX > b.left && ev.clientX < b.right && ev.clientY > b.top && ev.clientY < b.bottom) anadir(editor.ajustar((ev.clientX - b.left - editor.m.ox) / editor.m.k, ev.shiftKey));
  };
  document.addEventListener('pointerup', soltar);
  document.addEventListener('pointercancel', soltar);

  $('herr').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    editor.sel = null;
    if (b.dataset.anadir) { if (!soltada) anadir(); soltada = false; } else { editor.vista = null; operar((e) => M.cambiarTipoCarga(e, b.dataset.tipo)); }
  });

  /* ---------- 2. resolución ---------- */
  const ver = (id) => practica.esVisible(id);
  const NOMBRE_MAG = (mag, nom) => {
    const [t, id] = mag.split(':'), letras = (s) => s.split('-').map((q) => nom[q]).join('');
    return { H: 'H', Va: `${nom.izq}<sub>y</sub>`, Vb: `${nom.der}<sub>y</sub>`, xB: 'x' }[mag] || `${{ f: 'f', T: 'T', ang: 'α' }[t]}<sub>${letras(id)}</sub>`;
  };
  const sinHtml = (t) => t.replace(/<[^>]*>/g, '');

  function pasosDe() {
    const e = hist.estado;
    return e.carga.tipo === 'uniforme' ? Parabola.pasos(e, practica.opciones) : Puntuales.pasos(e, practica.opciones);
  }

  // Un resultado tapado. Se ve desenfocado, como en Articuladas, pero lo que hay detrás es un texto de
  // relleno: el valor no está en la página hasta que se descubre.
  const RELLENO = { linea: '00,00·0,00 − 0,00·0,00 = 0', res: '00,00 kN' };
  const tapa = (id, tipo, aviso) => `<button type="button" class="rv tapa" data-ver-item="${S.esc(id)}" title="${_t('Pulsa para verlo')}${aviso || ''}" aria-label="${_t('Oculto. Pulsa para verlo')}${aviso || ''}"><span aria-hidden="true">${RELLENO[tipo]}</span></button>`;

  function itemHTML(i, nom) {
    const lhs = `<span class="eql"${i.sigue ? ' style="visibility:hidden" aria-hidden="true"' : ''}>${i.lhs}</span>`;
    const faltan = (i.usa || []).filter((m) => !ver(m) && m !== i.id);
    const rv = ver(i.id) ? `<span class="rv">${i.rv.replace(/ ✓/g, '\u00a0✓')}</span>` : tapa(i.id, i.tipo, faltan.length ? `. Muestra también ${faltan.map((m) => sinHtml(NOMBRE_MAG(m, nom))).join(', ')}` : '');
    return `<div class="eq${i.tipo === 'res' ? ' res' : ''}">${lhs} ${rv}</div>`;
  }

  const boton = (g, v, t, on) => `<button type="button" data-op="${g}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
  function opcionHTML(p, D) {
    const e = hist.estado, nom = M.nombres(e);
    if (p.opcion === 'parte') return `<div class="seg" role="group" aria-label="${_t('Parte del cable que se estudia')}">${boton('parte', 'izq', _t('Parte izquierda'), D.parte === 'izq')}${boton('parte', 'der', _t('Parte derecha'), D.parte === 'der')}</div>`;
    if (p.opcion === 'comp') {
      const ids = e.carga.tipo === 'uniforme' ? ['izq', 'bajo', 'der'] : ['izq', ...e.carga.lista.map((q) => q.id), 'der'], k = p.comp.punto, medio = k > 0 && k < ids.length - 1;
      return `<div class="opfila"><span class="t">${_t('Momentos en')}</span><div class="seg" role="group" aria-label="${_t('Punto donde se toman momentos')}">${ids.map((q, i) => boton('punto', q, nom[q], i === k)).join('')}</div>${medio ? `<div class="seg" role="group" aria-label="${_t('Parte del cable que se estudia')}">${boton('lado', 'izq', _t('Parte izquierda'), p.comp.parte === 'izq')}${boton('lado', 'der', _t('Parte derecha'), p.comp.parte === 'der')}</div>` : `<span class="t">${_t('todo el cable')}</span>`}</div>`;
    }
    return '';
  }

  // Enunciado siempre a la vista: el cable por determinar, los datos y las incógnitas con lo que se
  // va descubriendo. Acompaña a los pasos mientras se avanza por ellos.
  function pintarEnunciado() {
    const e = hist.estado, r = resultado(), nom = M.nombres(e), uni = e.carga.tipo === 'uniforme', W = 330, fs = Practica.esquema(e).map((q) => q.f), H = Math.round(Math.min(440, (uni || e.carga.lista.length < 4 ? 250 : 264) + (Math.max(...fs) - Math.min(...fs)) * 1.12 * 184 / M.luz(e)));
    const nada = () => false, m = Cable.marco(e, r, nada, W, H);
    const v = (mag, valor, un) => (r.valido && ver(mag) ? `<b>${n(valor)}${un}</b>` : '<i>?</i>');
    const fila = (a, b) => `<tr><td>${a}</td>${b}</tr>`, dos = (x) => `<td class="v" colspan="2">${x}</td>`;
    const reac = fila('H', dos(v('H', r.H, ' kN'))) + fila(NOMBRE_MAG('Va', nom), dos(v('Va', r.Va, ' kN'))) + fila(NOMBRE_MAG('Vb', nom), dos(v('Vb', r.Vb, ' kN')));
    let forma, tramos;
    if (uni) {
      forma = fila(_t('x, de A a B'), dos(v('xB', r.xB, ' m')));
      tramos = ['izq', 'der'].map((id, i) => fila(nom[id], `<td class="v">${v('T:' + id, r.valido && r.extremos[i].T, '')}</td><td class="v">${v('ang:' + id, r.valido && r.extremos[i].ang, '°')}</td>`)).join('');
    } else {
      forma = e.carga.lista.filter((q) => !(e.dato.tipo === 'flecha' && e.dato.punto === q.id)).map((q) => fila(`f<sub>${nom[q.id]}</sub>`, dos(v('f:' + q.id, r.valido && r.prof(q.x), ' m')))).join('');
      const Tm = r.valido && r.tramos.every((t) => ver('T:' + t.id)) ? r.Tmax : null;
      tramos = r.valido ? r.tramos.map((t) => `<tr${Tm !== null && Math.abs(t.T - Tm) < 1e-6 ? ` class="mx" title="${_t('Tracción máxima')}"` : ''}><td>${t.nombre}</td><td class="v">${v('T:' + t.id, t.T, '')}</td><td class="v">${v('ang:' + t.id, t.ang, '°')}</td></tr>`).join('') : '';
    }
    $('enun').innerHTML = `<h3>${_t('Enunciado')}</h3><svg class="dib mini" viewBox="0 0 ${W} ${H}" role="img" aria-label="${_t('Enunciado: cable por determinar, con sus apoyos, sus cargas, el dato y las incógnitas')}">${Cable.pintar(e, r, nada, Object.assign({ W, H, fijo: true, ver: { cargas: true, cotas: true, reacciones: true, angulos: true } }, m))}</svg>
<table class="tab tabi"><thead><tr><th>${_t('Incógnita')}</th><th class="v" colspan="2">${_t('Valor')}</th></tr></thead><tbody>${reac}${forma}</tbody>${tramos ? `<thead><tr><th>${uni ? _t('Tracción') : _t('Tramo')}</th><th class="v">T (kN)</th><th class="v">α</th></tr></thead><tbody>${tramos}</tbody>` : ''}</table>`;
  }

  function pintarPasos() {
    const e = hist.estado, r = resultado(), nom = M.nombres(e);
    pintarOcultar();
    pintarEnunciado();
    if (!r.valido) {
      $('prb').innerHTML = '';
      $('pasos').innerHTML = `<p class="msg err">${S.esc(r.motivo)}</p>`;
      ultimo = null;
      return;
    }
    const D = ultimo = pasosDe(), hechos = D.pasos.filter((p) => p.items.every((i) => ver(i.id))).length;
    $('prb').innerHTML = practica.ocultar
      ? `<span class="prg">${_t`<b>${hechos}</b> de ${D.pasos.length} pasos descubiertos. Pulsa sobre cada ecuación o valor para verlo.`}</span><button type="button" class="btn" data-acc="sig"${hechos === D.pasos.length ? ' disabled' : ''}>${_t('Ver el paso siguiente')}</button><button type="button" class="btn" data-acc="todo"${hechos === D.pasos.length ? ' disabled' : ''}>${_t('Ver la solución')}</button><button type="button" class="btn" data-acc="reiniciar"${practica.empezada ? '' : ' disabled'}>${_t('Reiniciar la práctica')}</button>`
      : `<span class="prg">${_t('Solución completa. Para practicar, oculta los resultados en la franja que hay sobre el dibujo.')}</span>`;
    const mags = e.carga.tipo === 'uniforme' ? ['H', 'T:izq', 'T:der'] : ['H', ...r.tramos.map((t) => 'T:' + t.id)];
    $('pasos').innerHTML = D.pasos.map((p, k) => {
      const hecho = p.items.every((i) => ver(i.id)), pista = practica.pistas.has(p.id);
      const fig = Croquis.dibujar(e, r, p.figura, ver);
      const nota = p.nota ? (p.nota.id ? (ver(p.nota.id) ? p.nota.html : '') : p.nota) : '';
      const bot = practica.ocultar && !hecho ? `<div class="pbot"><button type="button" class="btn mini" data-pista="${p.id}" aria-expanded="${pista}">${_t('Pista')}</button><button type="button" class="btn mini" data-paso="${p.id}">${_t('Ver paso')}</button></div>` : '';
      return `<div class="paso conesq" id="paso-${p.id}"><div class="pasot"><div class="eqcab"><h4>${k + 1}. ${p.titulo}</h4>${bot}</div><p class="eqn">${p.texto}</p>${p.opcion ? opcionHTML(p, D) : ''}${pista && !hecho ? `<p class="pista"><b>Pista.</b> ${p.pista}</p>` : ''}${p.items.map((i) => itemHTML(i, nom)).join('')}${nota ? `<p class="eqn nt">${nota}</p>` : ''}</div>${fig ? `<figure class="pasof">${fig}</figure>` : ''}</div>`;
    }).join('') + (mags.every(ver) ? `<div class="paso conesq" id="paso-poligono"><div class="pasot"><h4>${_t('Polígono de fuerzas')}</h4><p class="eqn">${_t('Todas las tracciones, a la misma escala y desde el mismo punto. Comparten la horizontal H, y al pasar de un tramo al siguiente la vertical cambia en el valor de la carga. Cuanto más inclinado es un tramo, mayor es su tracción.')}</p></div><figure class="pasof">${Croquis.poligono(e, r)}</figure></div>` : '');
  }

  // Tras descubrir algo se repinta todo y el foco pasa al siguiente resultado tapado.
  function trasDescubrir(paso) {
    pintarTodo();
    const s = document.querySelector(`#paso-${paso} [data-ver-item]`) || document.querySelector('#pasos [data-ver-item]');
    if (s) s.focus({ preventScroll: true });
  }

  $('pasos').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !ultimo) return;
    const d = b.dataset;
    if (d.verItem) {
      const p = ultimo.pasos.find((q) => q.items.some((i) => i.id === d.verItem));
      practica.revelar(p.items.find((i) => i.id === d.verItem));
      trasDescubrir(p.id);
    } else if (d.paso) { practica.verPaso(ultimo.pasos.find((p) => p.id === d.paso)); trasDescubrir(d.paso); } else if (d.pista) {
      practica.pista(d.pista); pintarPasos();
      document.querySelector(`[data-pista="${d.pista}"]`).focus({ preventScroll: true });
    } else if (d.op) {
      const o = practica.opciones;
      if (d.op === 'parte') o.parte = d.v;
      else if (d.op === 'punto') o.comp = { punto: d.v };
      else o.comp = { punto: document.querySelector('[data-op=punto][aria-pressed=true]').dataset.v, parte: d.v };
      pintarPasos();
      document.querySelector(`[data-op="${d.op}"][data-v="${d.v}"]`).focus({ preventScroll: true });
    }
  });
  $('prb').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-acc]');
    if (!b) return;
    const sig = ultimo.pasos.find((p) => p.items.some((i) => !ver(i.id)));
    if (b.dataset.acc === 'sig') { practica.verPaso(sig); pintarTodo(); document.getElementById('paso-' + sig.id).scrollIntoView({ block: 'nearest' }); } else if (b.dataset.acc === 'todo') { practica.verTodo(ultimo.pasos); pintarTodo(); } else { practica.reiniciar(); pintarTodo(); }
  });
  // El recuadro de la izquierda del dibujo: por defecto, resultados ocultos.
  function pintarOcultar() {
    const o = practica.ocultar;
    $('ocultar').setAttribute('aria-pressed', !o);
    $('ocultar').classList.toggle('visto', !o);
    $('oct').textContent = o ? _t('Resultados ocultos') : _t('Resultados visibles');
    $('och').textContent = o ? _t('Resuelve a mano primero.') : _t('Solución completa.');
    $('ocp').textContent = o ? _t('Pulsa para mostrarlos') : _t('Pulsa para ocultarlos');
  }
  $('ocultar').addEventListener('click', () => { practica.ocultar = !practica.ocultar; avisar(''); pintarTodo(); });

  /* ---------- 3. familia ---------- */
  function pintarFamilia() {
    const e = hist.estado, r = resultado(), el = $('familia');
    if (!r.valido) { el.innerHTML = `<p class="vacia">${_t('Disponible cuando el cable tenga solución.')}</p>`; return; }
    if (!ver('H') || !Practica.forma(e, r, ver).completa) { el.innerHTML = `<p class="vacia">${_t('Este apartado enseña la forma del cable, así que se abre cuando hayas descubierto H y todas las flechas en el apartado 2.')}</p>`; return; }
    el.innerHTML = `<p class="eqn">${_t('Con las mismas cargas y los mismos apoyos hay infinitos cables en equilibrio, uno para cada valor de H. El dato del enunciado elige uno, que queda a trazos. Mueve H y observa cómo cambian las reacciones, la flecha y la tracción de cada tramo. El cable es más grueso donde la tracción es mayor, y en verde se destaca la máxima.')}</p>
<div class="famd"><div class="famc"><label class="famh" for="hr"><span class="famn"><b>${_t('Tracción horizontal')}</b><br><b>H</b> = <span class="num" id="hv"></span></span><span class="famr"><input type="range" id="hr" min="-100" max="100" step="1" value="${Math.round(Math.log2(factor) * 100)}"></span><span class="famx"><span>${_t('H menor: más flecha')}</span><span>${_t('H mayor: menos flecha')}</span></span></label><button type="button" class="btn mini" id="h0">${_t('Volver al ejercicio')}</button></div><figure class="famf" id="famf"></figure></div>
<div class="famt" id="famt"><figure id="fhf"></figure><figure id="fba"></figure></div>
<p class="eqn">${notaFamilia(e)}</p>`;
    pintarFamiliaVivo();
    $('hr').addEventListener('input', () => { factor = 2 ** ($('hr').value / 100); pintarFamiliaVivo(); });
    $('hr').addEventListener('wheel', (ev) => { ev.preventDefault(); $('hr').value = +$('hr').value + ((ev.deltaY || ev.deltaX) < 0 ? 2 : -2); factor = 2 ** ($('hr').value / 100); pintarFamiliaVivo(); }, { passive: false });
    $('h0').addEventListener('click', () => { factor = 1; $('hr').value = 0; pintarFamiliaVivo(); });
  }

  function notaFamilia(e) {
    const nom = M.nombres(e), nivel = Math.abs(M.desnivel(e)) < 1e-9;
    const E = Croquis.estadoFamilia(e, resultado(), 1), f = `${nivel ? 'f' : 'f′'}${E.punto ? `<sub>${E.punto}</sub>` : ''}`, en = E.punto || _t('el centro de la luz');
    return [
      nivel ? _t`${f} es la flecha en ${en}.` : _t`${f} es la flecha en ${en} medida desde la recta que une los apoyos. No es la del enunciado, que se mide desde la horizontal de ${nom.izq}.`,
      _t`H · ${f} es el momento flector, en ${E.punto ? _t('ese punto') : _t('esa sección')}, de una viga biapoyada con la misma luz y las mismas cargas: por eso no cambia, y con la mitad de flecha la tracción H es el doble.`,
      nivel ? _t`Con los apoyos a la misma altura, ${nom.izq}<sub>y</sub> y ${nom.der}<sub>y</sub> tampoco cambian: solo varía la horizontal.` : _t`Con los apoyos a distinta altura, ${nom.izq}<sub>y</sub> y ${nom.der}<sub>y</sub> también cambian, porque H genera momento, pero su suma es siempre la carga total.`
    ].join(' ');
  }

  function pintarFamiliaVivo() {
    const e = hist.estado, r = resultado();
    $('hr').setAttribute('aria-valuetext', `H = ${n(r.H * factor)} kN`);
    $('famf').innerHTML = Croquis.familia(e, r, factor, $('famf').clientWidth < 560, $('famf').clientWidth);
    $('hv').textContent = `${n(r.H * factor)} kN`;
    const ancho = Math.min(640, Math.max(290, $('fhf').clientWidth)), alto = matchMedia('(min-width: 760px)').matches ? 310 : 238;
    $('fhf').innerHTML = Croquis.familiaHf(e, r, factor, ancho, alto);
    $('fba').innerHTML = Croquis.familiaBarras(e, r, factor, ancho, alto);
  }

  /* ---------- controles generales ---------- */
  // La lista: los ejemplos, por grupos, y al final «Mis cables».
  function pintarLista() {
    const g = {}, sel = $('ejemplo');
    Ejercicios.forEach((q) => { (g[q.grupo] = g[q.grupo] || []).push(q); });
    sel.innerHTML = Object.keys(g).map((k) => `<optgroup label="${_t(k)}">${g[k].map((q) => `<option value="${q.id}">${_t(q.nombre)}</option>`).join('')}</optgroup>`).join('') + (app.panel ? app.panel.opciones() : '') + `<option value="" hidden>${_t('Cable propio')}</option>`;
    sel.value = ej ? ej.ej.id : '';
  }

  // Sustituye el cable actual, en un paso que se puede deshacer.
  function abrirEstado(e, x) {
    const base = x && Ejercicios.find((q) => q.id === x.ejemplo);
    editor.sel = null; editor.vista = null;
    practica.opciones.parte = (x && x.parte) || null; practica.opciones.comp = {};
    if (x && x.ocultar !== undefined) practica.ocultar = x.ocultar;
    ej = base ? { ej: base, clave: clave(M.crear(base.datos)) } : null;
    hist.aplicar((s) => { Object.assign(s, e); return {}; });
    alCambiar(false);
  }
  const abrir = (datos, id) => { if (app.panel) app.panel.normal(); abrirEstado(M.crear(datos), { ejemplo: id }); };
  $('ejemplo').addEventListener('change', () => { const v = $('ejemplo').value, q = Ejercicios.find((a) => a.id === v); if (q) abrir(q.datos, q.id); else if (v.startsWith('u:')) app.panel.cargar(+v.slice(2)); });
  $('nuevo').addEventListener('click', () => abrir({ L: 10, cargas: [[4, 10]], flecha: [0, 2] }, null));
  $('bhelp').addEventListener('click', () => { const h = $('help'); h.hidden = !h.hidden; $('bhelp').setAttribute('aria-expanded', !h.hidden); });
  $('undo').addEventListener('click', () => mover('deshacer'));
  $('redo').addEventListener('click', () => mover('rehacer'));
  $('bzi').addEventListener('click', () => editor.zoom(1.25));
  $('bzo').addEventListener('click', () => editor.zoom(0.8));
  $('bfit').addEventListener('click', () => editor.encuadrar());
  $('iman').addEventListener('change', () => { editor.iman = $('iman').checked; });
  $('paso').addEventListener('change', () => { editor.paso = +$('paso').value; });
  document.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.ver; editor.ver[k] = !editor.ver[k]; b.setAttribute('aria-pressed', editor.ver[k]); editor.dibujar(); }));
  document.addEventListener('keydown', (ev) => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || ev.target.matches('input[type=text]')) return;
    const k = ev.key.toLowerCase();
    if (k === 'z' || k === 'y') { ev.preventDefault(); mover(k === 'y' || ev.shiftKey ? 'rehacer' : 'deshacer'); }
  });

  // Tema claro y oscuro (como en las otras aplicaciones)
  (function tema() {
    const root = document.documentElement, b = $('thm');
    const sol = '<path d="M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4"/><circle cx="12" cy="12" r="4"/>';
    const luna = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
    // la elección va en un atributo propio: el visor que aloja la página puede fijar data-theme por su cuenta
    let elegido = null;
    const oscuro = () => { const t = elegido || root.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
    const pintar = () => { const d = oscuro(); root.dataset.tema = d ? 'dark' : 'light'; b.querySelector('span').textContent = d ? _t('Modo claro') : _t('Modo oscuro'); b.querySelector('svg').innerHTML = d ? sol : luna; b.setAttribute('aria-pressed', d); };
    try { const t = localStorage.getItem('cables-tema'); if (t === 'dark' || t === 'light') elegido = t; } catch (_) { /* sin almacenamiento */ }
    pintar();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pintar);
    new MutationObserver(pintar).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    I18n.alCambiar(pintar);
    b.addEventListener('click', () => { const t = oscuro() ? 'light' : 'dark'; elegido = t; try { localStorage.setItem('cables-tema', t); } catch (_) { /* sin almacenamiento */ } pintar(); });
  })();

  raiz.EC.app = Object.assign(app, { editor });
  practica.abrir(clave(hist.estado));
  // Cambiar de idioma solo vuelve a escribir los textos: ni el cable, ni la práctica, ni el historial cambian.
  I18n.montarSelector();
  I18n.pintar();
  const idioma = () => { $('teoria-c').innerHTML = Teoria.html(); pintarLista(); pintarTodo(); document.querySelectorAll('#paso option').forEach((o) => { o.textContent = `${S.numCorto(+o.value)} m`; }); };
  I18n.alCambiar(() => { avisar(''); idioma(); });
  idioma();
})(window);
