/* =====================================================================
   Estructuras de cables · Método manual con cargas puntuales (sin DOM)
   El recorrido de clase: equilibrio de todo el cable, momentos de una parte
   en el punto de flecha conocida (o la pendiente dada) y, después, punto a
   punto: en cada apoyo o carga se equilibra el nudo y salen el ángulo, la
   tracción y el desnivel del tramo siguiente. Al final, el nudo de cierre y
   una comprobación por momentos en el punto y la parte que se elijan.
   No usa las flechas ni las tracciones del motor: las obtiene por su camino
   y las devuelve en «valores» para contrastarlas.
   opciones: { parte: 'izq' | 'der' | null, comp: { punto, parte } }
   ===================================================================== */
(function (raiz) {
  'use strict';
  const M = (raiz.EC && raiz.EC.Modelo) || require('../modelo.js');
  const W = (raiz.EC && raiz.EC.Escribir) || require('./escribir.js');
  const _t = ((raiz.EC && raiz.EC.Svg) || require('../comun/svg.js')).t;
  const { n, n4, val: conSigno, R, SF, SM, momentos, suma, cociente, linea, sigue, res } = W;

  function pasos(e, op) {
    op = op || {};
    const nom = M.nombres(e), l = e.carga.lista, L = M.luz(e), dy = M.desnivel(e), d = e.dato;
    const A = nom.izq, Z = nom.der, nivel = Math.abs(dy) < 1e-9, ult = l.length + 1;
    const pts = [{ id: 'izq', x: 0 }, ...l, { id: 'der', x: L }], N = (i) => nom[pts[i].id];
    const Ay = R(A, 'y'), Zy = R(Z, 'y'), Ax = R(A, 'x'), Zx = R(Z, 'x');
    const total = l.reduce((s, q) => s + q.P, 0);
    const val = {}, lista = [];
    const cargas = (cs) => cs.map((q) => ({ eje: 'y', sentido: -1, x: q.x, y: 0, valor: q.P }));
    const fA = (uno) => [{ eje: 'y', sentido: 1, x: 0, y: 0, simb: Ay, mag: 'Va', valor: uno || val.Va }, { eje: 'x', sentido: -1, x: 0, y: 0, simb: 'H', mag: 'H', valor: uno || val.H }];
    const fZ = (uno) => [{ eje: 'y', sentido: 1, x: L, y: dy, simb: Zy, mag: 'Vb', valor: uno || val.Vb }, { eje: 'x', sentido: 1, x: L, y: dy, simb: 'H', mag: 'H', valor: uno || val.H }];
    const PA = { x: 0, y: 0 }, PZ = { x: L, y: dy };
    const sumaP = l.map((q) => n(q.P)).join(' − ');

    // parte elegida para la ecuación que falta: por defecto, la de menos cargas
    const iC = d.tipo === 'flecha' ? l.findIndex((q) => q.id === d.punto) : -1;
    const parte = d.tipo === 'pendiente' ? d.lado : (op.parte || (l.length - 1 - iC < iC ? 'der' : 'izq'));
    const Vy = parte === 'izq' ? Ay : Zy, vMag = parte === 'izq' ? 'Va' : 'Vb', oMag = parte === 'izq' ? 'Vb' : 'Va', oy = parte === 'izq' ? Zy : Ay;

    /* ---- 1. aislar ---- */
    lista.push({
      id: 'aislar', titulo: _t`Aislar el cable: ${SF('x')} = 0`,
      texto: _t`Se quitan los apoyos y se ponen sus reacciones, dirigidas hacia fuera del cable, en la dirección del tramo que llega a cada apoyo. Son cuatro incógnitas (${Ax}, ${Ay}, ${Zx}, ${Zy}) y solo se pueden formular tres ecuaciones: se necesita una más.`,
      pista: _t('Todas las cargas son verticales. ¿Qué fuerzas horizontales actúan sobre el cable?'),
      items: [linea('aislar/SFx', `${SF('x')} = 0:`, `−${Ax} + ${Zx} = 0`), sigue('aislar/H', `${SF('x')} = 0:`, `${Ax} = ${Zx} = H`)],
      nota: _t('La componente horizontal H es la misma en los dos apoyos y en todos los tramos, porque ninguna carga la cambia.'),
      figura: { tipo: 'cuerpo', desde: 0, hasta: ult, proyecta: true }
    });

    /* ---- 2. equilibrio global ---- */
    // Con apoyos a igual altura H no genera momento y las verticales salen solas. Con desnivel, se toman
    // momentos en el apoyo contrario a la parte elegida y queda un sistema con las mismas incógnitas.
    let sistemaG = null;
    const verticales = (mag, simb) => ({
      id: 'verticales', titulo: `${SF('y')} = 0`,
      texto: _t('Suma de fuerzas verticales de todo el cable (↑ positivo).'),
      pista: _t('Solo queda una reacción vertical por conocer.'),
      items: [
        linea('verticales/SFy', `${SF('y')} = 0:`, `${Ay} + ${Zy} − ${sumaP} = 0`),
        sigue('verticales/num', `${SF('y')} = 0:`, mag === 'Va' ? `${Ay} + ${conSigno(val.Vb)} − ${sumaP} = 0` : `${conSigno(val.Va)} + ${Zy} − ${sumaP} = 0`, [mag === 'Va' ? 'Vb' : 'Va']),
        res(mag, simb, val[mag], 'kN')
      ],
      nota: nivel ? _t('Con los apoyos a la misma altura, son las reacciones verticales de una viga biapoyada con estas cargas.') : '',
      figura: { tipo: 'cuerpo', desde: 0, hasta: ult }
    });
    if (nivel) {
      val.Vb = l.reduce((s, q) => s + q.P * q.x, 0) / L;
      val.Va = total - val.Vb;
      lista.push({
        id: 'global', titulo: _t`${SM(A)} = 0, todo el cable`,
        texto: _t`En ${A} se cortan ${Ax} y ${Ay}, y la línea de ${Zx} también pasa por ${A} porque los apoyos están a la misma altura. Solo queda ${Zy}. Giro antihorario positivo.`,
        pista: _t('Las distancias son horizontales porque las cargas son verticales.'),
        items: [linea('global/SM', `${SM(A)} = 0:`, `${suma(momentos([...cargas(l), ...fZ()], PA))} = 0`), res('Vb', Zy, val.Vb, 'kN')],
        nota: '', figura: { tipo: 'cuerpo', desde: 0, hasta: ult, O: 0, cotas: true }
      }, verticales('Va', Ay));
    } else {
      const O = parte === 'izq' ? PZ : PA, On = parte === 'izq' ? Z : A;
      sistemaG = momentos(parte === 'izq' ? [...fA(1), ...cargas(l)] : [...cargas(l), ...fZ(1)], O);
      lista.push({
        id: 'global', titulo: _t`${SM(On)} = 0, todo el cable`,
        texto: _t`Los apoyos están a distinta altura, así que H también genera momento. Al tomar momentos en ${On} quedan dos incógnitas: H y ${Vy}.`,
        pista: _t`El brazo de H es el desnivel entre los apoyos, ${n(Math.abs(dy))} m.`,
        items: [linea('global/SM', `${SM(On)} = 0:`, `${suma(sistemaG)} = 0`)],
        nota: _t('Una ecuación con dos incógnitas: se resuelve junto con la del paso siguiente.'),
        figura: { tipo: 'cuerpo', desde: 0, hasta: ult, O: parte === 'izq' ? ult : 0, cotas: true }
      });
    }

    /* ---- 3. la ecuación que falta ---- */
    const coef = (t, mag) => t.filter((q) => q.mag === mag).reduce((s, q) => s + q.signo * q.brazo, 0);
    const indep = (t) => t.filter((q) => !q.mag).reduce((s, q) => s + q.aporta, 0);
    if (d.tipo === 'flecha') {
      const C = l[iC], Cn = nom[C.id], O = { x: C.x, y: -d.valor };
      const cs = parte === 'izq' ? l.slice(0, iC) : l.slice(iC + 1), lhs = `${SM(Cn)} = 0:`;
      const items = [];
      if (nivel) {
        const base = parte === 'izq' ? fA() : fZ();
        base[1].valor = 1;
        const t0 = momentos(parte === 'izq' ? [...base, ...cargas(cs)] : [...cargas(cs), ...base], O);
        val.H = -(indep(t0) + t0.filter((q) => q.mag === vMag).reduce((s, q) => s + q.aporta, 0)) / coef(t0, 'H');
        items.push(linea('falta/SM', lhs, `${suma(t0)} = 0`), sigue('falta/num', lhs, `${suma(t0, (m) => m === vMag)} = 0`, [vMag]), res('H', 'H', val.H, 'kN'));
      } else {
        const t0 = momentos(parte === 'izq' ? [...fA(1), ...cargas(cs)] : [...cargas(cs), ...fZ(1)], O);
        const a = coef(sistemaG, 'H'), b = coef(sistemaG, vMag), k = indep(sistemaG);
        const a2 = coef(t0, 'H'), b2 = coef(t0, vMag), k2 = indep(t0), det = a * b2 - a2 * b;
        val.H = (-k * b2 + k2 * b) / det;
        val[vMag] = (-a * k2 + a2 * k) / det;
        val[oMag] = total - val[vMag];
        items.push(linea('falta/SM', lhs, `${suma(t0)} = 0`), linea('falta/sis', _t('Despejando:'), `${Vy} = ${despeje(b2, a2, k2)}`), linea('falta/sus', _t('Se sustituye en:'), _t('la ecuación de momentos del paso anterior')), res('H', 'H', val.H, 'kN'), res(vMag, Vy, val[vMag], 'kN'));
      }
      lista.push({
        id: 'falta', titulo: _t`${SM(Cn)} = 0, solo un lado del cable`, opcion: 'parte',
        texto: _t`${Cn} es el único punto cuya flecha se conoce. Se corta el cable junto a ${Cn} y se estudia un solo lado. El cable no tiene rigidez a flexión, así que el momento en ${Cn} de las fuerzas de ese lado es nulo, como en la rótula de un pórtico triarticulado.`,
        pista: _t`El brazo de H es la altura entre ${Cn} y el apoyo del lado elegido.`,
        items, nota: _t`La tracción del tramo cortado y la carga de ${Cn} pasan por ${Cn}: ninguna de las dos genera momento.`,
        figura: { tipo: 'cuerpo', desde: parte === 'izq' ? 0 : iC + 1, hasta: parte === 'izq' ? iC + 1 : ult, O: iC + 1, corte: parte === 'izq' ? 'der' : 'izq', cotas: true }
      });
    } else {
      const i = parte === 'izq' ? 0 : l.length, tr = N(i) + N(i + 1), items = [linea('falta/tg', `tg α<sub>${tr}</sub> =`, `${Vy} / H = ${n4(d.valor)}`)];
      if (nivel) {
        val.H = val[vMag] / d.valor;
        items.push(linea('falta/num', _t('Despejando:'), `H = ${n(val[vMag])} / ${n4(d.valor)}`, [vMag]), res('H', 'H', val.H, 'kN'));
      } else {
        val.H = -indep(sistemaG) / (coef(sistemaG, 'H') + coef(sistemaG, vMag) * d.valor);
        val[vMag] = d.valor * val.H;
        val[oMag] = total - val[vMag];
        items.push(linea('falta/sis', _t('Despejando:'), `${Vy} = ${n4(d.valor)}·H`), linea('falta/sus', _t('Se sustituye en:'), _t('la ecuación de momentos del paso anterior')), res('H', 'H', val.H, 'kN'), res(vMag, Vy, val[vMag], 'kN'));
      }
      lista.push({
        id: 'falta', titulo: _t`La pendiente del tramo ${tr}`,
        texto: _t`La reacción tiene la dirección del tramo que llega al apoyo. Se conoce la pendiente de ${tr}, así que se conoce la relación entre las dos componentes de la reacción.`,
        pista: _t('La tangente del ángulo es el cateto opuesto (la vertical) entre el contiguo (H).'),
        items, nota: '', figura: { tipo: 'triangulos', tramo: i, lado: parte, apoyo: true }
      });
    }
    if (!nivel) lista.push(verticales(oMag, oy));

    /* ---- 4. punto a punto ---- */
    // Desde A hacia la derecha hasta el punto conocido y desde el otro apoyo hacia la izquierda.
    // Con la pendiente como dato, desde ese apoyo hasta el contrario.
    const f = { izq: 0, der: -dy }, tramos = [];
    const cierre = d.tipo === 'flecha' ? iC + 1 : (d.lado === 'izq' ? ult : 0);
    const recorrido = [];
    for (let i = 0; i < cierre; i += 1) recorrido.push([i, 'izq']);
    for (let i = ult; i > cierre; i -= 1) recorrido.push([i, 'der']);
    recorrido.forEach(([i, lado]) => {
      // i: punto que se equilibra; k: tramo incógnita; j: el otro extremo; ant: tramo ya resuelto
      const s = lado === 'izq' ? 1 : -1, j = i + s, k = lado === 'izq' ? i : i - 1, ant = i === 0 || i === ult ? null : tramos[k - s];
      const a = pts[Math.min(i, j)], b = pts[Math.max(i, j)], id = a.id + '-' + b.id, tr = nom[a.id] + nom[b.id], P = ant ? pts[i].P : 0;
      // v: vertical del tramo, positiva si el tramo baja al alejarse del apoyo de partida
      const v = ant ? ant.v - P : (lado === 'izq' ? val.Va : val.Vb), dx = b.x - a.x, tg = Math.abs(v) / val.H;
      const cos = 1 / Math.sqrt(1 + tg * tg), sen = tg * cos, T = Math.hypot(val.H, v), ang = Math.atan(tg) * 180 / Math.PI, h = dx * tg, baja = v >= 0;
      const T_ = `T<sub>${tr}</sub>`, al = `α<sub>${tr}</sub>`, q = pts[j], fq = `f<sub>${nom[q.id]}</sub>`, id0 = `tramo${id}`;
      const Pn = nom[pts[i].id], usa = ant ? ['T:' + ant.id, 'ang:' + ant.id] : ['H', lado === 'izq' ? 'Va' : 'Vb'];
      const vert = lado === 'izq' ? Ay : Zy;
      const sg = (x, primero) => (x < 0 ? (primero ? '−' : ' − ') : (primero ? '' : ' + '));
      const items = [
        // horizontales: la fuerza conocida tira hacia atrás y el tramo incógnita, hacia delante
        linea(`${id0}/SFx`, `${SF('x')} = 0:`, `${sg(-s, 1)}${ant ? `${n(ant.T)}·cos ${n(ant.ang)}°` : n(val.H)}${sg(s)}${T_}·cos ${al} = 0`, usa),
        linea(`${id0}/SFy`, `${SF('y')} = 0:`, `${ant ? `${ant.v < 0 ? '−' : ''}${n(ant.T)}·sen ${n(ant.ang)}° − ${n(P)}` : n(v)}${sg(baja ? -1 : 1)}${T_}·sen ${al} = 0`, usa),
        linea(`${id0}/ox`, _t`Operando (${SF('x')}):`, `${T_}·cos ${al} = ${n(val.H)}`, ['H']),
        linea(`${id0}/oy`, _t`Operando (${SF('y')}):`, `${T_}·sen ${al} = ${n(Math.abs(v))}`),
        linea(`${id0}/tg`, _t('Dividiendo:'), `tg ${al} = ${cociente(Math.abs(v), val.H)} = ${n4(tg)}`, ['H']),
        res('ang:' + id, al, ang, '°'),
        linea(`${id0}/sc`, _t('Proyecciones:'), _t`sen ${al} = ${n4(sen)} ; cos ${al} = ${n4(cos)}`, ['ang:' + id]),
        linea(`${id0}/T`, _t('Despejando:'), `${T_} = ${n(val.H)} / ${n4(cos)}`, ['H']),
        res('T:' + id, T_, T, 'kN')
      ];
      // desnivel por semejanza: solo si el otro extremo no es un apoyo
      const f0 = f[pts[i].id], esApoyo = q.id === 'izq' || q.id === 'der';
      if (!esApoyo) {
        f[q.id] = f0 + (baja ? h : -h);
        const directo = Math.abs(f0) < 1e-9 && baja, hs = directo ? fq : 'h', dato = d.tipo === 'flecha' && d.punto === q.id;
        items.push(linea(`${id0}/sem`, _t('Semejanza:'), `${hs} / ${n(dx)} = ${cociente(Math.abs(v), val.H)}`, ['H']));
        if (!directo) items.push(linea(`${id0}/h`, 'h =', `${n(h)} m`));
        const suma0 = directo ? '' : `${ant ? n(f0) : n(-dy).replace('−', '−')}${baja ? ' + ' : ' − '}${n(h)}`;
        const prev = ant && !(d.tipo === 'flecha' && d.punto === pts[i].id) ? ['f:' + pts[i].id] : [];
        if (dato) items.push(linea(`${id0}/dato`, `${fq} =`, _t`${suma0 || n(h)} = ${n(f[q.id])} m, el dato ✓`, prev));
        else {
          if (!directo) items.push(linea(`${id0}/f`, `${fq} =`, suma0, prev));
          items.push(res('f:' + q.id, fq, f[q.id], 'm'));
        }
      }
      tramos[k] = { id, nombre: tr, dx, v, V: baja === (s > 0) || v === 0 ? Math.abs(v) : -Math.abs(v), T, ang, baja };
      lista.push({
        id: id0, titulo: ant ? _t`Tramo ${tr}, en el punto ${Pn}` : _t`Tramo ${tr}, en el apoyo ${Pn}`, tramo: id,
        texto: ant
          ? _t`Se aísla ${Pn} con su carga de ${n(P)} kN. ${ant.nombre} ya está resuelto. Quedan dos incógnitas, ${T_} y ${al}, y hay dos ecuaciones.`
          : _t`Se aísla ${Pn} con sus dos reacciones, H y ${vert}. Quedan dos incógnitas, ${T_} y ${al}, y hay dos ecuaciones.`,
        pista: _t`Proyecta cada tracción: con el coseno en horizontal y con el seno en vertical. Al dividir las dos ecuaciones desaparece ${T_}.`,
        items,
        nota: !esApoyo ? _t`El triángulo de fuerzas y el del tramo tienen el mismo ángulo ${al}: son semejantes, y de esa semejanza se obtiene el desnivel del tramo.` : '',
        figura: { tipo: 'nudo', punto: i, incognita: k, conocido: ant ? k - s : null, lado }
      });
    });
    const V = tramos.map((t) => t.V);

    /* ---- 5. cierre en el nudo al que llegan los dos recorridos ---- */
    if (cierre > 0 && cierre < ult) {
      const i = cierre, p = pts[i], ti = tramos[i - 1], td = tramos[i], usa = ['T:' + ti.id, 'ang:' + ti.id, 'T:' + td.id, 'ang:' + td.id], Pn = nom[p.id];
      const sg = (x, a) => (x < 0 ? (a ? '−' : ' − ') : (a ? '' : ' + '));
      lista.push({
        id: 'cierre', titulo: _t`Punto ${Pn}: comprobación`,
        texto: _t`Los dos recorridos se encuentran en ${Pn}, donde ya se conocen todas las fuerzas. Las dos ecuaciones se tienen que cumplir.`,
        pista: _t('Las dos horizontales valen H. Las dos verticales tienen que equilibrar la carga.'),
        items: [
          linea('cierre/SFx', `${SF('x')} = 0:`, `−${n(ti.T)}·cos ${n(ti.ang)}° + ${n(td.T)}·cos ${n(td.ang)}° = ${n(0)} ✓`, usa),
          linea('cierre/SFy', `${SF('y')} = 0:`, `${sg(ti.V, 1)}${n(ti.T)}·sen ${n(ti.ang)}°${sg(-td.V)}${n(td.T)}·sen ${n(td.ang)}° − ${n(p.P)} = ${n(ti.V - td.V - p.P)} ✓`, usa)
        ], nota: '', figura: { tipo: 'nudo', punto: i, incognita: null, conocido: null, cierre: true }
      });
    }

    /* ---- 6. momentos en un punto cualquiera ---- */
    const usado = d.tipo === 'flecha' ? iC + 1 : -1;
    const comp = resolverComp(op.comp, pts, usado, parte, nivel || parte === 'der' ? ult : 0);
    const k = comp.punto, izq = comp.parte === 'izq', extremo = k === 0 || k === ult, Q = pts[k], Qn = nom[Q.id], OO = { x: Q.x, y: -f[Q.id] };
    const ot = momentos(extremo ? [...fA(), ...cargas(l), ...fZ()] : izq ? [...fA(), ...cargas(l.slice(0, k - 1))] : [...cargas(l.slice(k)), ...fZ()], OO);
    const sumM = ot.reduce((s, t) => s + t.aporta, 0), lhs = `${SM(Qn)} = 0:`;
    const uQ = extremo || (d.tipo === 'flecha' && d.punto === Q.id) ? [] : ['f:' + Q.id];
    lista.push({
      id: 'comprobar', titulo: _t`Comprobación: ${SM(Qn)} = 0`, opcion: 'comp', comp,
      texto: extremo
        ? _t`Se toman momentos en ${Qn} con todo el cable y todas sus reacciones. La suma tiene que ser nula.`
        : _t`Se corta el cable junto a ${Qn} y se estudia el lado ${izq ? _t('izquierdo') : _t('derecho')}. El otro lado, a trazos, se separa. El momento en ${Qn} tiene que ser nulo, porque el cable no tiene rigidez a flexión.`,
      pista: _t('Puedes elegir otro punto u otro lado: en un cable en equilibrio, la suma es nula siempre.'),
      items: [
        linea(`comprobar/${Q.id}/${comp.parte}/SM`, lhs, `${suma(ot)} = 0`, uQ),
        Object.assign(sigue(`comprobar/${Q.id}/${comp.parte}/num`, lhs, `${suma(ot, () => true)} = ${n(sumM)} ✓`, ['H', ...(extremo ? ['Va', 'Vb'].filter((m) => ot.some((t) => t.mag === m)) : [izq ? 'Va' : 'Vb']), ...uQ]))
      ],
      nota: _t('Las sumas se hacen con todos los decimales. Con los valores redondeados puede quedar un resto pequeño.'),
      figura: { tipo: 'cuerpo', desde: extremo || izq ? 0 : k, hasta: extremo || !izq ? ult : k, O: k, corte: extremo ? null : izq ? 'der' : 'izq', cotas: true }
    });

    return { pasos: lista, valores: { H: val.H, Va: val.Va, Vb: val.Vb, f, tramos, restos: [cierre > 0 && cierre < ult ? V[cierre - 1] - V[cierre] - pts[cierre].P : (d.lado === 'izq' ? V[V.length - 1] + val.Vb : V[0] - val.Va), sumM] }, parte };
  }

  // Punto y parte de la comprobación: los elegidos o, por defecto, los que no se han usado antes. Si la
  // única carga está en el punto de flecha conocida, queda «libre»: el apoyo donde no se tomaron momentos.
  function resolverComp(c, pts, usado, parte, libre) {
    const ult = pts.length - 1;
    let punto = c && c.punto !== undefined ? pts.findIndex((p) => p.id === c.punto) : -1;
    if (punto < 0) punto = [...Array(ult - 1)].map((_, i) => i + 1).find((i) => i !== usado) || libre;
    let p = c && c.parte;
    if (!p || (punto === usado && p === parte && !c.punto)) p = punto === usado ? (parte === 'izq' ? 'der' : 'izq') : (punto - 1 <= ult - 1 - punto ? 'izq' : 'der');
    return { punto, parte: p };
  }

  // De b·V + a·H + k = 0, escribe V en función de H.
  function despeje(b, a, k) {
    const m = -a / b, q = -k / b;
    return `${m < 0 ? '−' : ''}${n4(Math.abs(m))}·H${Math.abs(q) < 1e-9 ? '' : (q < 0 ? ' − ' : ' + ') + n4(Math.abs(q))}`;
  }

  raiz.EC = raiz.EC || {};
  raiz.EC.Puntuales = { pasos };
  if (typeof module !== 'undefined') module.exports = { pasos };
})(typeof window !== 'undefined' ? window : globalThis);
