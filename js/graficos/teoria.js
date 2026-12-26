/* =====================================================================
   Estructuras de cables · La teoría en una página
   Ocho bloques de consulta con croquis fijos: no leen el ejercicio activo
   ni muestran sus resultados. Las curvas y los triángulos se dibujan con
   sus ecuaciones; DATOS se exporta para comprobarlos en las pruebas.
   ===================================================================== */
(function (raiz) {
  'use strict';
  const EC = raiz.EC || {};
  const S = EC.Svg || require('../comun/svg.js');
  const C = EC.Croquis || require('./croquis.js');
  const { ln, poli, sub, banda } = C, r2 = S.r2, _t = S.t, tx = S.texto;
  const nd = (x, y, r) => `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r || 4}" class="tn"/>`;
  const svg = (w, h, aria, g, cls) => `<svg class="croquis th-fig${cls ? ' ' + cls : ''}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${S.esc(aria)}">${g}</svg>`;
  const fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
  const fig = (s, pie) => `<figure class="thf">${s}<figcaption>${pie}</figcaption></figure>`;
  const fl = (a, b, c, d, k) => S.flecha(a, b, c, d, k, 9);

  /* ---------- datos comprobables ---------- */
  // Cable de los bloques 2 y 3: L = 12, 6 kN a 4 m y 3 kN a 8 m, H = 5.
  const EJ = (() => {
    const H = 5, P = [[4, 6], [8, 3]], L = 12, Vb = P.reduce((s, q) => s + q[0] * q[1], 0) / L, Va = 9 - Vb, V = [Va, Va - 6, Va - 9];
    const f = [0]; V.forEach((v) => f.push(f[f.length - 1] + v * 4 / H));
    return { H, P, L, V, f };
  })();
  // Catenaria y = a·(cosh(x/a) − 1) y parábola con la misma luz (1) y la misma flecha.
  function comparar(rel) {
    let lo = 0.05, hi = 1000;
    for (let i = 0; i < 200; i += 1) { const m = (lo + hi) / 2; if (m * (Math.cosh(0.5 / m) - 1) > rel) lo = m; else hi = m; }
    const a = (lo + hi) / 2, cat = (x) => a * (Math.cosh(x / a) - 1), par = (x) => 4 * rel * x * x;
    let d = 0;
    for (let i = 0; i <= 500; i += 1) d = Math.max(d, Math.abs(cat(i / 1000) - par(i / 1000)));
    const s = 2 * a * Math.sinh(0.5 / a);
    return { a, cat, par, dif: d / rel, difH: s / (8 * rel) / a - 1 };
  }
  const DATOS = { EJ, comparar };

  /* ---------- croquis ---------- */
  function fig1() {
    let g = S.apoyoFijo(40, 50, 270, 0.9) + S.apoyoFijo(210, 50, 270, 0.9) + poli([[40, 50], [100, 116], [160, 100], [210, 50]], 'cab') + nd(40, 50) + nd(210, 50) + nd(100, 116) + nd(160, 100);
    g += fl(100, 122, 100, 156, 'cr-l') + fl(160, 106, 160, 140, 'cr-l');
    const ux = 0.673, uy = 0.74, x = 340, y = 92;
    g += ln(x - 32 * ux, y - 32 * uy, x + 32 * ux, y + 32 * uy, 'cab') + fl(x - 36 * ux, y - 36 * uy, x - 72 * ux, y - 72 * uy, 'sc-tra') + fl(x + 36 * ux, y + 36 * uy, x + 72 * ux, y + 72 * uy, 'sc-tra');
    g += tx(x - 72 * ux + 12, y - 72 * uy + 4, 'T', 'sc-trat') + tx(x + 72 * ux + 8, y + 72 * uy, 'T', 'sc-trat') + tx(125, 180, _t('cable con dos cargas'), 'tm', 'middle') + tx(x, 180, _t('un tramo aislado'), 'tm', 'middle');
    return svg(440, 190, _t('Cable con dos cargas y un tramo aislado con dos tracciones T iguales y opuestas en su dirección'), g);
  }

  function fig2() {
    const { H, V, f } = EJ, k = 15, x0 = 30, y0 = 40, p = f.map((q, i) => [x0 + i * 4 * k, y0 + q * k]);
    let g = S.apoyoFijo(p[0][0], p[0][1], 270, 0.8) + S.apoyoFijo(p[3][0], p[3][1], 270, 0.8) + poli(p, 'cab') + p.map((q) => nd(q[0], q[1])).join('');
    [1, 2].forEach((i) => { g += fl(p[i][0], p[i][1] + 6, p[i][0], p[i][1] + 38, 'cr-l') + tx(p[i][0] + 8, p[i][1] + 34, sub('P', i), 'cr-lt'); });
    [['1', 0, -14, 10], ['2', 1, 0, -8], ['3', 2, 16, 12]].forEach(([t, i, dx, dy]) => { g += tx((p[i][0] + p[i + 1][0]) / 2 + dx, (p[i][1] + p[i + 1][1]) / 2 + dy, t, 'sc-trat', 'middle'); });
    const q = 17, ox = 290, oy = 34 + V[0] * q, X = ox + H * q;
    g += ln(ox, oy, X, oy, 'cr-k') + tx(ox + H * q * 0.45, oy - 6, 'H', 'cr-kt', 'middle');
    V.forEach((v, i) => { g += ln(ox, oy, X, oy - v * q, 'sc-tra') + tx(ox + H * q * 0.72 - (i === 0 ? 12 : 0), oy - v * q * 0.72 + (i === 0 ? -6 : 16), sub('T', i + 1), 'sc-trat', 'middle'); });
    let y = oy - V[0] * q;
    [6, 3].forEach((P, i) => { g += fl(X, y, X, y + P * q, 'cr-l') + tx(X + 9, y + P * q / 2 + 4, sub('P', i + 1), 'cr-lt'); y += P * q; });
    return svg(440, 200, _t('Cable de tres tramos y su polígono de fuerzas: los tres triángulos comparten el cateto H'), g);
  }

  function fig3() {
    // el mismo ángulo en el tramo (a, h) y en las fuerzas (H, V)
    const a = 150, h = 96, q = 0.72, x = 40, y = 34, X = 270, Yb = 34;
    let g = `<path d="M${x} ${y}h${a}v${h}z" class="tri-g"/>` + ln(x, y, x + a, y + h, 'cab') + nd(x, y) + nd(x + a, y + h) + S.arco(x, y, 30, 0, -Math.atan2(h, a) * 180 / Math.PI, 'nd-arc') + tx(x + 38, y + 17, 'α', 'cr-ctt') + tx(x + a / 2, y - 9, 'a', 'cr-ctt', 'middle') + tx(x + a + 9, y + h / 2 + 5, 'h', 'cr-ctt') + tx(x + a / 2, 164, _t('el tramo'), 'tm', 'middle');
    g += `<path d="M${X} ${Yb}h${a * q}v${h * q}z" class="tri-f"/>` + fl(X, Yb, X + a * q, Yb, 'cr-k') + fl(X + a * q, Yb, X + a * q, Yb + h * q, 'cr-k') + ln(X, Yb, X + a * q, Yb + h * q, 'sc-tra') + S.arco(X, Yb, 26, 0, -Math.atan2(h, a) * 180 / Math.PI, 'nd-arc') + tx(X + 33, Yb + 16, 'α', 'cr-ctt') + tx(X + a * q / 2, Yb - 9, 'H', 'cr-kt', 'middle') + tx(X + a * q + 9, Yb + h * q / 2 + 5, 'V', 'cr-kt') + tx(X + a * q / 2 - 16, Yb + h * q / 2 + 20, 'T', 'sc-trat', 'middle') + tx(X + a * q / 2, 164, _t('sus fuerzas'), 'tm', 'middle');
    return svg(440, 174, _t('Triángulo geométrico de un tramo y triángulo de sus fuerzas, con el mismo ángulo'), g);
  }

  function fig6() {
    const uno = (x0, f, H, tf, tH) => {
      const p = [], W = 104, y0 = 56;
      for (let i = 0; i <= 20; i += 1) { const t = i / 10 - 1; p.push([x0 + W * (t + 1) / 2, y0 + f * (1 - t * t)]); }
      return S.apoyoFijo(x0, y0, 270, 0.7) + S.apoyoFijo(x0 + W, y0, 270, 0.7) + ln(x0, y0, x0 + W, y0, 'cr-bd') + poli(p, 'cab') + nd(x0, y0) + nd(x0 + W, y0) + ln(x0 + W / 2, y0, x0 + W / 2, y0 + f, 'gflecha dato') + tx(x0 + W / 2 + 7, y0 + f / 2 + 5, tf, 'cr-kt') + fl(x0 - 5, y0, x0 - 5 - H, y0, 'cr-k') + fl(x0 + W + 5, y0, x0 + W + 5 + H, y0, 'cr-k') + tx(x0 - 5 - H / 2, y0 + 19, tH, 'cr-kt', 'middle') + tx(x0 + W + 5 + H / 2, y0 + 19, tH, 'cr-kt', 'middle');
    };
    return svg(440, 146, _t('Con la misma carga, un cable con flecha f y tracción horizontal H, y otro con la mitad de flecha y el doble de tracción horizontal'), uno(42, 70, 26, 'f', 'H') + uno(270, 35, 52, 'f/2', '2·H'));
  }

  function fig4() {
    let g = S.apoyoFijo(56, 44, 270, 0.8) + S.apoyoFijo(230, 44, 270, 0.8);
    [40, 70, 105].forEach((f, i) => { g += poli([[56, 44], [126, 44 + f], [184, 44 + f * 0.75], [230, 44]], i === 1 ? 'cab' : 'cab esq') + nd(126, 44 + f, i === 1 ? 5 : 3); });
    g += nd(56, 44) + nd(230, 44) + ln(126, 44, 126, 109, 'gflecha dato') + tx(132, 72, 'f', 'cr-kt') + tx(143, 184, _t('tres cables con las mismas cargas'), 'tm', 'middle');
    const A = [300, 60], Q = [386, 142];
    g += poli([A, [340, 112], Q], 'cab') + nd(...A) + nd(340, 112) + nd(...Q, 5) + fl(A[0], A[1] - 6, A[0], A[1] - 34, 'cr-k') + fl(A[0] - 6, A[1], A[0] - 36, A[1], 'cr-r') + tx(A[0] - 26, A[1] + 17, 'H', 'cr-rt', 'middle') + tx(A[0] + 8, A[1] - 26, 'V', 'cr-kt') + fl(340, 118, 340, 148, 'cr-l') + fl(Q[0] + 7, Q[1] + 3, Q[0] + 40, Q[1] + 16, 'nd-u') + ln(424, 60, 424, 142, 'cr-ct') + ln(420, 60, 428, 60, 'cr-ct') + ln(420, 142, 428, 142, 'cr-ct') + tx(418, 105, 'f', 'cr-ctt', 'end') + tx(Q[0] - 4, Q[1] - 12, 'C', 'mptt', 'middle');
    return svg(440, 194, _t('Tres cables en equilibrio con las mismas cargas y distinta flecha; junto a ellos, el lado izquierdo aislado con momentos en el punto C de flecha conocida'), g);
  }

  function fig5() {
    const x = 170, xa = 40, xc = 400, yb = 140, k = 95 / 230 ** 2, y = (q) => yb - k * (q - x) ** 2, p = [];
    for (let i = 0; i <= 50; i += 1) { const q = xa + (xc - xa) * i / 50; p.push([q, y(q)]); }
    let g = S.apoyoFijo(xa, y(xa), 270, 0.7) + S.apoyoFijo(xc, y(xc), 270, 0.7) + ln(xa - 10, yb, xc + 20, yb, 'cr-bd') + poli(p, 'cab') + nd(xa, y(xa)) + nd(xc, y(xc)) + nd(x, yb) + banda(xa, xc, 152, 20) + tx(xc + 6, 168, 'w', 'cr-lt');
    g += ln(xa, y(xa) + 6, xa, yb, 'cr-ct') + tx(xa - 6, (y(xa) + yb) / 2 + 6, sub('y', 'A'), 'cr-ctt', 'end') + ln(xc, y(xc) + 6, xc, yb, 'cr-ct') + tx(xc + 6, (y(xc) + yb) / 2 + 4, sub('y', 'C'), 'cr-ctt');
    g += ln(xa, 188, xc, 188, 'cr-ct') + [xa, x, xc].map((q) => `<circle cx="${q}" cy="188" r="2.4" class="cr-ctp"/>`).join('') + tx((xa + x) / 2, 204, 'x', 'cr-ctt', 'middle') + tx((x + xc) / 2, 204, 'L − x', 'cr-ctt', 'middle') + tx(x, yb - 10, 'B', 'cr-nt', 'middle') + tx(xa + 12, y(xa) - 6, 'A', 'cr-nt') + tx(xc - 12, y(xc) - 6, 'C', 'cr-nt', 'end');
    return svg(440, 212, _t('Cable parabólico con apoyos a distinta altura y origen en el punto más bajo B'), g);
  }

  function fig7() {
    const rel = 1 / 3, q = comparar(rel), W = 330, x0 = 220, yb = 160, a = [], b = [], c = [];
    for (let i = -30; i <= 30; i += 1) { const x = i / 60; a.push([x0 + x * W, yb - q.cat(x) * W]); b.push([x0 + x * W, yb - q.par(x) * W]); }
    let g = poli(b, 'cab esq') + poli(a, 'cab') + nd(x0 - W / 2, yb - rel * W) + nd(x0 + W / 2, yb - rel * W);
    g += tx(x0, yb + 20, _t('línea continua: catenaria · a trazos: parábola'), 'tm', 'middle');
    return svg(440, 190, _t('Catenaria y parábola con la misma luz y la misma flecha, un tercio de la luz: casi coinciden'), g + c.join(''));
  }

  function fig7b() {
    const q = comparar(1 / 3), W = 150, p = (s, x0, y0) => { const r = []; for (let i = -20; i <= 20; i += 1) { const x = i / 40; r.push([x0 + x * W, y0 - s * q.cat(x) * W]); } return r; };
    let g = poli(p(1, 110, 100), 'cab') + poli(p(-1, 330, 50), 'tarco');
    g += nd(35, 50) + nd(185, 50) + nd(255, 100) + nd(405, 100) + fl(31, 45, 14, 20, 'sc-tra') + fl(189, 45, 206, 20, 'sc-tra') + fl(239, 126, 253, 104, 'sc-com') + fl(421, 126, 407, 104, 'sc-com');
    g += tx(110, 142, _t('cable: tracción'), 'sc-trat', 'middle') + tx(330, 142, _t('arco: compresión'), 'sc-comt', 'middle');
    return svg(440, 152, _t('Catenaria a tracción y la misma curva invertida, un arco en compresión'), g);
  }

  function fig8() {
    const caso = (x, dx1, dy1, dx2, dy2) => ln(x, 70, x + dx1, 70 + dy1, 'cab') + ln(x, 70, x + dx2, 70 + dy2, 'cab') + fl(x, 76, x, 114, 'cr-l') + tx(x + 8, 110, 'P', 'cr-lt') + nd(x, 70, 5);
    const g = caso(110, -70, -44, 70, -30) + caso(330, -70, -50, 70, 26) + tx(110, 140, 'V₁ + V₂ = P', 'tt', 'middle') + tx(330, 140, 'V₁ − V₂ = P', 'tt', 'middle') + tx(110, 160, _t('los dos tramos suben desde el nudo'), 'tm', 'middle') + tx(330, 160, _t('el cable sigue bajando'), 'tm', 'middle');
    return svg(440, 170, _t('Dos nudos cargados: en el primero los dos tramos suben desde el nudo; en el segundo el cable sigue bajando'), g);
  }

  function bloques() {
    return [
      `<h3>${_t('1. Qué es un cable.')}</h3>
<p>${_t('Un cable es un elemento que no tiene rigidez a flexión, a cortante ni a compresión. Solo trabaja a esfuerzos de <b>tracción</b>, y la tracción tiene siempre la dirección del propio cable.')}</p>
<p>${_t('Como no tiene rigidez a flexión, adopta la forma en la que las cargas solo le producen tracción. En las demás estructuras del curso la geometría es un dato. Aquí <b>la forma es parte de la solución</b>.')}</p>
<p>${_t('Las hipótesis que se manejan en la materia son:')}</p>
<ul><li>${_t('El peso propio se desprecia frente a las cargas.')}</li><li>${_t('El cable es inextensible.')}</li><li>${_t('Todas las cargas aplicadas son verticales.')}</li></ul>
${fig(fig1(), _t('Al aislar un tramo, las dos tracciones se dirigen hacia fuera, en la dirección del cable.'))}`,
      `<h3>${_t('2. La componente horizontal es constante.')}</h3>
<p>${_t('Si todas las cargas son verticales, se cumple ΣF<sub>x</sub> = 0 en cualquier punto del trazado del cable. Esto obliga a que la componente horizontal de la tracción sea la misma en todos sus puntos. La denominamos <b>H</b>.')}</p>
<p>${_t('En cada tramo, H y la componente vertical V son los catetos de un triángulo cuya hipotenusa es la tracción:')}</p>
<div class="f">${_t('T = √(H² + V²) &nbsp;·&nbsp;')} ${_t('tg')} α = ${fr('V', 'H')}</div>
${fig(fig2(), _t('Todos los triángulos comparten el cateto H. Al pasar por una carga, V cambia exactamente en el valor de esa carga.'))}`,
      `<h3>${_t('3. Cargas puntuales: tramos rectos.')}</h3>
<p>${_t('Entre dos cargas no actúa ninguna fuerza, así que cada tramo es recto. El cable es una poligonal que cambia de dirección en cada carga.')}</p>
<p>${_t('El triángulo de fuerzas y el triángulo geométrico del tramo son semejantes. Con H y V conocidas, se obtiene el desnivel h de un tramo de longitud horizontal a:')}</p>
<div class="f">${fr('h', 'a')} = ${fr('V', 'H')}</div>
<p>${_t('Con los dos apoyos a la misma altura, las reacciones verticales son las de una viga biapoyada con las mismas cargas. Con apoyos a distinta altura no lo son, porque H también genera momento.')}</p>
${fig(fig3(), _t('Los dos triángulos tienen el mismo ángulo α: son semejantes.'))}`,
      `<h3>${_t('4. El dato adicional.')}</h3>
<p>${_t('Las dos reacciones tienen cuatro componentes y el equilibrio de todo el cable permite formular tres ecuaciones. Por eso, con los mismos apoyos y las mismas cargas hay <b>infinitos cables</b> en equilibrio, con formas más o menos descolgadas desde los apoyos.')}</p>
<p>${_t('Para saber de cuál se trata, el enunciado aporta <b>un dato adicional sobre su forma</b>: la flecha de un punto o la pendiente de un tramo. Con ese dato adicional se plantea la cuarta ecuación.')}</p>
<p>${_t('Si se conoce la flecha de C, esa ecuación es ΣM<sub>C</sub> = 0 <b>de un solo lado</b> del cable. Es la misma idea que la rótula de un pórtico triarticulado, con una diferencia: en un cable el momento es nulo en todos los puntos.')}</p>
${fig(fig4(), _t('Se elige C porque es el punto donde se conoce el brazo de H. La tracción del tramo cortado pasa por C y no genera momento.'))}`,
      `<h3>${_t('5. Carga uniforme: una parábola.')}</h3>
<p>${_t('Con una carga w constante por metro de <b>proyección horizontal</b>, como la de un tablero colgado, y con el origen en el punto más bajo B:')}</p>
<div class="f">y = ${fr('w·x²', '2·H')}</div>
<p>${_t('Al aplicarla en los dos apoyos y dividir, desaparecen w y H y se obtiene la posición de B. Si los apoyos están a distinta altura se obtienen dos resultados, porque la ecuación es cuadrática. El válido es el que sitúa B entre los dos apoyos, dentro de la luz.')}</p>
<p>${_t('Con los apoyos a la misma altura, B está en el centro y, con flecha f:')}</p>
<div class="f">H = ${fr('w·L²', '8·f')}</div>
${fig(fig5(), _t('En B la tangente es horizontal: la tracción vale H y no hay componente vertical.'))}`,
      `<h3>${_t('6. Dónde está la tracción máxima.')}</h3>
<p>${_t('Como H no cambia, la tracción es mayor donde el cable está más inclinado:')}</p>
<ul><li>${_t('La <b>máxima</b> está junto a uno de los apoyos. Con carga uniforme, en el más alto.')}</li><li>${_t('La <b>mínima</b>, con carga uniforme, está en el punto más bajo y vale H.')}</li></ul>
<p>${_t('Para unas cargas y una luz dadas, el producto H·f es constante. Con la mitad de flecha, H es el doble. Un cable con poca flecha ocupa menos altura, pero necesita más sección y anclajes capaces de resistir esa tracción horizontal.')}</p>
<p class="th-ojo">${_t('<b>Un cable cargado no puede quedar recto: con f = 0, H sería infinita.</b>')}</p>
${fig(fig6(), _t('Misma luz y mismas cargas: con la mitad de flecha, la tracción horizontal es el doble.'))}`,
      `<h3>${_t('7. La catenaria.')}</h3>
<p>${_t('Un cable que solo soporta su propio peso no forma una parábola. Su peso es constante por metro de <b>cable</b>, no por metro horizontal, y los tramos inclinados pesan más por metro de luz. La curva se denomina <b>catenaria</b>, y la ley que define su forma es:')}</p>
<div class="f">y = ${fr('H', 'p')}·(cosh ${fr('p·x', 'H')} − 1)</div>
<p>${_t('Aquí p es el peso por metro de cable. En este curso solo se enuncian las propiedades de la catenaria: no se calcula.')}</p>
${fig(fig7(), _t('Misma luz y misma flecha, un tercio de la luz.'))}
<p>${_t('Al invertir un cable cargado se obtiene un arco que, con esas mismas cargas, trabaja solo a compresión. Es el principio básico de los modelos a escala diseñados por Gaudí.')}</p>
${fig(fig7b(), _t('La misma curva: como cable, a tracción; invertida, como arco, a compresión.'))}`,
      `<h3>${_t('8. Notación y signos.')}</h3>
<table class="tht"><thead><tr><th>${_t('Aquí y en clase')}</th><th>${_t('Formulario')}</th><th>${_t('Significado')}</th></tr></thead><tbody><tr><td>H</td><td>N<sub>0</sub></td><td>${_t('Componente horizontal de la tracción')}</td></tr><tr><td>w</td><td>q</td><td>${_t('Carga uniforme por metro horizontal')}</td></tr><tr><td>T</td><td>N</td><td>${_t('Tracción en un punto del cable')}</td></tr></tbody></table>
<p>${_t('El formulario define el equilibrio vertical de un nudo cargado con esta ecuación:')}</p>
<div class="f">N<sub>i</sub>·${_t('sen')} α<sub>i</sub> + N<sub>i+1</sub>·${_t('sen')} α<sub>i+1</sub> = P</div>
<p class="th-ojo">${_t('<b>Esa ecuación es válida cuando los dos tramos suben desde el nudo.</b> Si el cable sigue bajando al otro lado, el segundo término cambia de signo.')}</p>
${fig(fig8(), _t('Dibuja el nudo aislado antes de escribir la ecuación: el signo se ve en el dibujo.'))}`
    ];
  }

  function html() {
    const b = bloques().map((t, i) => `<article class="thb" id="th${i + 1}">${t}</article>`);
    return b.join('');   // dos columnas que se leen por filas: 1-2, 3-4, 5-6, 7-8
  }

  const Teoria = { html, DATOS };
  raiz.EC = raiz.EC || {};
  raiz.EC.Teoria = Teoria;
  if (typeof module !== 'undefined') module.exports = Teoria;
})(typeof window !== 'undefined' ? window : globalThis);
