/* =====================================================================
   Estructuras de cables · Editor del dibujo
   Traduce gestos en operaciones del modelo: arrastrar y teclear una cota
   terminan en las mismas funciones de js/modelo.js.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const { Modelo: M, Motor, Cable, Practica, Svg: S } = raiz.EC, _t = S.t;

  // «2,5», «2.5» y «2,5/12» → número
  // el teclado decimal del iPhone no tiene signo menos: donde el valor puede ser negativo, teclado normal
  const teclado = (clave) => (clave === 'dy' || clave === 'dato' ? 'text' : 'decimal');
  function leer(t) {
    const m = String(t).trim().replace(/−/g, '-').replace(/,/g, '.').match(/^([-+]?\d*\.?\d+)(?:\s*\/\s*(\d*\.?\d+))?$/);
    return m ? (m[2] ? +m[1] / +m[2] : +m[1]) : NaN;
  }

  // dos decimales; más solo si el valor los tiene
  const escribir = (v) => (Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 ? S.num(v, 2) : S.numCorto(v, 4));

  class Editor {
    // app: { hist, practica, avisar(texto), alCambiar() }
    constructor(svg, caja, app) {
      this.svg = svg; this.caja = caja; this.app = app;
      this.ver = { cargas: true, cotas: true, reacciones: true, angulos: true, tracciones: true };
      this.iman = true; this.paso = 0.5; this.sel = null; this.vista = null; this.arr = null; this.abierta = null;
      svg.addEventListener('pointerdown', (ev) => this.bajar(ev));
      svg.addEventListener('pointermove', (ev) => this.mover(ev));
      svg.addEventListener('pointerup', (ev) => this.soltar(ev));
      // con el dedo: lo que se arrastra no desplaza la página, y una cota se abre al levantar el dedo,
      // que es cuando el iPad y el iPhone permiten sacar el teclado
      const quieta = (ev) => { if (ev.target.closest('[data-carga],[data-apoyo],[data-dato]')) ev.preventDefault(); };
      svg.addEventListener('touchstart', quieta, { passive: false });
      // pointerdown llega antes y redibuja: el elemento tocado ya no está en el dibujo y hay que oírlo a él
      this.quieta = quieta;
      svg.addEventListener('click', (ev) => { const c = this.tactil && ev.target.closest('[data-cota]'); this.tactil = false; if (c) this.editar(c.dataset.cota, ev); });
      svg.addEventListener('pointercancel', () => this.cancelar());
      svg.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        this.cerrar();
        const d = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaMode === 2 ? ev.deltaY * 400 : ev.deltaY;
        this.zoom(Math.exp(-Math.max(-300, Math.min(300, d)) * 0.0015), ev);
      }, { passive: false });
      // encuadrar: doble clic en el fondo, o doble clic con la rueda como en Articuladas
      svg.addEventListener('dblclick', (ev) => { if (!ev.target.closest('[data-cota],[data-carga],[data-apoyo],[data-dato]')) this.encuadrar(); });
      svg.addEventListener('mousedown', (ev) => {
        if (ev.button !== 1) return;
        ev.preventDefault();
        const t = Date.now(), u = this.central;
        this.central = u && t - u < 450 ? 0 : t;
        if (!this.central) this.encuadrar();
      });
      svg.addEventListener('keydown', (ev) => this.tecla(ev));
      new ResizeObserver(() => { if (svg.clientWidth && svg.clientWidth !== this.W) { this.vista = null; this.dibujar(); } }).observe(svg);
    }

    get e() { return this.app.hist.estado; }

    dibujar() {
      const W = this.W = this.svg.clientWidth || 800, H = this.H = W < 560 ? 430 : 500, r = this.app.resultado(), ver = (q) => this.app.practica.esVisible(q);
      const m = this.arr && this.arr.marco ? this.arr.marco : this.vista || Cable.marco(this.e, r, ver, W, H);
      this.m = m;
      this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      this.svg.style.height = H + 'px';
      this.svg.innerHTML = Cable.pintar(this.e, r, ver, Object.assign({ W, H, sel: this.sel, ver: this.ver, abierta: this.abierta }, m));
    }

    encuadrar() { this.vista = null; this.dibujar(); }

    zoom(f, ev) {
      const m = this.m, b = this.svg.getBoundingClientRect(), x = ev ? ev.clientX - b.left : this.W / 2, y = ev ? ev.clientY - b.top : this.H / 2;
      const k = Math.min(400, Math.max(1, m.k * f)), q = k / m.k;
      this.vista = { k, ox: x - (x - m.ox) * q, oy: y - (y - m.oy) * q };
      this.dibujar();
    }

    punto(ev) { const b = this.svg.getBoundingClientRect(); return { x: ev.clientX - b.left, y: ev.clientY - b.top }; }

    bajar(ev) {
      if (ev.button) return;
      const cota = ev.target.closest('[data-cota]');
      this.tactil = ev.pointerType === 'touch';
      if (this.tactil) ev.target.addEventListener('touchstart', this.quieta, { passive: false, once: true });
      if (cota && this.tactil) return;
      if (cota) { ev.preventDefault(); this.editar(cota.dataset.cota, ev); return; }
      this.cerrar();
      this.svg.focus({ preventScroll: true });
      const p = this.punto(ev), t = ev.target.dataset || {};
      this.sel = t.carga || t.apoyo || null;
      const f = Practica.forma(this.e, this.app.resultado(), (q) => this.app.practica.esVisible(q)).puntos;
      const q = t.carga ? f.find((a) => a.id === t.carga) : t.apoyo ? f[f.length - 1] : t.dato ? f[1] : null;
      this.arr = { tipo: t.carga ? 'carga' : t.apoyo ? 'apoyo' : t.dato ? 'dato' : 'fondo', id: t.carga, p, q, marco: this.m, movido: false, claveAntes: this.app.practica.empezada };
      try { this.svg.setPointerCapture(ev.pointerId); } catch (_) { /* puntero ya liberado */ }
      this.app.hist.marcar();
      this.dibujar();
      this.app.alSeleccionar(this.sel);
    }

    ajustar(v, libre) { return !this.iman || libre ? Math.round(v * 100) / 100 : Math.round(v / this.paso) * this.paso; }

    mover(ev) {
      const a = this.arr;
      if (!a) return;
      const p = this.punto(ev), dx = p.x - a.p.x, dy = p.y - a.p.y;
      if (!a.movido && Math.hypot(dx, dy) < 4) return;
      a.movido = true;
      if (a.tipo === 'fondo') { this.vista = { k: a.marco.k, ox: a.marco.ox + dx, oy: a.marco.oy + dy }; a.marco = null; this.dibujar(); a.marco = { k: this.vista.k, ox: this.vista.ox - dx, oy: this.vista.oy - dy }; return; }
      const x = this.ajustar(a.q.x + dx / a.marco.k, ev.shiftKey), f = this.ajustar(a.q.f + dy / a.marco.k, ev.shiftKey), H = this.app.hist, d = this.e.dato;
      let tope = null;
      const r = H.ensayar((e) => {
        if (a.tipo === 'dato') return M.cambiarDato(e, f);
        if (a.tipo === 'apoyo') return M.moverApoyo(e, x, -f);
        const c = M.moverCarga(e, a.id, x);
        if (d.tipo !== 'flecha' || d.punto !== a.id) return c;
        tope = c.error;                       // si no cabe en horizontal, se sigue moviendo en vertical
        return M.cambiarDato(e, f);
      });
      a.error = r.error || r.nota || tope;
      this.app.alCambiar(true);
      this.app.avisar(a.error || '', 'wa');
    }

    soltar() {
      const a = this.arr;
      if (!a) return;
      this.arr = null;
      const cambio = this.app.hist.confirmar();
      if (a.tipo === 'fondo') return;
      if (cambio) this.app.alCambiar(false, a.claveAntes); else this.dibujar();
      if (a.movido && (a.error || !cambio)) this.app.avisar(a.error || '', 'wa');
    }

    cancelar() { if (!this.arr) return; this.arr = null; this.app.hist.cancelar(); this.app.alCambiar(false); }

    tecla(ev) {
      if (ev.key === 'Escape') { if (this.arr) this.cancelar(); else { this.sel = null; this.dibujar(); this.app.alSeleccionar(null); } return; }
      if ((ev.key === 'Delete' || ev.key === 'Backspace') && this.sel && this.sel !== 'der') { ev.preventDefault(); const id = this.sel; this.sel = null; this.app.operar((e) => M.borrarCarga(e, id)); return; }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (!d || !this.sel) return;
      ev.preventDefault();
      const q = ev.shiftKey ? 1 : 0.1, id = this.sel;
      this.app.operar((e) => {
        if (id === 'der') return M.moverApoyo(e, e.apoyos.der.x + d[0] * q, e.apoyos.der.y + d[1] * q);
        if (d[1]) return e.dato.tipo === 'flecha' && e.dato.punto === id ? M.cambiarDato(e, e.dato.valor - d[1] * q) : { error: _t('Solo se mueve en vertical el punto cuya flecha es el dato.') };
        return M.moverCarga(e, id, e.carga.lista.find((k) => k.id === id).x + d[0] * q);
      });
    }

    // Cuadro para teclear una cota, una carga o el dato, en su sitio.
    valorDe(clave) {
      const e = this.e, xs = M.abscisas(e), [t, i] = clave.split(':');
      return { d: () => xs[+i + 1] - xs[+i], L: () => M.luz(e), dy: () => M.desnivel(e), dato: () => e.dato.valor, w: () => e.carga.w, P: () => e.carga.lista.find((q) => q.id === i).P, x: () => e.carga.lista.find((q) => q.id === i).x }[t]();
    }

    operacion(clave, v) {
      const [t, i] = clave.split(':');
      return { d: (e) => M.cambiarDistancia(e, +i, v), L: (e) => M.moverApoyo(e, v, e.apoyos.der.y), dy: (e) => M.moverApoyo(e, e.apoyos.der.x, v), dato: (e) => M.cambiarDato(e, v), w: (e) => M.cambiarW(e, v), x: (e) => M.moverCarga(e, i, v), P: (e) => M.cambiarP(e, i, v) }[t];
    }

    // Edición en vivo, común a los recuadros del dibujo y a los campos de la columna: el cable cambia
    // mientras se teclea o se gira la rueda, y todo queda en un solo paso de deshacer.
    vivo(clave, v) {
      if (!this.sesion) { this.sesion = { antes: this.app.practica.empezada }; this.app.hist.marcar(); }
      const ver0 = this.app.hist.version, r = this.app.hist.ensayar(this.operacion(clave, v));
      if (this.app.hist.version !== ver0) { this.sesion.tocado = true; this.app.enVivo(); this.app.avisar(r.nota || '', 'wa'); }
      this.sesion.nota = r.nota;
      return r;
    }

    terminar(aplicar) {
      const s = this.sesion;
      if (!s) return;
      this.sesion = null;
      let cambio = false;
      if (aplicar) cambio = this.app.hist.confirmar(); else this.app.hist.cancelar();
      if (s.tocado) this.app.alCambiar(false, cambio && s.antes); else this.dibujar();
      if (aplicar && s.nota) this.app.avisar(s.nota, 'wa');
    }

    // Rueda sobre un recuadro. Con Mayús, pasos diez veces mayores.
    rueda(ev, i, clave) {
      ev.preventDefault(); ev.stopPropagation();
      const v0 = leer(i.value), d = ev.deltaY || ev.deltaX, paso = this.pasoDe(clave) * (ev.shiftKey ? 10 : 1);
      if (!Number.isFinite(v0) || !d) return;
      const v = Number((v0 + (d < 0 ? paso : -paso)).toFixed(6));
      if (!this.vivo(clave, v).error) i.value = escribir(this.valorDe(clave));
    }

    pasoDe(clave) { const t = clave.split(':')[0]; return t === 'P' || t === 'w' ? 1 : t === 'dato' && this.e.dato.tipo === 'pendiente' ? 0.01 : t === 'x' ? 0.1 : 0.05; }

    editar(clave, ev) {
      this.cerrar();
      const p = this.punto(ev), i = document.createElement('input'), r = this.svg.getBoundingClientRect(), c = this.caja.getBoundingClientRect();
      i.type = 'text'; i.inputMode = teclado(clave); i.className = 'cotain'; i.value = escribir(this.valorDe(clave));
      i.title = _t('Escribe el valor o usa la rueda del ratón. Intro acepta; Esc cancela');
      i.setAttribute('aria-label', _t('Nuevo valor: escríbelo o usa la rueda; Intro para aplicar, Esc para cancelar'));
      i.style.left = Math.min(Math.max(p.x + r.left - c.left - 42, 2), r.width - 88) + 'px';
      i.style.top = p.y + r.top - c.top - 20 + 'px';
      this.caja.appendChild(i);
      this.abierta = clave; this.input = i;
      this.dibujar();
      i.focus(); i.select();
      const ini = i.value;
      let hecho = false;
      const fin = (aplicar) => {
        if (hecho) return;
        hecho = true;
        const err = aplicar && i.value !== ini ? this.vivo(clave, leer(i.value)).error : null;
        this.input = null; this.abierta = null; i.remove();
        if (this.sesion) this.terminar(aplicar && !err); else this.dibujar();
        if (err) this.app.avisar(err, 'wa');
      };
      this.cerrarInput = () => fin(true);
      i.addEventListener('input', () => { const v = leer(i.value); if (Number.isFinite(v)) this.vivo(clave, v); });
      i.addEventListener('wheel', (k) => this.rueda(k, i, clave), { passive: false });
      i.addEventListener('keydown', (k) => { if (k.key === 'Enter') fin(true); else if (k.key === 'Escape') fin(false); });
      i.addEventListener('blur', () => fin(true));
    }

    cerrar() { if (this.input) this.cerrarInput(); }
  }

  Editor.leer = leer;
  Editor.teclado = teclado;
  Editor.escribir = escribir;
  Editor.Motor = Motor;
  raiz.EC.Editor = Editor;
})(window);
