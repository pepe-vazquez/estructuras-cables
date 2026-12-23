/* =====================================================================
   Estructuras de cables · Croquis de los pasos (texto SVG)
   Mismos criterios que los croquis de Articuladas: incógnitas en magenta,
   valores ya descubiertos en violeta, cargas en cian, corte en verde a
   trazos y el monigote en el punto de momentos.
   Un valor solo se escribe si visible(magnitud) es cierto, y la forma del
   cable sale de Practica.forma: ningún croquis adelanta una solución.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const EC = raiz.EC || {};
  const S = EC.Svg || require('../comun/svg.js');
  const M = EC.Modelo || require('../modelo.js');
  const Pr = EC.Practica || require('../didactica/practica.js');
  const _t = S.t, r2 = S.r2, n = (v) => S.num(v, 2);
  const sub = (a, b) => `${a}<tspan class="sub" dy="3">${b}</tspan><tspan dy="-3">\u200b</tspan>`;
  const ln = (x1, y1, x2, y2, cls) => `<line x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}" class="${cls}"/>`;
  const poli = (p, cls) => `<polyline points="${p.map(([x, y]) => r2(x) + ',' + r2(y)).join(' ')}" class="${cls}"/>`;
  const svg = (w, h, aria, g, cls) => `<svg viewBox="0 0 ${w} ${h}" class="croquis${cls ? ' ' + cls : ''}" role="img" aria-label="${S.esc(aria)}">${g}</svg>`;

  // Punto donde se toman momentos: el monigote de la aplicación de diagramas.
  function monigote(x, Y, dir) {
    const f = Y - 3, hy = f - 24, d = dir || 'b';
    const lado = (k) => `<circle cx="${r2(x + 2.6 * k)}" cy="${r2(hy - 1)}" r="1.1" class="mpe"/><path d="M${r2(x + 5.6 * k)} ${r2(hy - 0.5)}l${2.6 * k} 1.8l${-2.6 * k} 0.6" class="mpn"/><path d="M${r2(x + 10 * k)} ${r2(hy - 1)}h${9 * k}" class="mpl"/><path d="M${r2(x + 19 * k)} ${r2(hy - 3.5)}l${3 * k} 2.5l${-3 * k} 2.5" class="mpl"/>`;
    return `<g class="mpt mono" transform="translate(${r2(x)} ${r2(f)}) scale(1.2) translate(${r2(-x)} ${r2(-f)})"><path d="M${r2(x - 6)} ${r2(f)}L${r2(x)} ${r2(f - 16)}L${r2(x + 6)} ${r2(f)}Z" class="mpb"/><path d="M${r2(x)} ${r2(f - 16)}V${r2(hy + 5.5)}M${r2(x - 8)} ${r2(f - 11)}L${r2(x)} ${r2(f - 13)}L${r2(x + 8)} ${r2(f - 11)}"/><circle cx="${r2(x)}" cy="${r2(hy)}" r="6" class="mph"/>${d === 'r' ? lado(1) : d === 'l' ? lado(-1) : lado(1) + lado(-1)}</g>`;
  }

  // Curva entre a y b (abscisas): la parábola real si se conoce, o una esquemática con el punto
  // bajo provisional de Practica.forma.
  function curva(e, fo, a, b) {
    const [A, B, C] = fo.puntos, p = [];
    for (let i = 0; i <= 40; i += 1) {
      const x = a + (b - a) * i / 40;
      const t = x <= B.x ? (B.x - x) / (B.x - A.x) : (x - B.x) / (C.x - B.x), f0 = x <= B.x ? A.f : C.f;
      p.push([x, B.f + (f0 - B.f) * t * t]);
    }
    return p;
  }

  // Banda de carga uniforme entre dos abscisas de pantalla.
  function banda(xa, xb, y, alto) {
    let g = `<rect x="${r2(xa)}" y="${r2(y)}" width="${r2(xb - xa)}" height="${alto}" class="qb"/>`;
    const k = Math.max(2, Math.round((xb - xa) / 24));
    for (let i = 0; i <= k; i += 1) { const x = xa + (xb - xa) * i / k; g += S.flecha(x, y, x, y + alto, 'cr-l qf', 6); }
    return g;
  }

  // Ángulo de una dirección (ux →, uy ↑) con la horizontal: arco bajo la horizontal o sobre ella.
  // Devuelve el arco y los sitios posibles de su rótulo.
  function angulo(x, y, ux, uy, radio, cls) {
    const a0 = ux >= 0 ? 0 : 180, th = Math.atan2(Math.abs(uy), Math.abs(ux)) * 180 / Math.PI, a1 = a0 + ((ux >= 0) === (uy >= 0) ? th : -th), m = (a0 + a1) / 2;
    const cand = [0, 8, -8, 16, -16].flatMap((dm) => [20, 30, 40].map((dr) => [x + (radio + dr) * Math.cos((m + dm) * Math.PI / 180), y - (radio + dr) * Math.sin((m + dm) * Math.PI / 180) + 4]));
    return { arco: th < 0.5 ? '' : S.arco(x, y, radio, a0, a1, cls), cand };
  }

  // Dirección visible del tramo i desde uno de sus extremos, en unidades de pantalla (y hacia arriba).
  function direccion(fo, i, desde) {
    const a = fo.puntos[i], b = fo.puntos[i + 1], s = desde === 'a' ? 1 : -1, d = Math.hypot(b.x - a.x, b.f - a.f);
    return { ux: s * (b.x - a.x) / d, uy: -s * (b.f - a.f) / d };
  }

  /* ---------- cuerpo aislado: todo el cable o una parte ---------- */
  // La parte que se separa queda a trazos, sin sus fuerzas; el corte se marca y su fuerza va en verde.
  function cuerpo(e, r, fig, visible) {
    const nom = M.nombres(e), uni = e.carga.tipo === 'uniforme', fo = Pr.forma(e, r, visible), todos = fo.puntos;
    const pts = todos.slice(fig.desde, fig.hasta + 1), ult = todos.length - 1, L0 = M.luz(e);
    const W = 460, x0 = pts[0].x, x1 = pts[pts.length - 1].x;
    const recta = (a, b) => (uni ? curva(e, fo, a, b) : todos.filter((p) => p.x >= a - 1e-9 && p.x <= b + 1e-9).map((p) => [p.x, p.f]));
    const linea = recta(x0, x1), entera = recta(0, L0);
    const f0 = Math.min(...entera.map((p) => p[1])), f1 = Math.max(...entera.map((p) => p[1]));
    const mL = 106, mT = 74, k = Math.min((W - 2 * mL) / L0, 190 / Math.max(f1 - f0, 1e-6));
    const ox = mL + ((W - 2 * mL) - L0 * k) / 2, X = (x) => ox + x * k, Y = (f) => mT + (f - f0) * k;
    const base = Y(f1) + (uni ? 62 : 54), H = base + (fig.cotas ? 46 : 8);
    const L = S.rotulador({ x0: 0, y0: 0, x1: W, y1: H }, 12.5);
    let g = '', et = '';
    const pz = linea.map(([x, f]) => [X(x), Y(f)]);
    pz.slice(1).forEach((q, i) => L.linea(pz[i][0], pz[i][1], q[0], q[1]));
    if (fig.corte) {
      const otra = fig.corte === 'der' ? recta(x1, L0) : recta(0, x0), oz = otra.map(([x, f]) => [X(x), Y(f)]);
      g += poli(oz, 'separada') + `<circle cx="${r2(X(fig.corte === 'der' ? L0 : 0))}" cy="${r2(Y(fig.corte === 'der' ? todos[ult].f : 0))}" r="3.5" class="separada-n"/>`;
      oz.slice(1).forEach((q, i) => L.linea(oz[i][0], oz[i][1], q[0], q[1]));
    }
    g += poli(pz, fo.completa ? 'cab' : 'cab esq');

    // flecha con rótulo: conocida (violeta) o incógnita (magenta)
    const fuerza = (xa, ya, xb, yb, simb, mag, valor, cls) => {
      const ok = !fig.proyecta && mag && visible(mag), k0 = cls || (ok ? 'cr-k' : 'cr-r');
      g += S.flecha(xa, ya, xb, yb, k0, 9);
      L.segmento(xa, ya, xb, yb);
      const t = simb + (ok ? ` = ${n(valor)}` : ''), dx = Math.sign(xb - xa), w = t.replace(/<[^>]*>/g, '').length * 3.7;
      const cand = Math.abs(xb - xa) > Math.abs(yb - ya)
        ? [[xb - dx * 4, ya + 19], [xb + dx * (w + 5), yb + 4], [xb - dx * 4, ya - 9]]
        : [[xb, yb - 7], [xb + w + 8, yb + 10], [xb - w - 8, yb + 10], [xb + dx * (w + 4), yb + 2], [xb, yb + 18]];
      et += L.poner(cand, t, cls ? 'nd-ut' : ok ? 'cr-kt' : 'cr-rt');
    };
    pts.forEach((p) => L.ocupar(X(p.x) - 5, Y(p.f) - 5, X(p.x) + 5, Y(p.f) + 5));
    const enO = fig.O !== undefined ? todos[fig.O] : null;
    if (enO) {
      L.ocupar(X(enO.x) - 13, Y(enO.f) - 48, X(enO.x) + 13, Y(enO.f));
      if (!fig.corte && fig.O !== undefined) L.ocupar(X(enO.x) - (fig.O ? 30 : 0), Y(enO.f) - 40, X(enO.x) + (fig.O === ult ? 0 : 30), Y(enO.f) - 26);   // mirada
      et += L.poner([[X(enO.x) - 14, Y(enO.f) + 16], [X(enO.x) + 14, Y(enO.f) + 16]], nom[enO.id], 'cr-nt mptt', 13);
    }

    // cargas
    if (uni) {
      const yb = Y(f1) + 16;
      g += banda(X(x0), X(x1), yb, 22);
      L.ocupar(X(x0), yb, X(x1), yb + 24);
      et += L.poner([[(X(x0) + X(x1)) / 2, yb + 38]], `w = ${n(e.carga.w)} kN/m`, 'cr-lt');
      if (fig.resultante) {
        const xm = X((x0 + x1) / 2), oculta = fig.cotaX && !visible('xB');
        g += S.flecha(xm, Y(f0) - 10, xm, yb - 2, 'cr-l', 11);
        et += L.poner([[xm + 34, Y(f0) + 4], [xm - 34, Y(f0) + 4], [xm + 34, Y(f0) + 24]], oculta ? 'w·x' : `${n(e.carga.w * (x1 - x0))} kN`, 'cr-lt');
      }
    } else {
      e.carga.lista.forEach((q) => {
        const p = pts.find((a) => a.id === q.id);
        if (!p) return;
        const x = X(p.x), y = Y(p.f);
        g += S.flecha(x, y + 6, x, y + 38, 'cr-l', 9.5);
        L.segmento(x, y + 6, x, y + 38);
        et += L.poner([[x + 28, y + 34], [x - 28, y + 34], [x, y + 51]], `${n(q.P)} kN`, 'cr-lt');
      });
    }
    // reacciones, hacia fuera del cable
    const reac = (id) => {
      const i = id === 'izq' ? 0 : ult, p = todos[i], x = X(p.x), y = Y(p.f), s = id === 'izq' ? -1 : 1, N = nom[id], v = id === 'izq' ? 'Va' : 'Vb', abajo = !fig.proyecta && visible(v) && r[v] < 0;
      let lv = 36, lh = 36;
      if (fig.proyecta) {
        // la reacción lleva la dirección del cable: sus proyecciones son la horizontal y la vertical
        const u = uni ? { ux: s, uy: 0 } : direccion(fo, id === 'izq' ? 0 : ult - 1, id === 'izq' ? 'a' : 'b');
        const tg = uni ? Math.min(1.2, Math.max(0.5, 2 * Math.abs(p.f - todos[1].f) / Math.abs(p.x - todos[1].x))) : Math.min(1.6, Math.max(0.45, Math.abs(u.uy / u.ux)));
        lh = 52 / Math.hypot(1, tg) + 6; lv = lh * tg;
        const xb = x + s * lh, yb = y - lv;
        g += S.flecha(x, y, xb, yb, 'cr-res', 8) + ln(xb, yb, xb, y, 'cr-leg') + ln(xb, yb, x, yb, 'cr-leg');
        L.segmento(x, y, xb, yb); L.linea(xb, yb, xb, y); L.linea(xb, yb, x, yb);
        et += L.poner([[xb + s * 8, yb - 5], [xb + s * 12, yb + 8]], `R<tspan class="sub" dy="3">${N}</tspan>`, 'cr-rt');
        const an = angulo(x, y, s, tg, 15, 'nd-arc');
        g += an.arco;
        const hueco = an.cand.map(([u, w]) => [u - s * 6, w]).find(([u, w]) => L.libre(u - 4, w - 9, u + 4, w + 2));
        if (hueco) et += L.poner([hueco], 'α', 'cr-ctt', 11);
        et += L.poner([[xb + s * 20, y - lv / 2 + 4], [xb + s * 24, y - lv / 2 + 14]], _t('sen α'), 'cr-legt', 10.5);
        et += L.poner([[(x + xb) / 2, yb - 5], [(x + xb) / 2 + s * 4, yb - 14]], _t('cos α'), 'cr-legt', 10.5);
      }
      if (abajo) fuerza(x, y - 42, x, y - 8, sub(N, 'y'), v, r[v]); else fuerza(x, y - (fig.proyecta ? 5 : 6), x, y - (fig.proyecta ? lv : 42), sub(N, 'y'), v, r[v]);
      fuerza(x + 6 * s, y, x + (fig.proyecta ? lh : 42) * s, y, fig.proyecta ? sub(N, 'x') : 'H', 'H', r.H);
    };
    if (fig.desde === 0) reac('izq');
    if (fig.hasta === ult) reac('der');
    // fuerza en el corte
    if (fig.corte) {
      const i = fig.corte === 'der' ? fig.hasta : fig.desde, p = todos[i], s = fig.corte === 'der' ? 1 : -1;
      let u = { ux: s, uy: 0 }, simb = 'H';
      if (!uni) { const t = fig.corte === 'der' ? i : i - 1; u = direccion(fo, t, fig.corte === 'der' ? 'a' : 'b'); simb = sub('T', nom[todos[t].id] + nom[todos[t + 1].id]); }
      const x = X(p.x), y = Y(p.f);
      g += ln(x + 13 * u.ux + 8 * u.uy, y - 13 * u.uy + 8 * u.ux, x + 13 * u.ux - 8 * u.uy, y - 13 * u.uy - 8 * u.ux, 'tajo');
      if (uni) fuerza(x + 6 * s, y, x + 46 * s, y, 'H', 'H', r.H);
      else fuerza(x + 6 * u.ux, y - 6 * u.uy, x + 50 * u.ux, y - 50 * u.uy, simb, null, 0, 'nd-u');
    }
    // puntos y letras
    pts.forEach((p) => {
      const x = X(p.x), y = Y(p.f), o = p.id === 'izq' || p.id === 'der';
      g += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${o ? 4.5 : 3.2}" class="cr-n"/>`;
      if (p !== enO) et += L.poner([[x + (p.id === 'izq' ? 13 : -13), y - 8], [x + 13, y - 8], [x + 13, y + 17], [x - 13, y + 17], [x, y - 12]], nom[p.id], 'cr-nt', 12);
    });
    // ángulos ya descubiertos de los tramos
    if (!uni) r.tramos.forEach((t, i) => {
      if (i < fig.desde || i >= fig.hasta || !visible('ang:' + t.id)) return;
      const a = todos[i], b = todos[i + 1], arriba = a.f <= b.f ? a : b, s = arriba === a ? 1 : -1, x = X(arriba.x), y = Y(arriba.f), lg = Math.hypot(X(b.x) - X(a.x), Y(b.f) - Y(a.f));
      if (lg < 46) return;
      const an = angulo(x, y, s, -Math.abs(b.f - a.f) / (b.x - a.x), 20, 'nd-arc');
      g += ln(x, y, x + s * 28, y, 'cr-leg') + an.arco;
      const w = 20, libre = an.cand.find(([u, v]) => L.libre(u - w, v - 11, u + w, v + 3));
      if (libre) { et += S.texto(libre[0], libre[1], `${n(t.ang)}°`, 'cr-ctt ang', 'middle'); L.ocupar(libre[0] - w, libre[1] - 11, libre[0] + w, libre[1] + 3); }
    });
    // cotas
    if (fig.cotas) {
      const abajo = base + 24, xs = pts.filter((p) => !uni || p.id !== 'bajo' || fig.cotaX);
      g += ln(X(x0), abajo, X(x1), abajo, 'cr-ct');
      xs.forEach((p) => { g += `<circle cx="${r2(X(p.x))}" cy="${r2(abajo)}" r="2.4" class="cr-ctp"/>`; });
      for (let i = 1; i < xs.length; i += 1) {
        const a = xs[i - 1], b = xs[i], m = (X(a.x) + X(b.x)) / 2;
        let t = n(b.x - a.x);
        if (uni && fig.cotaX && !fo.completa) t = a.id === 'izq' ? 'x' : `${n(L0)} − x`;
        // las cotas que no caben sobre su tramo bajan a una segunda fila
        const cabe = X(b.x) - X(a.x) > 7 * t.length;
        g += S.texto(m, abajo + (cabe ? -5 : 15), t, 'cr-ctt', 'middle');
      }
      // alturas: del punto de momentos (o del más bajo) a los apoyos dibujados
      const ref = uni ? todos[1] : enO, niv = (p, lado) => {
        if (!ref || Math.abs(p.f - ref.f) < 1e-9 || Math.abs(Y(p.f) - Y(ref.f)) < 14) return;
        const xc = lado < 0 ? 20 : W - 10, ya = Y(p.f), yb = Y(ref.f), ym = (ya + yb) / 2, xt = xc - 5;
        g += ln(xc, ya, xc, yb, 'cr-ct') + ln(xc - 4, ya, xc + 4, ya, 'cr-ct') + ln(xc - 4, yb, xc + 4, yb, 'cr-ct');
        const sabida = uni || ref.id === 'izq' || ref.id === 'der' || visible('f:' + ref.id) || (e.dato.tipo === 'flecha' && e.dato.punto === ref.id);
        const t = sabida ? n(Math.abs(p.f - ref.f)) : sub('f', nom[ref.id]) + (Math.abs(p.f) < 1e-9 ? '' : `<tspan dy="-3"> ${p.f < 0 ? '+' : '−'} ${n(Math.abs(p.f))}</tspan>`);
        g += `<text x="${r2(xt)}" y="${r2(ym)}" class="cr-ctt" text-anchor="middle" transform="rotate(-90 ${r2(xt)} ${r2(ym)})">${t}</text>`;
      };
      if (fig.desde === 0) niv(todos[0], -1);
      if (fig.hasta === ult) niv(todos[ult], 1);
    }
    if (enO) g += monigote(X(enO.x), Y(enO.f), fig.corte === 'der' || (!fig.corte && fig.O === 0) ? (fig.corte ? 'l' : 'r') : fig.corte === 'izq' ? 'r' : fig.O === ult ? 'l' : 'b');
    if (fig.corte) {
      const x = fig.corte === 'der' ? (X(x1) + X(L0)) / 2 : (X(0) + X(x0)) / 2;
      et += L.poner([[x, Y(f1) + 30], [x, Y(f1) + 46], [x, Y(f0) - 14]], _t('parte separada'), 'cr-sep', 11);
    }
    return svg(W, r2(H), _t`${fig.corte ? _t('Parte del cable aislada') : _t('Cable aislado')} con sus cargas y sus fuerzas${enO ? _t`, momentos en ${nom[enO.id]}` : ''}`, g + et);
  }

  /* ---------- equilibrio de un punto, con las proyecciones de cada tracción ----------
     Adaptado de equilibrioNudo, de Articuladas: ejes X e Y, incógnita en verde a trazos, fuerzas ya
     calculadas en gris o violeta, ángulo con la horizontal y proyecciones T·cos α y T·sen α. */
  function nudo(e, r, fig, visible) {
    const nom = M.nombres(e), uni = e.carga.tipo === 'uniforme', fo = Pr.forma(e, r, visible), ult = fo.puntos.length - 1, i = fig.punto, p = fo.puntos[i];
    const F = [];
    if (i === 0 || i === ult) {
      const s = i ? 1 : -1, m = i ? 'Vb' : 'Va', v = visible(m), h = visible('H');
      F.push({ ux: s, uy: 0, cls: h ? 'nd-k' : 'nd-r', t: 'H' + (h ? ` = ${n(r.H)}` : '') });
      F.push({ ux: 0, uy: v && r[m] < 0 ? -1 : 1, cls: v ? 'nd-k' : 'nd-r', t: sub(nom[p.id], 'y') + (v ? ` = ${n(Math.abs(r[m]))}` : '') });
    } else F.push({ ux: 0, uy: -1, cls: 'nd-l', t: `${n(e.carga.lista[i - 1].P)} kN` });
    const tension = (k, desde, cls) => {
      const t = r.tramos[k], u = direccion(fo, k, desde), a = visible('ang:' + t.id), T = visible('T:' + t.id);
      // sin su ángulo descubierto, el tramo se dibuja con una inclinación cualquiera
      const real = a ? { ux: (desde === 'a' ? 1 : -1), uy: (desde === 'a' ? -1 : 1) * t.V / r.H } : u;
      const d = Math.hypot(real.ux, real.uy);
      F.push({ ux: real.ux / d, uy: real.uy / d, cls, t: sub('T', t.nombre) + (T ? ` = ${n(t.T)}` : ''), ang: a ? `${n(t.ang)}°` : `α<tspan class="sub" dy="3">${t.nombre}</tspan>`, proy: true });
    };
    if (uni) {
      const id = i ? 'der' : 'izq', q = r.extremos[i ? 1 : 0], a = visible('ang:' + id), tg = a ? q.V / r.H : 0.8, s = i ? -1 : 1, d = Math.hypot(1, tg);
      F.push({ ux: s / d, uy: -tg / d, cls: 'nd-u', t: sub('T', nom[p.id]) + (visible('T:' + id) ? ` = ${n(q.T)}` : ''), ang: a ? `${n(q.ang)}°` : `α<tspan class="sub" dy="3">${nom[p.id]}</tspan>`, proy: true });
    } else {
      if (i > 0) tension(i - 1, 'b', fig.incognita === i - 1 ? 'nd-u' : 'nd-c');
      if (i < ult) tension(i, 'a', fig.incognita === i ? 'nd-u' : 'nd-c');
    }
    return estrella(F, nom[p.id]);
  }

  function estrella(F, nombre) {
    const W = 240, H = 240, cx = W / 2, cy = H / 2, L = 78;
    const RT = S.rotulador({ x0: -40, y0: -20, x1: W + 40, y1: H + 20 }, 13);
    let g = S.flecha(cx - 112, cy, cx + 128, cy, 'nd-ax', 7) + S.flecha(cx, cy + 108, cx, cy - 116, 'nd-ax', 7) + `<text x="${cx + 131}" y="${cy + 5}" class="nd-axt">X</text><text x="${cx + 7}" y="${cy - 112}" class="nd-axt">Y</text>`, et = '';
    RT.ocupar(cx + 128, cy - 9, cx + 142, cy + 7); RT.ocupar(cx + 5, cy - 124, cx + 19, cy - 106); RT.ocupar(cx - 8, cy - 8, cx + 8, cy + 8);
    F.forEach((f) => { if (f.proy) g += ln(cx, cy, cx + f.ux * 98, cy - f.uy * 98, 'nd-b'); });
    F.forEach((f) => { f.x = cx + f.ux * (L + 9); f.y = cy - f.uy * (L + 9); g += S.flecha(cx + f.ux * 9, cy - f.uy * 9, f.x, f.y, f.cls, 9); RT.segmento(cx, cy, f.x, f.y); });
    // proyecciones
    F.filter((f) => f.proy && Math.abs(f.uy) > 0.02).forEach((f) => {
      g += ln(f.x, f.y, f.x, cy, 'nd-leg ' + f.cls) + ln(f.x, f.y, cx, f.y, 'nd-leg ' + f.cls);
      RT.linea(f.x, f.y, f.x, cy); RT.linea(f.x, f.y, cx, f.y);
    });
    F.forEach((f) => {
      const w = f.t.replace(/<[^>]*>/g, '').length * 3.8, sx = Math.sign(f.ux) || 1, sy = f.uy < 0 ? 1 : -1;
      et += RT.poner(Math.abs(f.ux) < 0.1 ? [[f.x + w + 8, f.y + 6], [f.x - w - 8, f.y + 6], [f.x, f.y + sy * 12 + 3]] : Math.abs(f.uy) < 0.1 ? [[f.x - sx * 14, f.y + 19], [f.x - sx * 14, f.y - 9], [f.x + sx * (w - 4), f.y + 18]] : [[f.x + sx * (w - 14), f.y + sy * 13 + 4], [f.x + sx * (w + 5), f.y + sy * 4 + 4], [f.x, f.y + sy * 16 + 4]], f.t, `nd-ft ${f.cls}t`, 13);
    });
    F.filter((f) => f.proy && Math.abs(f.uy) > 0.02).forEach((f) => {
      const an = angulo(cx, cy, f.ux, f.uy, 26, 'nd-arc');
      g += an.arco; et += RT.poner(an.cand, f.ang, 'nd-arct', 10.5);
      const s = f.x > cx ? 1 : -1, arriba = f.y < cy ? -1 : 1, T = [0.5, 0.35, 0.65, 0.2, 0.8];
      et += RT.poner([21, -21, 30].flatMap((d) => T.map((t) => [f.x + s * d, f.y + (cy - f.y) * t + 4])), _t('sen α'), `nd-legt ${f.cls}t`, 11);
      et += RT.poner([[arriba < 0 ? -6 : 14], [arriba < 0 ? 14 : -6]].flatMap(([d]) => T.map((t) => [f.x + (cx - f.x) * t, f.y + d])), _t('cos α'), `nd-legt ${f.cls}t`, 11);
    });
    et += RT.poner([[cx - 15, cy - 9], [cx + 15, cy - 9], [cx + 15, cy + 20], [cx - 15, cy + 20], [cx - 26, cy + 14]], nombre, 'nd-nt', 15);
    return `<svg class="nd-sk" viewBox="-40 -20 ${W + 80} ${H + 40}" role="img" aria-label="${_t`Equilibrio del punto ${nombre}, con las fuerzas y sus proyecciones`}">${g}<circle cx="${cx}" cy="${cy}" r="6" class="nd-n"/>${et}</svg>`;
  }

  /* ---------- triángulos semejantes, opuestos por el vértice como en clase ---------- */
  function triangulos(e, r, fig, visible) {
    const nom = M.nombres(e), k = fig.tramo, t = r.tramos[k], s = fig.lado === 'izq' ? 1 : -1, a = visible('ang:' + t.id);
    const v = s * t.V, baja = !a || v >= 0 ? 1 : -1, tg = a ? Math.abs(t.V) / r.H : 0.6, cx = 120, cy = 120, b = 88, h = Math.min(98, Math.max(14, b * tg));
    const i = fig.lado === 'izq' ? k : k + 1, j = i + s, pj = r.puntos[j], apoyo = i === 0 || i === r.puntos.length - 1, ap = pj.id === 'izq' || pj.id === 'der', d = e.dato;
    const tri = (q, cls) => `<polygon points="${cx},${cy} ${r2(cx + q * b)},${cy} ${r2(cx + q * b)},${r2(cy + q * s * baja * h)}" class="${cls}"/>`;
    // geométrico hacia el tramo (s) y de fuerzas al lado contrario (−s)
    let g = tri(s, 'tri-g') + tri(-s, 'tri-f');
    const txt = (x, y, tx, cls, an) => S.texto(x, y, tx, cls, an || 'middle');
    const an1 = angulo(cx, cy, s, -baja * tg, 24, 'nd-arc'), an2 = angulo(cx, cy, -s, baja * tg, 24, 'nd-arc'), al = a ? `${n(t.ang)}°` : 'α';
    g += an1.arco + an2.arco;
    const enAng = (q, sy) => (h > 52 ? txt(cx + q * 45, cy + sy * Math.min(15, 6 + 45 * tg * 0.42) + 4, al, 'nd-arct') : '');
    g += enAng(s, baja) + enAng(-s, -baja);
    const f0 = r.puntos[i].f, directo = apoyo && Math.abs(f0) < 1e-9, conocida = visible('f:' + pj.id) || (d.tipo === 'flecha' && d.punto === pj.id && visible('ang:' + t.id));
    const hs = ap ? 'h' : directo && baja > 0 ? sub('f', nom[pj.id]) : 'h', prev = apoyo || visible('f:' + r.puntos[i].id) || (d.tipo === 'flecha' && d.punto === r.puntos[i].id);
    const lado = (q) => (q > 0 ? 'start' : 'end');
    g += txt(cx + s * (b / 2 + 12), cy - baja * 9 + (baja > 0 ? 0 : 9), `${n(t.dx)} m`, 'nd-pt');
    g += txt(cx + s * (b + 6), cy + baja * h / 2 + 4, hs + (conocida && prev && a ? ` = ${n(Math.abs(t.df))}` : ''), 'nd-pt nd-ct', lado(s));
    const vis = visible('H'), Vis = apoyo ? visible(i === 0 ? 'Va' : 'Vb') : a;
    g += txt(cx - s * b / 2, cy + (baja > 0 ? 17 : -8), 'H' + (vis ? ` = ${n(r.H)}` : ''), 'nd-pt ' + (vis ? 'nd-kt' : 'nd-rt'));
    g += txt(cx - s * (b + 6), cy - baja * h / 2 + 4, apoyo ? sub(nom[r.puntos[i].id], 'y') + (Vis ? ` = ${n(Math.abs(t.V))}` : '') : Vis ? n(Math.abs(t.V)) : _t('T·sen α'), 'nd-pt ' + (Vis ? 'nd-kt' : 'nd-rt'), lado(-s));
    const T = visible('T:' + t.id);
    g += txt(cx - s * (b / 2 + 16), cy - baja * ((h * (b / 2 + 16)) / b + 12) + (baja > 0 ? 0 : 8), sub('T', t.nombre) + (T ? ` = ${n(t.T)}` : ''), 'nd-pt nd-ut', lado(s));
    g += txt(cx + s * 60, cy + baja * (h + 24), _t('tramo'), 'nd-tt') + txt(cx - s * 60, cy - baja * (h + 24), _t('fuerzas'), 'nd-tt') + `<circle cx="${cx}" cy="${cy}" r="4" class="nd-n"/>` + txt(cx + s * 9, cy + (baja > 0 ? -10 : 22), nom[r.puntos[i].id], 'nd-nt');
    return `<svg class="nd-sk" viewBox="-40 ${r2(cy - h - 44)} 320 ${r2(2 * h + 84)}" role="img" aria-label="${_t`Triángulo de fuerzas y triángulo del tramo ${t.nombre}, semejantes`}">${g}</svg>`;
  }

  /* ---------- polígono de fuerzas: todos los triángulos comparten H ---------- */
  function poligono(e, r) {
    const uni = e.carga.tipo === 'uniforme';
    const rayos = uni ? [{ t: sub('T', 'A'), V: r.Va, T: r.extremos[0].T }, { t: sub('T', 'C'), V: -r.Vb, T: r.extremos[1].T }] : r.tramos.map((t) => ({ t: sub('T', t.nombre), V: t.V, T: t.T }));
    const W = 460, alto = r.total, sup = Math.max(r.Va, 0), inf = Math.max(alto - r.Va, 0), k = Math.min(250 / r.H, 210 / (sup + inf)), y0 = 30 + sup * k;
    const x0 = (W - r.H * k) / 2 - 20, x1 = x0 + r.H * k, H = 30 + (sup + inf) * k + 30, L = S.rotulador({ x0: 0, y0: 0, x1: W, y1: H }, 12.5);
    let g = ln(x0, y0, x1, y0, 'cr-k'), et = '';
    L.linea(x0, y0, x1, y0); L.linea(x1, y0 - r.Va * k, x1, y0 + r.Vb * k);
    rayos.forEach((q) => { g += ln(x0, y0, x1, y0 - q.V * k, 'sc-tra'); L.linea(x0, y0, x1, y0 - q.V * k); });
    if (uni) { g += S.flecha(x1, y0 - r.Va * k, x1, y0 + r.Vb * k, 'cr-l', 9); et += S.texto(x1 + 9, y0 + (r.Vb - r.Va) * k / 2 + 4, `w·L = ${n(r.total)} kN`, 'cr-lt'); } else {
      let y = y0 - r.Va * k;
      e.carga.lista.forEach((q) => { g += S.flecha(x1, y, x1, y + q.P * k, 'cr-l', Math.min(9, q.P * k * 0.6)); et += S.texto(x1 + 9, y + q.P * k / 2 + 4, `${n(q.P)} kN`, 'cr-lt'); y += q.P * k; });
    }
    // cada tracción, escrita a lo largo de su rayo y por la cara de fuera
    rayos.forEach((q) => {
      const y1 = y0 - q.V * k, m = 0.3, xm = x0 + r.H * k * m, ym = y0 - q.V * k * m, l = q.V >= 0 ? -1 : 1;
      et += girado(xm, ym, x1, y1, `${q.t} = ${n(q.T)}`, 'sc-trat', l, 5, 12) || girado(xm, ym, x1, y1, q.t, 'sc-trat', l, 5, 12);
    });
    et += L.poner([[x0 - 40, y0 + 4]], `H = ${n(r.H)}`, 'cr-kt');
    g += `<circle cx="${r2(x0)}" cy="${r2(y0)}" r="3" class="cr-ctp"/>`;
    return svg(W, r2(H), _t('Polígono de fuerzas: los triángulos de todos los tramos comparten H'), g + et);
  }

  // Las dos parábolas que cumplen las alturas de los apoyos.
  function raices(fig) {
    const W = 460, { x, otra, ya, yc, L } = fig;
    const y = (s, v) => ya * ((s - v) / v) ** 2;       // altura sobre el punto bajo; en s = 0 vale ya
    const xs = [Math.min(0, otra), Math.max(L, otra)], m = (xs[1] - xs[0]) * 0.06, a = xs[0] - m, b = xs[1] + m;
    const kx = (W - 40) / (b - a), top = Math.max(ya, yc), ky = 120 / top, X = (s) => 20 + (s - a) * kx, Y = (h) => 40 + (top - h) * ky;
    const cur = (v, i, j) => { const p = []; for (let q = 0; q <= 60; q += 1) { const s = i + (j - i) * q / 60; p.push([X(s), Y(y(s, v))]); } return p; };
    let g = ln(20, Y(0), W - 20, Y(0), 'cr-ct');
    g += poli(cur(otra, xs[0], xs[1]), 'cab esq') + poli(cur(x, 0, L), 'cab');
    [[0, ya, 'A'], [L, yc, 'C']].forEach(([s, h, t]) => { g += `<circle cx="${r2(X(s))}" cy="${r2(Y(h))}" r="4.5" class="cr-n"/>` + S.texto(X(s), Y(h) - 10, t, 'cr-nt', 'middle'); });
    [[x, 'B', 'cr-kt'], [otra, _t('vértice descartado'), 'cr-nt']].forEach(([s, t, k]) => { const px = X(s); g += `<circle cx="${r2(px)}" cy="${r2(Y(0))}" r="3" class="cr-ctp"/>` + S.texto(Math.min(W - 60, Math.max(60, px)), Y(0) + 17, t, k, 'middle'); });
    return svg(W, 190, _t('Las dos parábolas que pasan por A y por C: una con el vértice dentro del vano y otra con el vértice fuera'), g);
  }

  function trozo() {
    const W = 460, H = 210, x0 = 110, x1 = 320, yb = 130, yt = 50, p = [];
    for (let i = 0; i <= 30; i += 1) { const t = i / 30; p.push([x0 + (x1 - x0) * t, yb - (yb - yt) * t * t]); }
    let g = ln(x0, yb, x1 + 34, yb, 'cr-bd') + ln(x1 + 26, yt, x1 + 26, yb, 'cr-ct') + poli(p, 'cab') + banda(x0, x1, 146, 20) + ln(x0, 186, x1, 186, 'cr-ct');
    g += S.texto((x0 + x1) / 2, 202, 'x', 'cr-ctt', 'middle') + S.texto(x1 + 32, (yt + yb) / 2 + 4, 'y', 'cr-ctt') + S.texto(x1 + 10, 162, 'w', 'cr-lt');
    g += S.flecha(x0 - 5, yb, x0 - 46, yb, 'cr-r', 9) + S.texto(x0 - 52, yb + 4, 'H', 'cr-rt', 'end') + S.flecha(x1 + 4, yt - 4, x1 + 32, yt - 26, 'nd-u', 9) + S.texto(x1 + 38, yt - 24, 'T', 'nd-ut') + S.texto(x1 + 6, yt + 16, 'P', 'cr-nt');
    g += S.flecha((x0 + x1) / 2, 84, (x0 + x1) / 2, 142, 'cr-l', 10) + S.texto((x0 + x1) / 2 - 8, 94, 'w·x', 'cr-lt', 'end');
    g += monigote(x1, yt, 'l');
    g += `<circle cx="${x0}" cy="${yb}" r="4" class="cr-n"/><circle cx="${x1}" cy="${yt}" r="4" class="cr-n"/>` + S.texto(x0, yb - 10, 'B', 'cr-nt', 'middle');
    return svg(W, H, _t('Parte del cable entre el punto más bajo y un punto cualquiera, con H, la tracción T y la resultante w·x'), g);
  }

  // Rótulo girado con la pendiente de un segmento, por encima (lado = −1) o por debajo (+1).
  function girado(xa, ya, xb, yb, t, cls, lado, sep, fs) {
    const lg = Math.hypot(xb - xa, yb - ya), a = Math.atan2(yb - ya, xb - xa), an = t.replace(/<[^>]*>/g, '').length * 0.6 * (fs || 13);
    if (an > lg - 4) return '';
    const d = lado < 0 ? -sep : sep + (fs || 13) * 0.75, x = (xa + xb) / 2 - Math.sin(a) * d, y = (ya + yb) / 2 + Math.cos(a) * d;
    return `<text x="${r2(x)}" y="${r2(y)}" text-anchor="middle" class="${cls}" transform="rotate(${r2(a * 180 / Math.PI)} ${r2(x)} ${r2(y)})">${t}</text>`;
  }

  // Exploración: el cable del ejercicio y el que resulta con otra H, cada uno con la tracción y el
  // ángulo escritos sobre sus tramos. El grosor es proporcional a la tracción.
  // Todo lo que cambia con H: reacciones, flecha y tracción máxima. La flecha se sigue en x = seccion: el
  // punto cuya flecha es el dato o, si el dato es otro, el de momento máximo de la viga equivalente.
  function estadoFamilia(e, r, factor) {
    const H = r.H * factor, m = M.desnivel(e) / M.luz(e), uni = e.carga.tipo === 'uniforme', nom = M.nombres(e);
    const c = uni ? null : (e.dato.tipo === 'flecha' && e.carga.lista.find((q) => q.id === e.dato.punto)) || e.carga.lista.reduce((a, q) => (r.viga.M(q.x) > r.viga.M(a.x) + 1e-9 ? q : a), e.carga.lista[0]);
    const seccion = uni ? M.luz(e) / 2 : c.x, Mo = r.viga.M(seccion), VA = r.viga.A - H * m, VB = r.viga.B + H * m, RA = Math.hypot(H, VA), RB = Math.hypot(H, VB), enA = RA > RB + 1e-9, empate = Math.abs(RA - RB) <= 1e-9 * RA && (uni || r.tramos.length > 1);
    // con los apoyos a distinta altura se mide desde la recta que los une: es f′, no la f del enunciado
    const punto = !uni ? nom[c.id] : m ? '' : nom.bajo, ft = punto ? sub(m ? 'f′' : 'f', punto) : 'f′', fl = (m ? 'f′' : 'f') + punto;
    return { H, VA, VB, RA, RB, Mo, f: Mo / H, ft, fl, punto, seccion, Tmax: Math.max(RA, RB), maxA: enA || empate, maxB: !enA, donde: (empate ? [0, 1] : [enA ? 0 : 1]).map((i) => (uni ? [nom.izq, nom.der][i] : _t`el tramo ${r.tramos[i ? r.tramos.length - 1 : 0].nombre}`)).join(_t(' y en ')) };
  }

  function familia(e, r, factor, chico, panel) {
    const L = M.luz(e), dy = M.desnivel(e), W = chico ? 520 : Math.min(1240, Math.max(700, panel || 1240)), medio = W < 1000, V = r.viga, uni = e.carga.tipo === 'uniforme', nom = M.nombres(e);
    const xs = uni ? [...Array(61)].map((_, i) => L * i / 60) : r.puntos.map((p) => p.x);
    const f = (x, H) => V.M(x) / H - dy * x / L, E = estadoFamilia(e, r, factor), ext = [0.5, 2].map((q) => estadoFamilia(e, r, q));
    // escala de fuerzas, la misma en todo el recorrido del deslizador
    const Vm = Math.max(...ext.flatMap((q) => [q.VA, q.VB]).map(Math.abs)), ks = Math.min((chico ? 60 : medio ? 100 : 130) / (2 * r.H), (chico ? 90 : 130) / Vm), cima = Vm * ks + 40;
    const lo = Math.min(0, -dy), hi = Math.max(...xs.map((x) => f(x, r.H * 0.5)));
    const k = Math.min((W - (chico ? 220 : medio ? 390 : 470)) / L, (chico ? 330 : 350) / (hi - lo)), ox = (W - L * k) / 2, X = (x) => ox + x * k, Y = (q) => cima + (q - lo) * k;
    // el grosor crece con el cuadrado de la tracción, para que las diferencias se vean; misma escala en todo el recorrido
    const tope = Math.max(...ext.map((q) => q.Tmax)), ancho = (T) => Math.max(1.6, 14 * (T / tope) ** 2);
    const distinto = Math.abs(Math.log2(factor)) > 0.12;
    let g = ln(X(0), Y(0), X(L), Y(-dy), 'cr-bd') + `<g class="tenue">${S.apoyoFijo(X(0), Y(0), 270, 1)}${S.apoyoFijo(X(L), Y(-dy), 270, 1)}</g>`, et = '';
    const esMax = (i) => (i === 0 && E.maxA) || (i === r.tramos.length - 1 && E.maxB);
    const cable = (H, vivo) => {
      const pz = xs.map((x) => [X(x), Y(f(x, H))]), VA = r.viga.A - H * dy / L, T = (v) => Math.hypot(H, v), cls = vivo ? 'fam-t' : 'fam-t base';
      // tramos, o trozos de tangente representativos si la carga es uniforme
      const seg = [];
      if (uni) {
        if (vivo) xs.slice(1).forEach((x, i) => { g += `<line x1="${r2(pz[i][0])}" y1="${r2(pz[i][1])}" x2="${r2(pz[i + 1][0])}" y2="${r2(pz[i + 1][1])}" class="cab${(E.maxA && x <= 0.12 * L + 1e-9) || (E.maxB && xs[i] >= 0.88 * L - 1e-9) ? ' max' : ''}" style="stroke-width:${r2(ancho(T(VA - e.carga.w * (x + xs[i]) / 2)))}"/>`; });
        else g += poli(pz, 'cab base');
        [[0.02, 0.24], [0.26, 0.48], [0.52, 0.74], [0.76, 0.98]].forEach(([a, b]) => { const x = L * (a + b) / 2, v = VA - e.carga.w * x; seg.push([X(L * a), Y(f(L * a, H)), X(L * b), Y(f(L * b, H)), T(v), Math.atan(Math.abs(v) / H)]); });
      } else {
        const vs = r.tramos.map((_, i) => VA - e.carga.lista.slice(0, i).reduce((s, q) => s + q.P, 0));
        vs.forEach((v, i) => {
          seg.push([...pz[i], ...pz[i + 1], T(v), Math.atan(Math.abs(v) / H)]);
          g += vivo ? `<line x1="${r2(pz[i][0])}" y1="${r2(pz[i][1])}" x2="${r2(pz[i + 1][0])}" y2="${r2(pz[i + 1][1])}" class="cab${esMax(i) ? ' max' : ''}" style="stroke-width:${r2(ancho(T(v)))}"/>` : ln(...pz[i], ...pz[i + 1], 'cab base');
        });
      }
      if (vivo || distinto) seg.forEach(([xa, ya, xb, yb, t, a], i) => {
        const ang = `${n(a * 180 / Math.PI)}°`, nombre = uni ? 'T' : sub('T', r.tramos[i].nombre);
        if (vivo) {
          const lg = Math.hypot(xb - xa, yb - ya), mx = !uni && esMax(i), sp = 6 + ancho(t) / 2, ct = cls + (mx ? ' max' : '');
          et += [[`${nombre} = ${n(t)} kN${mx ? ' ' + _t('(máx.)') : ''}`, 14], [`${n(t)}${mx ? ' ' + _t('máx.') : ''}`, 13], [n(t), 13]].reduce((a, [q, fs]) => a || girado(xa, ya, xb, yb, q, ct, -1, sp, mx ? fs + 1 : fs), '');
          if (!uni && lg > 60 && a > 0.05) {
            const arriba = ya <= yb, x = arriba ? xa : xb, y = arriba ? ya : yb, s = arriba ? 1 : -1, an = angulo(x, y, s, -Math.tan(a), 30, 'nd-arc');
            g += ln(x, y, x + s * 44, y, 'cr-leg') + an.arco;
          }
          et += girado(xa, ya, xb, yb, `α = ${ang}`, 'fam-a', 1, sp, 13) || girado(xa, ya, xb, yb, ang, 'fam-a', 1, sp, 12);
        } else {
          const xm = ((xa + xb) / 2 - ox) / k;
          if (Math.abs(f(xm, E.H) - f(xm, H)) * k * Math.cos(Math.atan2(yb - ya, xb - xa)) > 34) et += girado(xa, ya, xb, yb, `${n(t)} kN · ${ang}`, cls, factor > 1 ? 1 : -1, 6, 12);
        }
      });
    };
    cable(r.H, false); cable(E.H, true);
    // profundidad f, desde la recta que une los apoyos
    const xf = X(E.seccion), y0 = Y(-dy * E.seccion / L), y1 = Y(f(E.seccion, E.H));
    g += ln(xf, y0, xf, y1, 'fam-f') + ln(xf - 5, y0, xf + 5, y0, 'fam-f') + ln(xf - 5, y1, xf + 5, y1, 'fam-f');
    const yr = (y0 + y1) / 2;            // girada junto a su línea; si no cabe, encima de la recta
    et += y1 - y0 > (chico ? 112 : 92) ? `<text x="${r2(xf - 8)}" y="${r2(yr)}" class="fam-ft" text-anchor="middle" transform="rotate(-90 ${r2(xf - 8)} ${r2(yr)})">${E.ft} = ${n(E.f)} m</text>` : S.texto(xf, y0 - 9, `${E.ft} = ${n(E.f)} m`, 'fam-ft', 'middle');
    r.puntos.forEach((p) => {
      if (uni && p.id === 'bajo') return;
      const y = Y(f(p.x, E.H)), o = p.id === 'izq' || p.id === 'der';
      g += `<circle cx="${r2(X(p.x))}" cy="${r2(y)}" r="${o ? 5 : 4}" class="cr-n"/>`;
      if (!o) et += S.texto(X(p.x), y + 22, nom[p.id], 'cr-nt', 'middle');
    });
    // reacciones: R en la dirección del cable, con sus proyecciones H y V, a escala
    [['izq', 0, -1, E.VA, E.RA], ['der', L, 1, E.VB, E.RB]].forEach(([id, x, s, v, R]) => {
      const a = X(x), b = Y(f(x, E.H)), xh = a + s * E.H * ks, yv = b - v * ks, u = v < 0 ? -1 : 1, N = nom[id], mx = (id === 'izq' ? E.maxA : E.maxB) ? ' max' : '';
      g += ln(xh, b, xh, yv, 'cr-leg') + ln(a, yv, xh, yv, 'cr-leg') + S.flecha(a, b, xh, b, 'cr-k', 10) + (Math.abs(v * ks) > 3 ? S.flecha(a, b, a, yv, 'cr-k', Math.min(10, Math.abs(v * ks))) : '') + S.flecha(a, b, xh, yv, 'fam-r' + mx, 11);
      et += S.texto(a + s * 6, b + (u > 0 ? 21 : -9), `H = ${n(E.H)}`, 'fam-kt', s < 0 ? 'end' : 'start');
      et += S.texto(a + s * 6, yv + (u > 0 ? -9 : 19), `${sub(N, 'y')} = ${n(Math.abs(v))}`, 'fam-kt', s < 0 ? 'start' : 'end');
      if (!chico) et += S.texto(xh + s * 8, yv + (u > 0 ? 3 : 8), `${sub('R', N)} = ${n(R)}`, 'fam-rt' + mx, s < 0 ? 'end' : 'start');
      et += S.texto(a - s * 15, b - 8, N, 'cr-nt', 'middle');
    });
    return svg(W, r2(Y(hi) + 34), _t`Cable con H = ${n(E.H)} kN: reacciones con sus proyecciones, flecha ${E.fl}, y tracción y ángulo de cada tramo. A trazos, el cable del ejercicio`, g + et, chico ? 'ancho chico' : 'ancho');
  }

  // H y la flecha sobre su curva: el rectángulo que forman tiene siempre la misma área.
  function familiaHf(e, r, factor, W = 400, alto = 238) {
    const E = estadoFamilia(e, r, factor), B = estadoFamilia(e, r, 1), x0 = 40, y0 = alto - 26, kx = (W - 70) / (2 * B.H), ky = (y0 - 26) / (2 * B.f), X = (h) => x0 + h * kx, Y = (q) => y0 - q * ky, p = [];
    for (let i = -50; i <= 50; i += 1) { const h = B.H * 2 ** (i / 50); p.push([X(h), Y(B.Mo / h)]); }
    let g = `<rect x="${x0}" y="${r2(Y(E.f))}" width="${r2(E.H * kx)}" height="${r2(E.f * ky)}" class="fam-area"/>` + S.flecha(x0, y0, W - 10, y0, 'nd-ax', 7) + S.flecha(x0, y0, x0, 8, 'nd-ax', 7) + poli(p, 'fam-hf');
    g += `<circle cx="${r2(X(B.H))}" cy="${r2(Y(B.f))}" r="4.5" class="cr-n"/><circle cx="${r2(X(E.H))}" cy="${r2(Y(E.f))}" r="6" class="fam-pt"/>`;
    g += ln(x0, y0, X(E.H), y0, 'fam-eh') + ln(x0, y0, x0, Y(E.f), 'fam-f');
    g += S.texto(Math.max(x0 + 40, X(E.H / 2)), y0 + 18, `H = ${n(E.H)} kN`, 'fam-kt', 'middle');
    const ym = Y(E.f / 2);
    g += `<text x="${x0 - 9}" y="${r2(Math.min(ym, y0 - 34))}" class="fam-ft" text-anchor="middle" transform="rotate(-90 ${x0 - 9} ${r2(Math.min(ym, y0 - 34))})">${E.ft} = ${n(E.f)} m</text>`;
    g += S.texto(W - 8, 24, `H · ${E.ft} = ${n(E.Mo)} kN·m`, 'fam-m', 'end') + S.texto(W - 8, 44, _t('el área no cambia'), 'cr-legt', 'end');
    return svg(W, alto, _t`Curva que relaciona H y ${E.fl}. Con H = ${n(E.H)} kN, ${E.fl} = ${n(E.f)} m`, g);
  }

  // Barras de fuerzas, todas a la misma escala. La marca indica el valor en el cable del ejercicio.
  function familiaBarras(e, r, factor, W = 400, alto = 238) {
    const E = estadoFamilia(e, r, factor), B = estadoFamilia(e, r, 1), nom = M.nombres(e), tope = Math.max(...[0.5, 2].map((q) => estadoFamilia(e, r, q).Tmax)), x0 = 84, k = (W - 176) / tope;
    const fila = ([t, v, b, cls], i) => { const y = 16 + i * (alto - 50) / 4; return S.texto(x0 - 10, y + 16, t, 'fam-n', 'end') + `<rect x="${x0}" y="${y}" width="${r2(Math.max(1, Math.abs(v) * k))}" height="22" rx="3" class="${cls}"/>` + ln(x0 + Math.abs(b) * k, y - 3, x0 + Math.abs(b) * k, y + 25, 'fam-marca') + S.texto(x0 + Math.max(Math.abs(v), Math.abs(b)) * k + 8, y + 16, `${n(v)} kN`, 'fam-v'); };
    const g = [['H', E.H, B.H, 'fam-bk'], [sub(nom.izq, 'y'), E.VA, B.VA, 'fam-bk'], [sub(nom.der, 'y'), E.VB, B.VB, 'fam-bk'], [sub('T', _t('máx')), E.Tmax, B.Tmax, 'fam-bt']].map(fila).join('');
    return svg(W, alto, _t`H = ${n(E.H)}, ${nom.izq} vertical = ${n(E.VA)}, ${nom.der} vertical = ${n(E.VB)}, tracción máxima = ${n(E.Tmax)} kN, en ${E.donde}`, g + S.texto(16, alto - 30, _t`Máxima en ${E.donde}, en verde en el dibujo.`, 'cr-legt') + S.texto(16, alto - 12, _t('La marca vertical es el cable del ejercicio.'), 'cr-legt'));
  }
  const uni = (e) => e.carga.tipo === 'uniforme';

  // Devuelve el croquis de un paso. «nudo» da dos figuras: el punto aislado y los triángulos.
  function dibujar(e, r, fig, visible) {
    if (!fig) return '';
    if (fig.tipo === 'cuerpo') return cuerpo(e, r, fig, visible);
    if (fig.tipo === 'trozo') return trozo();
    if (fig.tipo === 'raices') return visible('raiz/sol') ? raices(fig) : cuerpo(e, r, { desde: 0, hasta: 2, cotas: true, cotaX: true }, visible);
    if (fig.tipo === 'triangulos') return `<div class="ndfig una">${triangulos(e, r, fig, visible)}</div>`;
    if (fig.tipo === 'nudo') return `<div class="ndfig${fig.incognita === null || fig.incognita === 'uni' ? ' una' : ''}">${nudo(e, r, fig, visible)}${fig.incognita === null || fig.incognita === 'uni' ? '' : triangulos(e, r, { tramo: fig.incognita, lado: fig.lado }, visible)}</div>`;
    return '';
  }

  const Croquis = { dibujar, poligono, familia, familiaHf, familiaBarras, estadoFamilia, girado, angulo, curva, banda, monigote, sub, ln, poli, svg };
  raiz.EC = raiz.EC || {};
  raiz.EC.Croquis = Croquis;
  if (typeof module !== 'undefined') module.exports = Croquis;
})(typeof window !== 'undefined' ? window : globalThis);
