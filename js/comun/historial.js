/* =====================================================================
   Estructuras de cables · Historial
   Adaptado de la clase Documento de Estructuras articuladas planas (v1.1),
   sin las reglas propias de las barras. Guarda el problema, el número de
   versión y los pasos para deshacer y rehacer.
   Una operación recibe el estado, lo modifica y devuelve {} o {error}.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const MAX = 200;
  const copia = (o) => JSON.parse(JSON.stringify(o));

  class Historial {
    // ajuste(estado, anterior): corrige el estado tras cada operación y devuelve un aviso o null
    constructor(estado, ajuste) {
      this.ajuste = ajuste || (() => null);
      this.estado = estado;
      this.version = 1;
      this.atras = [];
      this.adelante = [];
      this.marca = null;
    }

    // Aplica una operación en un solo paso. Si da error o no cambia nada, no se guarda.
    aplicar(op) {
      const antes = JSON.stringify(this.estado);
      const e = copia(this.estado);
      const r = op(e) || {};
      if (!r.error) r.nota = this.ajuste(e, this.estado);
      if (r.error || JSON.stringify(e) === antes) return r;
      if (this.marca === null) { this.atras.push(antes); if (this.atras.length > MAX) this.atras.shift(); this.adelante = []; }
      this.estado = e;
      this.version += 1;
      return r;
    }

    // Arrastre: marcar al empezar, aplicar mientras dura y confirmar (un solo paso) o cancelar.
    marcar() { if (this.marca === null) this.marca = JSON.stringify(this.estado); }

    // Edición en vivo (rueda o tecleo): la operación parte siempre del estado marcado, no del anterior.
    ensayar(op) {
      const e = JSON.parse(this.marca), r = op(e) || {};
      if (r.error) return r;
      r.nota = this.ajuste(e, JSON.parse(this.marca));
      if (JSON.stringify(e) !== JSON.stringify(this.estado)) { this.estado = e; this.version += 1; }
      return r;
    }

    confirmar() {
      const m = this.marca;
      this.marca = null;
      if (m === null || m === JSON.stringify(this.estado)) return false;
      this.atras.push(m);
      if (this.atras.length > MAX) this.atras.shift();
      this.adelante = [];
      return true;
    }

    cancelar() {
      if (this.marca === null) return;
      if (this.marca !== JSON.stringify(this.estado)) { this.estado = JSON.parse(this.marca); this.version += 1; }
      this.marca = null;
    }

    mover(de, a) {
      if (!de.length || this.marca !== null) return false;
      a.push(JSON.stringify(this.estado));
      this.estado = JSON.parse(de.pop());
      this.version += 1;
      return true;
    }

    deshacer() { return this.mover(this.atras, this.adelante); }
    rehacer() { return this.mover(this.adelante, this.atras); }
  }

  raiz.EC = raiz.EC || {};
  raiz.EC.Historial = Historial;
  if (typeof module !== 'undefined') module.exports = Historial;
})(typeof window !== 'undefined' ? window : globalThis);
