/* =====================================================================
   Estructuras de cables · Dibujo principal (texto SVG)
   Dos capas. El enunciado no se mueve: apoyos, cargas, dato, incógnitas y
   el cable por determinar, en rojo y con una forma orientativa. Encima, en
   azul oscuro, los tramos del cable resuelto a medida que se descubren.
   marco(): escala y posición. Sale del enunciado; solo se amplía si algo ya
   descubierto no cabe.   pintar(): el contenido.
   Las zonas que se pueden pulsar llevan data-carga, data-dato, data-apoyo o
   data-cota; con op.fijo (enunciado en miniatura) no hay ninguna.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const EC = raiz.EC || {};
  const S = EC.Svg || require('../comun/svg.js');
  const M = EC.Modelo || require('../modelo.js');
  const Pr = EC.Practica || require('../didactica/practica.js');
  const Cr = EC.Croquis || require('./croquis.js');
  const _t = S.t, r2 = S.r2, n = (v) => S.num(v, 2), { ln, poli, sub, girado, angulo } = Cr;

  function marco(e, r, visible, W, H) {
    const L = M.luz(e), uni = e.carga.tipo === 'uniforme', estrecho = W < 560, mx = estrecho ? 73 : 150, md = mx + (estrecho && Math.abs(M.desnivel(e)) > 1e-9 ? 28 : 0), arriba = 104, abajo = uni ? 144 : estrecho && e.carga.lista.length > 3 ? 160 : 146;
    const f = Pr.esquema(e).map((q) => q.f), lo = Math.min(...f), alto = Math.max(Math.max(...f) - lo, 0.5);
    const tope = Math.max(...Pr.forma(e, r, visible).puntos.map((q) => q.f)) - lo;
    const libre = H - arriba - abajo;
    let k = Math.min((W - mx - md) / L, libre / (alto * 1.12));
    if (tope * k > libre) k = libre / tope;
    k = Math.max(k, 0.5);          // panel aún sin ancho
    return { k, ox: (W - L * k - (md - mx)) / 2, oy: arriba + Math.max(0, (libre - alto * k) / 2.6) - lo * k };
  }

  // op: { W, H, k, ox, oy, sel, abierta, fijo, ver: {cargas, cotas, reacciones, angulos, tracciones} }
  function pintar(e, r, visible, op) {
    const { W, H, k, ox, oy, ver } = op, X = (x) => ox + x * k, Y = (f) => oy + f * k;
    const nom = M.nombres(e), fo = Pr.forma(e, r, visible), p = fo.puntos, en = Pr.esquema(e), L = M.luz(e), dy = M.desnivel(e), uni = e.carga.tipo === 'uniforme', d = e.dato;
    const ok = !!r && r.valido, estrecho = W < 560;
    const R = S.rotulador({ x0: 0, y0: 0, x1: W, y1: H }, 13.5);
    let g = '', et = '', hit = '';
    const editable = (clave, t) => (op.fijo ? t : `<g class="cota${op.abierta === clave ? ' abierta' : ''}" data-cota="${clave}">${t}</g>`);
    const resuelto = (i) => ok && !uni && p[i].conocido && p[i + 1].conocido && visible('ang:' + r.tramos[i].id);
    const todo = uni ? fo.completa : ok && r.tramos.every((_, i) => resuelto(i));

    // rejilla
    if (!op.fijo) {
      const paso = [0.5, 1, 2, 5, 10, 20, 50, 100].find((q) => q * k >= 17) || 200;
      for (let i = Math.ceil(-ox / k / paso); X(i * paso) <= W; i += 1) g += ln(X(i * paso), 0, X(i * paso), H, 'rj' + (i % 2 ? '' : ' may'));
      for (let i = Math.ceil(-oy / k / paso); Y(i * paso) <= H; i += 1) g += ln(0, Y(i * paso), W, Y(i * paso), 'rj' + (i % 2 ? '' : ' may'));
    }
    // horizontal de A, desde la que se miden las flechas
    g += ln(X(0), Y(0), X(L), Y(0), 'nivel');

    // cable del enunciado, siempre
    const linea = (q, uniforme) => (uniforme ? Cr.curva(e, { puntos: q }, 0, L) : q.map((z) => [z.x, z.f])).map(([x, f]) => [X(x), Y(f)]);
    const ze = linea(en, uni);
    g += poli(ze, 'enun' + (todo ? ' hecho' : ''));
    if (!todo) ze.slice(1).forEach((q, i) => R.linea(ze[i][0], ze[i][1], q[0], q[1]));
    else if (!uni) en.slice(1, -1).forEach((q, i) => { if (Math.abs(q.f - p[i + 1].f) * k > 8) g += `<circle cx="${r2(X(q.x))}" cy="${r2(Y(q.f))}" r="3" class="enun-n"/>`; });
    // cable resuelto; donde la tracción está descubierta, el grosor crece con su cuadrado, para que se note
    const grosor = (T) => Math.max(1.6, 11 * (T / r.Tmax) ** 2), gruesa = (a, b, T) => `<line x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" class="cab" style="stroke-width:${r2(grosor(T))}"/>`;
    const conT = (id) => ok && ver.tracciones && visible('T:' + id);
    if (uni && fo.completa) { const z = linea(p, true); g += conT('izq') && conT('der') ? z.slice(1).map((q, i) => gruesa(z[i], q, Math.hypot(r.H, r.Va - e.carga.w * ((z[i][0] + q[0]) / 2 - ox) / k))).join('') : poli(z, 'cab'); z.slice(1).forEach((q, i) => R.linea(z[i][0], z[i][1], q[0], q[1])); }
    if (!uni) p.slice(1).forEach((b, i) => { const a = p[i]; if (resuelto(i)) { const t = r.tramos[i]; g += conT(t.id) ? gruesa([X(a.x), Y(a.f)], [X(b.x), Y(b.f)], t.T) : ln(X(a.x), Y(a.f), X(b.x), Y(b.f), 'cab'); R.linea(X(a.x), Y(a.f), X(b.x), Y(b.f)); } });
    p.forEach((q) => R.ocupar(X(q.x) - 7, Y(q.f) - 7, X(q.x) + 7, Y(q.f) + 7));

    if (!uni && ver.cargas) p.slice(1, -1).forEach((q) => R.segmento(X(q.x), Y(q.f) + 8, X(q.x), Y(q.f) + 48));
    // letras de los puntos, antes que ningún otro rótulo
    [['izq', p[0], -1], ['der', p[p.length - 1], 1]].forEach(([id, q, s]) => { const x = X(q.x), y = Y(q.f); R.ocupar(x - 20, y - 36, x + 20, y); et += R.poner([[x + 16 * s, y + 20], [x - 18 * s, y + 20]], nom[id], 'lt', 15.5); });
    const hondo = en.reduce((a, q) => (q.f > a.f ? q : a), en[0]).x;
    p.slice(1, -1).forEach((q) => { const x = X(q.x), y = Y(q.f), s = uni ? (q.x > L / 2 + 1e-9 ? -1 : 1) : q.x < hondo ? -1 : 1; et += R.poner([[x + 15 * s, y + 20], [x - 15 * s, y + 20], [x + 15, y - 9], [x - 15, y - 9]], nom[q.id], 'lt', 15.5); });

    // flechas: cotas verticales desde la horizontal de A, sobre la vertical de cada punto. El rótulo va
    // siempre a un lado de esa vertical, a la derecha si cabe y si no a la izquierda.
    if (ver.reacciones) [p[0], p[p.length - 1]].forEach((q) => R.segmento(X(q.x), Y(q.f) - 40, X(q.x), Y(q.f) - 70));
    const medio = p.slice(1, -1), claseF = (q) => (d.tipo === 'bajo' || (d.tipo === 'flecha' && d.punto === q.id) ? 'dato' : ok && visible('f:' + q.id) ? '' : 'incog');
    medio.forEach((q) => {
      const x = X(q.x), y = Y(q.f), y0 = Y(0), c = claseF(q);
      g += ln(x, y0, x, y, 'gflecha ' + c) + `<circle cx="${r2(x)}" cy="${r2(y0)}" r="2.6" class="gfp ${c}"/>`;
      R.linea(x, y0, x, y);
    });
    if (d.tipo === 'bajo') g += ln(X(0), Y(d.valor), X(L), Y(d.valor), 'nivel');
    const rotFlecha = (q, t, cls, corto) => {
      const x = X(q.x), y0 = Y(0), arriba = Math.min(y0, Y(q.f)) - 6, h = Y(q.f) - y0, m = y0 + h / 2 + 4, an = (op.fijo ? 6 : 8.1) * t.replace(/<[^>]*>/g, '').length, dentro = [0.5, 0.35, 0.65, 0.2, 0.8].map((k) => y0 + h * k + 4);
      const vs = [m, ...dentro.filter((v) => Math.abs(h) > 26 || v === m), m - 7, m + 7, m - 14, arriba];
      const cajas = vs.flatMap((v) => [1, -1].map((s) => ({ v, s, c: R.coste(s > 0 ? x + 5 : x - 5 - an, v - 12, s > 0 ? x + 5 + an : x - 5, v + 5) })));
      let a = cajas.find((q2) => q2.c === 0);
      // en el enunciado pequeño, si no cabe derecho, girado junto a su vertical
      if (!a && (op.fijo || estrecho) && Math.abs(h) > an + 4) {
        const vm = Math.min(y0, y0 + h) + an / 2 + 3, xr = R.coste(x - 19, vm - an / 2, x - 3, vm + an / 2) <= R.coste(x + 3, vm - an / 2, x + 19, vm + an / 2) ? x - 6 : x + 16;
        R.ocupar(xr - 12, vm - an / 2, xr + 4, vm + an / 2);
        return `<text x="${r2(xr)}" y="${r2(vm)}" class="${cls}" text-anchor="middle" transform="rotate(-90 ${r2(xr)} ${r2(vm)})">${t}</text>`;
      }
      // y si tampoco, solo el valor
      if (!a && (op.fijo || estrecho) && corto) return rotFlecha(q, corto, cls);
      a = a || cajas.reduce((b, q2) => (q2.c < b.c - 1 ? q2 : b));
      R.ocupar(a.s > 0 ? x + 5 : x - 5 - an, a.v - 12, a.s > 0 ? x + 5 + an : x - 5, a.v + 5);
      return `<text x="${r2(x + a.s * 8)}" y="${r2(a.v)}" class="${cls}" text-anchor="${a.s > 0 ? 'start' : 'end'}">${t}</text>`;
    };
    medio.forEach((q) => {
      const c = claseF(q), f = sub('f', nom[d.tipo === 'bajo' ? 'bajo' : q.id]);
      if (c === 'dato') et += editable('dato', rotFlecha(q, `${f} = ${n(d.valor)} m`, 'ctt dt', `${n(d.valor)} m`));
      else et += rotFlecha(q, `${f} = ${c ? '?' : n(q.f) + ' m'}`, c || 'fval');
    });

    // apoyos, colgados de arriba, y reacciones: incógnitas al principio, con su valor después
    [['izq', p[0]], ['der', p[p.length - 1]]].forEach(([id, q]) => {
      const x = X(q.x), y = Y(q.f), s = id === 'izq' ? -1 : 1, v = id === 'izq' ? 'Va' : 'Vb';
      g += `<g class="ob-apoyo${op.sel === id ? ' sel' : ''}">${S.apoyoFijo(x, y, 270, 1.15)}</g>`;
      if (id === 'der' && !op.fijo) hit += `<rect x="${r2(x - 22)}" y="${r2(y - 40)}" width="44" height="52" class="hit" data-apoyo="der"><title>${_t`Apoyo ${nom.der}: arrástralo para cambiar la luz y el desnivel`}</title></rect>`;
      if (!ver.reacciones) return;
      const vv = ok && visible(v), vh = ok && visible('H'), a = y - 40, b = y - 76, cv = vv ? 'reac calc' : 'reac', ch = vh ? 'reac calc' : 'reac';
      g += vv && r[v] < 0 ? S.flecha(x, b, x, a, cv, 10) : S.flecha(x, a, x, b, cv, 10);
      R.segmento(x, a, x, b + 4);
      et += R.poner([[x, b - 11], [x - 50 * s, b + 12], [x + 50 * s, b + 12]], `${sub(nom[id], 'y')} = ${vv ? n(Math.abs(r[v])) + ' kN' : '?'}`, vv ? 'reac-t calc' : 'reac-t');
      g += S.flecha(x + 9 * s, y, x + 48 * s, y, ch, 10);
      R.segmento(x + 9 * s, y, x + 48 * s, y);
      if (!vh) {                                   // incógnita: siempre pegada a su flecha
        const an = estrecho ? 23 : 25, cx = x + 48 * s;
        et += `<text x="${r2(cx)}" y="${r2(y - 11)}" class="reac-t" text-anchor="middle">${sub(nom[id], 'x')} = ?</text>`;
        R.ocupar(cx - an, y - 24, cx + an, y - 5);
        return;
      }
      if (estrecho && id === 'der') return;
      et += R.poner([[x + 64 * s, y + 20], [x + 52 * s, y + 36], [x + 40 * s, y - 9]], `H = ${n(r.H)}${estrecho ? '' : ' kN'}`, 'reac-t calc');
    });

    const xDes = Math.min(W - 18, X(L) + (estrecho ? 82 : 128));
    if (ver.cotas && Math.abs(dy) > 1e-9) R.linea(xDes, Y(0), xDes, Y(-dy));

    // tracción y ángulo de cada tramo resuelto, girados con su pendiente
    if (!uni) p.slice(1).forEach((b, i) => {
      const a = p[i];
      if (!resuelto(i)) return;
      const t = r.tramos[i], xa = X(a.x), ya = Y(a.f), xb = X(b.x), yb = Y(b.f), lg = Math.hypot(xb - xa, yb - ya), T = conT(t.id), sep = 6 + grosor(t.T) / 2;
      if (T) {
        // debajo del tramo o, si ahí pisa otro rótulo, encima; completo o, si no cabe, solo el valor
        const ux = (xb - xa) / lg, uy = (yb - ya) / lg, cand = [[`${sub('T', t.nombre)} = ${n(t.T)} kN`, 13, 1], [`${sub('T', t.nombre)} = ${n(t.T)} kN`, 13, -1], [n(t.T), 12, 1], [n(t.T), 12, -1]].map(([tx, fs, s]) => {
          const svg = girado(xa, ya, xb, yb, tx, 'tval', s, sep, fs), m = 0.3 * fs * tx.replace(/<[^>]*>/g, '').length, D = s * (sep + 5);
          let coste = 0;
          if (svg) for (let u = -m; u <= m; u += 8) { const x = (xa + xb) / 2 + u * ux - uy * D, y = (ya + yb) / 2 + u * uy + ux * D; coste += R.coste(x - 4, y - 4, x + 4, y + 4); }
          return { svg, coste, s };
        }).filter((c) => c.svg);
        const mejor = cand.find((c) => c.coste === 0) || cand.reduce((a, c) => (!a || c.coste < a.coste - 1e-6 ? c : a), null), q = mejor ? mejor.svg : '', lado = mejor ? mejor.s : 1;
        et += q;
        if (q) { const m = 0.25, vx = -uy * 15 * lado, vy = ux * 15 * lado; R.segmento(xa + (xb - xa) * m + vx, ya + (yb - ya) * m + vy, xb - (xb - xa) * m + vx, yb - (yb - ya) * m + vy); }
      }
      if (ver.angulos && lg > 44 && t.ang > 1.5) {
        const arriba = ya <= yb, x = arriba ? xa : xb, y = arriba ? ya : yb, s = arriba ? 1 : -1, an = angulo(x, y, s, -Math.abs(t.V) / r.H, 26, 'angarc');
        g += ln(x, y, x + s * 40, y, 'angref') + an.arco;
        const w = 22, sitio = an.cand.concat([[x + s * 62, y + 13], [x + s * 62, y - 4]]).find(([u, v]) => u - w > 2 && u + w < W - 2 && R.libre(u - w, v - 11, u + w, v + 3));
        if (sitio) { et += S.texto(sitio[0], sitio[1], `${n(t.ang)}°`, 'angt', 'middle'); R.ocupar(sitio[0] - w, sitio[1] - 11, sitio[0] + w, sitio[1] + 3); }
      }
    });
    if (ok && uni && fo.completa) [['izq', p[0], 1], ['der', p[2], -1]].forEach(([id, q, s]) => {
      const t = r.extremos[id === 'izq' ? 0 : 1], x = X(q.x), y = Y(q.f), q2 = L * k * 0.3;
      const fx = (z) => Y(p[1].f + (q.f - p[1].f) * ((z - X(p[1].x)) / (x - X(p[1].x))) ** 2);
      const u0 = x + s * 6, u1 = x + s * q2, [a, b] = s > 0 ? [u0, u1] : [u1, u0];
      const hm = Math.abs(fx((a + b) / 2) - (fx(a) + fx(b)) / 2) * Math.abs(b - a) / Math.hypot(b - a, fx(b) - fx(a));   // lo que la curva se separa de su cuerda
      if (conT(id)) {
        const cx = (a + b) / 2, cy = (fx(a) + fx(b)) / 2, m = (b - a) / 2 * 0.8;
        et += (Math.abs(X(p[1].x) - x) < 150 ? '' : girado(a, fx(a), b, fx(b), `${sub('T', nom[id])} = ${n(t.T)} kN`, 'tval', 1, hm + 8, 13)) || girado(a, fx(a), b, fx(b), n(t.T), 'tval', 1, hm + 8, 13);
        for (let u = -m; u <= m; u += 8) { const v = cy + u * (fx(b) - fx(a)) / (b - a) + hm + 14; R.ocupar(cx + u - 6, v - 8, cx + u + 6, v + 8); }
      }
      if (visible('ang:' + id) && ver.angulos) {
        const an = angulo(x, y, s, -t.V / r.H, 26, 'angarc');
        g += ln(x, y, x + s * 44, y, 'angref') + an.arco;
        et += R.poner([[x + s * 66, y + 14], ...an.cand], `${n(t.ang)}°`, 'angt', 12);
      }
    });

    if (d.tipo === 'pendiente') {
      const i = d.lado === 'izq' ? 0 : en.length - 2, a = en[i], b = en[i + 1], mx = X((a.x + b.x) / 2), my = Y((a.f + b.f) / 2), xe = d.lado === 'izq' ? a : b, ye = d.lado === 'izq' ? b : a;
      g += poli([[X(a.x), Y(a.f)], [X(xe.x), Y(ye.f)], [X(b.x), Y(b.f)]], 'gflecha dato');
      et += editable('dato', R.poner([[mx, Math.max(Y(a.f), Y(b.f)) + 19], [mx, my - 16], [mx, my + 46]], `${_t('tg')} ${sub('α', nom[a.id] + nom[b.id])} = ${S.num(d.valor, 4)}`, 'ctt dt'));
    }

    // cargas
    let fondo = Math.max(...p.map((q) => Y(q.f)), ...en.map((q) => Y(q.f)));
    if (uni) {
      const yb = fondo + 26;
      if (ver.cargas) {
        g += Cr.banda(X(0), X(L), yb, 24);
        et += editable('w', R.poner([[X(L / 2), yb + 40]], `w = ${n(e.carga.w)} kN/m`, 'ldt'));
      }
      fondo = yb + 44;
    } else {
      if (ver.cargas) e.carga.lista.forEach((q) => {
        const z = p.find((a) => a.id === q.id), x = X(z.x), y = Y(z.f), lado = 7 + 3.9 * n(q.P).length + 12;
        g += `<g class="ob-carga${op.sel === q.id ? ' sel' : ''}">${S.flecha(x, y + 8, x, y + 48, 'ld', 12)}</g>`;
        et += editable('P:' + q.id, R.poner(op.fijo ? [[x, y + 63], [x + lado, y + 42], [x - lado, y + 42], ...(e.carga.lista.length > 3 ? [[x, y + 77]] : [])] : [[x + lado, y + 42], [x - lado, y + 42], [x, y + 68], ...(W < 560 ? [[x, y + 84]] : [])], `${n(q.P)} kN`, 'ldt'));
      });
      fondo += op.fijo ? (e.carga.lista.length > 3 ? 82 : 68) : W >= 560 ? 58 : e.carga.lista.length > 3 ? 98 : 72;
    }

    // puntos y letras
    p.forEach((q) => {
      const x = X(q.x), y = Y(q.f);
      const dato = d.tipo === 'flecha' && d.punto === q.id, esc = !q.conocido;
      g += `<g class="ob-nudo${op.sel === q.id ? ' sel' : ''}${esc ? ' esq' : ''}${dato ? ' dato' : ''}"><circle cx="${r2(x)}" cy="${r2(y)}" r="${dato ? 7 : 5.5}" class="art"/></g>`;
      if (!uni && !op.fijo && q.id !== 'izq' && q.id !== 'der') hit += `<rect x="${r2(x - 16)}" y="${r2(y - 16)}" width="32" height="70" class="hit" data-carga="${q.id}"><title>${nom[q.id]}: ${dato ? _t('arrástralo para cambiar su posición y su flecha') : _t('arrástralo en horizontal')}</title></rect>`;
    });
    if (uni && !op.fijo) hit += `<rect x="${r2(X(0))}" y="${r2(Y(d.valor) - 11)}" width="${r2(L * k)}" height="22" class="hit" data-dato="1"><title>${_t('Arrastra en vertical para cambiar la profundidad del punto más bajo')}</title></rect>`;

    // cotas, siempre con dos decimales
    if (ver.cotas) {
      let fin = { arriba: -Infinity, abajo: -Infinity };
      const cota = (xa, xb, y, clave, txt) => {
        // si no cabe sobre su tramo baja a una segunda fila, y varias seguidas se alternan; en último caso, 10,00 pasa a 10
        const m = (X(xa) + X(xb)) / 2, medio = () => txt.length * 3.8, libre = (fin) => m - medio() > fin + 3;
        let cabe = X(xb) - X(xa) >= txt.length * 7.6;
        if (!cabe && !libre(fin.abajo)) {
          if (libre(fin.arriba)) cabe = true;
          else { txt = txt.replace(/[.,]00$/, ''); cabe = X(xb) - X(xa) >= txt.length * 7.2; }
        }
        fin[cabe ? 'arriba' : 'abajo'] = m + medio();
        const an = Math.max(txt.length * 7.6, 30), yt = cabe ? y - 5 : y + 15;
        const q = ln(X(xa), y, X(xb), y, 'ct') + [xa, xb].map((x) => `<circle cx="${r2(X(x))}" cy="${r2(y)}" r="2.4" class="ctp"/>`).join('') +
          (clave && !op.fijo ? `<rect x="${r2(m - an / 2)}" y="${r2(yt - 16)}" width="${r2(an)}" height="24" rx="4" class="cota-hit"/>` : '') + S.texto(m, yt, txt, 'ctt', 'middle');
        return clave ? editable(clave, q) : q;
      };
      const xs = uni ? (fo.completa ? [0, r.xB, L] : [0, L / 2, L]) : M.abscisas(e);
      let y = Math.min(fondo + 32, H - 46);
      for (let i = 1; i < xs.length; i += 1) g += cota(xs[i - 1], xs[i], y, uni ? null : 'd:' + (i - 1), uni && !fo.completa ? (i === 1 ? 'x = ?' : 'L − x') : n(xs[i] - xs[i - 1]));
      y += 34;
      fin = { arriba: -Infinity, abajo: -Infinity };
      g += cota(0, L, y, 'L', n(L));
      // desnivel entre apoyos
      const x = xDes, ya = Y(0), yb = Y(-dy), corto = Math.abs(ya - yb) < 36, ym = corto ? Math.max(ya, yb) + 46 : (ya + yb) / 2;
      if (Math.abs(dy) > 1e-9) g += editable('dy', `${ln(X(L) + 8, ya, x + 5, ya, 'nivel')}${ln(x, ya, x, yb, 'ct')}<circle cx="${r2(x)}" cy="${r2(ya)}" r="2.4" class="ctp"/><circle cx="${r2(x)}" cy="${r2(yb)}" r="2.4" class="ctp"/><rect x="${r2(x - 24)}" y="${r2(ym - 22)}" width="28" height="44" class="cota-hit"/><text x="${r2(x - 6)}" y="${r2(ym)}" class="ctt" text-anchor="middle" transform="rotate(-90 ${r2(x - 6)} ${r2(ym)})">${n(Math.abs(dy))}</text>`);
    }
    return g + hit + et;
  }

  const Cable = { marco, pintar };
  raiz.EC = raiz.EC || {};
  raiz.EC.Cable = Cable;
  if (typeof module !== 'undefined') module.exports = Cable;
})(typeof window !== 'undefined' ? window : globalThis);
