/* Pruebas en un navegador real (Playwright). Uso: node pruebas/navegador.test.js [carpeta de capturas] */
'use strict';
const path = require('path'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch (_) { pw = require('/opt/node22/lib/node_modules/playwright'); }
const url = 'file://' + path.resolve(__dirname, '../index.html'), cap = process.argv[2];

(async () => {
  const b = await pw.chromium.launch(), errores = [];
  const abrir = async (op) => {
    const p = await b.newPage(op);
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errores.push(e.message));
    await p.route(/fonts\./, (r) => r.abort());
    await p.goto(url);
    return p;
  };
  const ids = require('../datos/ejercicios.js').map((q) => q.id);
  const escritorio = { viewport: { width: 1440, height: 1000 } };

  // 1. Oculto: ningún valor de la solución aparece en la página; al resolver, aparecen.
  const ocultos = async (grupo) => {
    const p = await abrir(escritorio), E = (f, a) => p.evaluate(f, a);
    for (const id of grupo) {
    await p.selectOption('#ejemplo', id);
    const fugas = await E(() => {
      const r = EC.app.resultado(), n = EC.Svg.num, e = EC.app.hist.estado;
      const v = [['H', r.H], ['Va', r.Va], ['Vb', r.Vb], ['Tmax', r.Tmax]];
      (r.tramos || r.extremos).forEach((t) => v.push(['T', t.T], ['ang', t.ang]));
      if (r.xB !== undefined) v.push(['xB', r.xB], ['otra', r.otraRaiz]);
      if (r.puntos) r.puntos.forEach((q) => { if (!['izq', 'der', 'bajo', e.dato.punto].includes(q.id)) v.push(['f', q.f]); });
      const html = ['sv', 'resolucion', 'explorar', 'listas', 'rec', 'msgs'].map((q) => document.getElementById(q).outerHTML).join(' ');
      // un resultado que coincide con un dato del enunciado no es una fuga
      const xs = EC.Modelo.abscisas(e), total = e.carga.tipo === 'uniforme' ? e.carga.w * EC.Modelo.luz(e) : e.carga.lista.reduce((a, q) => a + q.P, 0);
      const datos = [total, EC.Modelo.luz(e), EC.Modelo.desnivel(e), e.dato.valor, e.carga.w, ...(e.carga.lista || []).map((q) => q.P), ...xs.flatMap((a) => xs.map((b) => a - b))].filter(Number.isFinite).map((q) => n(Math.abs(q)));
      return v.filter(([, q]) => Number.isFinite(q) && !datos.includes(n(Math.abs(q))) && Math.abs(q) > 1e-6 && new RegExp('(^|[^\\d,])' + n(Math.abs(q)).replace('.', '\\.') + '(?![\\d])').test(html));
    });
    assert.deepStrictEqual(fugas, [], `${id}: valores sin descubrir en la página`);
    const n0 = await p.locator('.tapa').count();
    const dibujo = () => E(() => { const s = document.getElementById('sv'); return [s.querySelector('.enun').getAttribute('d') || s.querySelector('.enun').getAttribute('points'), s.querySelectorAll('.cab').length, document.querySelector('#enun svg').innerHTML]; });
    const antes = await dibujo();
    assert(antes[0] && antes[1] === 0, `${id}: el cable resuelto se adelanta`);
    let k = 0;
    while (await p.locator('.tapa').count()) { await p.locator('.tapa').first().click(); k += 1; assert(k <= n0); }
    assert(await E(() => document.getElementById('sv').innerHTML.includes(EC.Svg.num(EC.app.resultado().H))), id);
    assert(await p.locator('#hr').count(), `${id}: la familia no se abre`);
    const despues = await dibujo();
    assert(despues[1] > 0 && despues[2] === antes[2], `${id}: el enunciado cambia o el cable resuelto no aparece`);
    // la comprobación se puede hacer en cualquier punto y con cualquiera de las dos partes
    for (const q of await p.locator('[data-op=punto]').evaluateAll((l) => l.map((o) => o.dataset.v))) {
      await p.click(`[data-op=punto][data-v="${q}"]`);
      for (const l of ['izq', 'der']) if (await p.locator(`[data-op=lado][data-v=${l}]`).count()) await p.click(`[data-op=lado][data-v=${l}]`);
      assert(await p.locator('#paso-comprobar .mono').count() === 1, `${id}: falta el punto de momentos en ${q}`);
    }
    assert(!(await E(() => /NaN|undefined|Infinity/.test(document.body.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '')))), id);
    }
  };

  const edicion = async () => {
  const p = await abrir(escritorio), E = (f, a) => p.evaluate(f, a);
  // 2. Deshacer recupera la práctica.
  await p.selectOption('#ejemplo', 'p4');
  await p.click('[data-acc=reiniciar]').catch(() => {});
  await p.click('[data-acc=sig]');
  const tap = await p.locator('.tapa').count();
  await p.fill('[data-k="L"]', '30'); await p.press('[data-k="L"]', 'Enter'); await p.waitForTimeout(30);
  assert(await p.locator('.tapa').count() > tap);
  assert(/empieza de nuevo/.test(await p.textContent('#msgs')));
  await p.click('#undo');
  assert.strictEqual(await p.locator('.tapa').count(), tap);

  // 3. Arrastrar equivale a escribir, y es un solo paso de deshacer.
  const est = () => E(() => JSON.stringify(EC.app.hist.estado));
  const antes = await est();
  const lista = await E(() => EC.app.hist.estado.carga.lista.map((q) => q.id));
  const caja = await p.locator(`[data-carga="${lista[0]}"]`).boundingBox(), k = await E(() => EC.app.editor.m.k);
  await p.mouse.move(caja.x + 16, caja.y + 16); await p.mouse.down(); await p.mouse.move(caja.x + 16 + k, caja.y + 20, { steps: 4 }); await p.mouse.move(caja.x + 16 + 2 * k, caja.y + 16, { steps: 4 }); await p.mouse.up();
  const arr = await est();
  await p.click('#undo'); assert.strictEqual(await est(), antes);
  await p.fill(`[data-k="x:${lista[0]}"]`, '7'); await p.press(`[data-k="x:${lista[0]}"]`, 'Tab'); await p.waitForTimeout(30);
  assert.strictEqual(await est(), arr);
  assert.strictEqual(await E(() => document.activeElement.dataset.k), `P:${lista[0]}`);

  // 4. Punto de flecha conocida: se arrastra en las dos direcciones. Apoyo derecho y punto bajo.
  const arrastra = async (sel, dx, dy) => { const c = await p.locator(sel).boundingBox(), q = await E(() => EC.app.editor.m.k), x = c.x + c.width / 2, y = c.y + 12; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx * q, y + dy * q, { steps: 6 }); await p.mouse.up(); };
  await arrastra(`[data-carga="${lista[1]}"]`, 1, 2);
  let s = JSON.parse(await est()); assert.strictEqual(s.dato.valor, 8); assert.strictEqual(s.carga.lista[1].x, 16);
  await arrastra('[data-apoyo]', 1, -2);
  s = JSON.parse(await est()); assert.deepStrictEqual([s.apoyos.der.x, s.apoyos.der.y], [28, 2]);
  await p.selectOption('#ejemplo', 'u4'); await arrastra('[data-dato]', 0, 1);
  assert.strictEqual(JSON.parse(await est()).dato.valor, 11);

  // 5. Cota tecleada en el dibujo, fracciones y errores.
  await p.selectOption('#ejemplo', 'e2');
  await p.locator('[data-cota="dato"] text').click(); await p.fill('.cotain', '3/12'); await p.keyboard.press('Enter');
  assert.strictEqual(JSON.parse(await est()).dato.valor, 0.25);
  await p.locator('[data-cota="d:0"] text').click(); await p.fill('.cotain', '5'); await p.keyboard.press('Enter');
  s = JSON.parse(await est()); assert.deepStrictEqual([s.carga.lista[0].x, s.apoyos.der.x], [5, 23]);
  await p.fill('[data-k="L"]', 'x'); await p.press('[data-k="L"]', 'Enter'); await p.waitForTimeout(30);
  assert(/número/.test(await p.textContent('#msgs')));
  await p.fill('[data-k="dato"]', '-9'); await p.press('[data-k="dato"]', 'Enter'); await p.waitForTimeout(30);
  assert(await E(() => EC.app.resultado().valido), 'dato imposible admitido'); assert(/Posición imposible/.test(await p.textContent('#msgs')));
  // el caso de la captura: con carga uniforme, C por debajo del punto más bajo
  await p.selectOption('#ejemplo', 'u2');
  await p.fill('[data-k="dy"]', '-3'); await p.press('[data-k="dy"]', 'Enter'); await p.waitForTimeout(30);
  s = JSON.parse(await est()); assert(s.dato.valor > 3 && await E(() => EC.app.resultado().valido)); assert(/Posición imposible/.test(await p.textContent('#msgs')));
  await p.click('#undo'); assert.strictEqual(JSON.parse(await est()).dato.valor, 2);
  await arrastra('[data-apoyo]', 0, 6); s = JSON.parse(await est()); assert.strictEqual(s.apoyos.der.y, -4); assert(s.dato.valor > 4 && await E(() => EC.app.resultado().valido));
  await p.click('#undo'); await arrastra('[data-dato]', 0, -3); assert(await E(() => EC.app.resultado().valido));
  await p.selectOption('#ejemplo', 'e2');

  // 6. Cambiar dato y tipo de carga siempre deja un cable con solución; opciones de los pasos.
  await p.selectOption('#ejemplo', 'd2');
  for (const v of await p.locator('[data-k=datoTipo] option').evaluateAll((o) => o.map((q) => q.value))) { await p.selectOption('[data-k=datoTipo]', v); assert(await E(() => EC.app.resultado().valido), v); }
  await p.click('[data-tipo=uniforme]'); assert(await E(() => EC.app.resultado().valido));
  await p.click('[data-tipo=puntuales]'); await p.click('[data-anadir]'); assert.strictEqual(await E(() => EC.app.hist.estado.carga.lista.length), 2);
  await p.keyboard.press('Control+z'); assert.strictEqual(await E(() => EC.app.hist.estado.carga.lista.length), 1);
  await p.selectOption('#ejemplo', 'p4');
  await p.click('[data-op=parte][data-v=der]'); assert.strictEqual(await p.getAttribute('[data-op=parte][data-v=der]', 'aria-pressed'), 'true');
  assert.strictEqual(await p.locator('.ocu').count(), 1); await p.click('#ocultar'); assert.strictEqual(await p.locator('.tapa').count(), 0);
  await p.locator('#hr').fill('100'); assert(/no cambia/.test(await p.textContent('#famt')));

  // «Tracciones» quita los valores y el grosor de los tramos; el cable resuelto sigue
  const anchos = () => p.locator('#sv .cab').evaluateAll((l) => l.map((q) => parseFloat(q.style.strokeWidth) || 0)), Ts = await E(() => EC.app.resultado().tramos.map((t) => t.T));
  const an = await anchos(); an.forEach((w, i) => assert(Math.abs(w / an[0] - (Ts[i] / Ts[0]) ** 2) < 0.02, 'el grosor no sigue la tracción'));
  await p.click('[data-ver=tracciones]'); assert.deepStrictEqual([await p.locator('#sv .tval').count(), (await anchos()).every((w) => w === 0), (await anchos()).length], [0, true, Ts.length]);
  await p.click('[data-ver=tracciones]'); assert.strictEqual(await p.locator('#sv .tval').count(), Ts.length);

  // tema: cambia aunque la página que aloja la aplicación insista en su data-theme
  const fondo = () => E(() => getComputedStyle(document.body).backgroundColor), f0 = await fondo();
  await E(() => { const r = document.documentElement; r.dataset.theme = 'light'; window.__o = new MutationObserver(() => { if (r.dataset.theme !== 'light') r.dataset.theme = 'light'; }); window.__o.observe(r, { attributes: true }); });
  await p.click('#thm'); assert.notStrictEqual(await fondo(), f0); await p.click('#thm'); assert.strictEqual(await fondo(), f0);

  // el deslizador vertical: arrastrar hacia arriba aumenta H
  await E(() => { document.getElementById('h0').click(); document.getElementById('hr').scrollIntoView({ block: 'center', behavior: 'instant' }); }); await p.waitForTimeout(50);
  const dz = await p.locator('#hr').boundingBox(); assert(dz.height > 150 && dz.width < 50, 'deslizador no vertical');
  await p.mouse.move(dz.x + dz.width / 2, dz.y + dz.height / 2); await p.mouse.down(); await p.mouse.move(dz.x + dz.width / 2, dz.y + dz.height / 4, { steps: 5 }); await p.mouse.up();
  const hz = +await p.inputValue('#hr'); assert(hz > 35 && hz < 75, `deslizador: ${hz}`);
  await E(() => document.getElementById('h0').click());

  // Rueda y tecleo en vivo en los recuadros de cota: un solo paso de deshacer; Esc cancela.
  await p.selectOption('#ejemplo', 'p4');
  const v0 = await est(), L = async () => JSON.parse(await est()).apoyos.der.x;
  await p.locator('[data-cota="L"] text').click(); await p.locator('.cotain').hover();
  await p.mouse.wheel(0, -100); await p.mouse.wheel(0, -100); await p.waitForTimeout(30);
  assert.strictEqual(await p.inputValue('.cotain'), '27,10'); assert.strictEqual(await L(), 27.1);
  await p.keyboard.press('Enter'); await p.waitForTimeout(30); assert.strictEqual(await L(), 27.1);
  await p.click('#undo'); assert.strictEqual(await est(), v0);
  await p.locator('[data-cota="L"] text').click(); await p.fill('.cotain', '30'); assert.strictEqual(await L(), 30);
  await p.keyboard.press('Escape'); assert.strictEqual(await est(), v0);
  // la misma rueda en la columna, con el campo activo
  await p.click('[data-k="L"]'); await p.mouse.wheel(0, 100); await p.waitForTimeout(700); assert.strictEqual(await L(), 26.95);
  await p.click('#undo'); assert.strictEqual(await est(), v0);
  await p.click('[data-k="L"]'); await p.mouse.wheel(0, -100); await p.waitForTimeout(30); await p.click('#undo'); await p.waitForTimeout(30); assert.strictEqual(await est(), v0);
  // una pulsación lenta sobre un botón no se pierde porque la página se recoloque al cerrar la edición
  await p.click('[data-k="L"]'); await p.mouse.wheel(0, -100); await p.waitForTimeout(30);
  await E(() => document.getElementById('undo').scrollIntoView({ block: 'center', behavior: 'instant' })); const bu = await p.locator('#undo').boundingBox();
  await p.mouse.move(bu.x + 6, bu.y + 6); await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(30); assert.strictEqual(await est(), v0);
  // teclear y volver al valor de partida no deja la edición a medias (el navegador no avisa del cambio)
  await p.click('[data-k="L"]'); await p.keyboard.press('End'); await p.keyboard.press('1'); await p.keyboard.press('Backspace'); await p.click('[data-k="dy"]'); await p.waitForTimeout(30);
  assert.strictEqual(await E(() => EC.app.editor.sesion), null); assert.strictEqual(await est(), v0);
  // rueda en el dibujo: acercar; doble clic en el fondo: encuadrar
  await E(() => document.getElementById('sv').scrollIntoView({ block: 'center', behavior: 'instant' }));
  const k0 = await E(() => EC.app.editor.m.k), sv = await p.locator('#sv').boundingBox();
  await p.mouse.move(sv.x + 40, sv.y + sv.height / 2); await p.mouse.wheel(0, -200); await p.waitForTimeout(100); assert(await E(() => EC.app.editor.m.k) > k0);
  await p.mouse.dblclick(sv.x + 40, sv.y + sv.height / 2); await p.waitForTimeout(50); assert.strictEqual(await E(() => EC.app.editor.m.k), k0);
  // «Añadir carga» se puede arrastrar hasta el dibujo
  const bo = await p.locator('[data-anadir]').boundingBox(), ox = await E(() => EC.app.editor.m.ox);
  await p.mouse.move(bo.x + 20, bo.y + 20); await p.mouse.down(); await p.mouse.move(sv.x + ox + 10 * k0, sv.y + 200, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(30);
  assert.deepStrictEqual(JSON.parse(await est()).carga.lista.map((q) => q.x), [5, 10, 15, 25]);
  await p.click('#undo'); assert.strictEqual(await est(), v0);
  // en el dibujo principal, las flechas se rotulan a un lado de su vertical, sin pisarla
  const cruces = await E(() => { const t = [...document.querySelectorAll('#sv text.incog, #sv text.dt')].map((q) => q.getBoundingClientRect()), l = [...document.querySelectorAll('#sv .gfp')].map((q) => q.getBoundingClientRect()).map((q) => q.x + q.width / 2); return t.filter((q) => l.some((x) => x > q.left && x < q.right)).length; });
  assert.strictEqual(cruces, 0);
  };

  // 7. Anchos: sin desplazamiento horizontal.
  const ancho = async (w) => {
    const m = await abrir({ viewport: { width: w, height: 800 }, hasTouch: w < 800 });
    for (const id of ['p4', 'u1']) { await m.selectOption('#ejemplo', id); await m.click('#ocultar'); assert(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `ancho ${w}`); if (cap && w === 390) await m.screenshot({ path: `${cap}/movil-${id}.png`, fullPage: true }); await m.click('#ocultar'); }
    await m.close();
  };
  // 8. Con el dedo, a tamaño de iPad: el punto dato se arrastra en vertical sin desplazar la página, y una cota se abre al tocarla.
  const dedo = async () => {
    if (!pw.chromium || process.env.NAV) return;
    const p = await abrir({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }), c = await p.context().newCDPSession(p);
    const toque = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    await p.selectOption('#ejemplo', 'p4');
    const q = await p.evaluate(() => { document.getElementById('sv').scrollIntoView({ block: 'center', behavior: 'instant' }); const r = document.querySelector(`[data-carga="${EC.app.hist.estado.dato.punto}"]`).getBoundingClientRect(); return { x: r.x + 16, y: r.y + 14, k: EC.app.editor.m.k, s: scrollY }; });
    await p.waitForTimeout(150);
    await toque('touchStart', q.x, q.y); for (let i = 1; i <= 8; i += 1) { await toque('touchMove', q.x, q.y + 2 * q.k * i / 8); await p.waitForTimeout(12); } await toque('touchEnd');
    assert.deepStrictEqual(await p.evaluate(() => [EC.app.hist.estado.dato.valor, scrollY]), [8, q.s]);
    await p.waitForTimeout(400);
    const t = await p.locator('[data-cota="L"] text').boundingBox();
    await toque('touchStart', t.x + t.width / 2, t.y + t.height / 2); await toque('touchEnd'); await p.waitForTimeout(200);
    assert.strictEqual(await p.locator('.cotain').count(), 1);
  };
  await Promise.all([ocultos(ids.slice(0, 7)), ocultos(ids.slice(7)), edicion(), dedo(), ...[360, 390, 768, 1024, 1440].map(ancho)]);
  if (cap) {
    const q = await abrir({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' });
    await q.selectOption('#ejemplo', 'p4'); await q.click('#ocultar'); await q.addStyleTag({ content: '.gie{position:static!important}' });
    await q.screenshot({ path: `${cap}/oscuro.png`, fullPage: true });
  }
  assert.deepStrictEqual(errores, []);
  await b.close();
  console.log(`correcto: ${ids.length} ejercicios sin fugas, edición, deshacer, anchos`);
})().catch((e) => { console.error(e); process.exit(1); });
