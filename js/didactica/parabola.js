/* =====================================================================
   Estructuras de cables · Método manual con carga uniforme (sin DOM)
   Origen en el punto más bajo B, y = w·x²/(2H) en los dos apoyos, división
   para eliminar H, elección de la raíz, corte por B, equilibrio de cada
   parte y tracción en cada apoyo por separado.
   opciones: { comp: { punto, parte } }
   ===================================================================== */
(function (raiz) {
  'use strict';
  const M = (raiz.EC && raiz.EC.Modelo) || require('../modelo.js');
  const W = (raiz.EC && raiz.EC.Escribir) || require('./escribir.js');
  const { n, n4, cociente, R, SF, SM, momentos, suma, linea, sigue, res } = W;

  function pasos(e, op) {
    op = op || {};
    const w = e.carga.w, L = M.luz(e), dy = M.desnivel(e), ya = e.dato.valor, yc = ya + dy;
    const sim = Math.abs(dy) < 1e-9, lista = [];
    // (yc/ya)·x² = (L − x)²  →  (k − 1)·x² + 2L·x − L² = 0
    const k = yc / ya;
    const raices = sim ? [L / 2] : (() => { const D = Math.sqrt(4 * L * L + 4 * (k - 1) * L * L); return [(-2 * L + D) / (2 * (k - 1)), (-2 * L - D) / (2 * (k - 1))]; })();
    const x = raices.find((q) => q > 0 && q < L), otra = raices.find((q) => !(q > 0 && q < L));
    const H = w * x * x / (2 * ya), Va = w * x, Vb = w * (L - x);
    const Ax = R('A', 'x'), Cx = R('C', 'x'), Ay = R('A', 'y'), Cy = R('C', 'y'), g = 180 / Math.PI;

    lista.push({
      id: 'aislar', titulo: `Aislar el cable: ${SF('x')} = 0`,
      texto: `Se quitan los apoyos y se ponen sus reacciones, que tiran del cable hacia fuera y son tangentes a él. Son cuatro incógnitas (${Ax}, ${Ay}, ${Cx}, ${Cy}) y solo hay tres ecuaciones. Tampoco se sabe dónde está B, el punto más bajo.`,
      pista: 'Toda la carga es vertical. ¿Qué fuerzas horizontales actúan sobre el cable?',
      items: [linea('aislar/SFx', `${SF('x')} = 0:`, `−${Ax} + ${Cx} = 0`), sigue('aislar/H', `${SF('x')} = 0:`, `${Ax} = ${Cx} = H`)],
      nota: '', figura: { tipo: 'cuerpo', desde: 0, hasta: 2, proyecta: true }
    });
    lista.push({
      id: 'origen', titulo: 'Ecuación del cable: momentos en un trozo',
      texto: 'En B el cable es horizontal, así que allí la tracción solo tiene componente horizontal, H. Se aísla un trozo desde B, de longitud horizontal x y altura y, y se toman momentos en su extremo P.',
      pista: 'La resultante de la carga de ese trozo es w·x y está en el centro, a x/2 de cada extremo.',
      items: [linea('origen/SM', `${SM('P')} = 0:`, '−H·y + w·x·(x / 2) = 0'), linea('origen/y', 'Despejando:', 'y = w·x² / (2·H)')],
      nota: 'Es una parábola. La ecuación vale para los dos lados de B, midiendo x siempre desde B.',
      figura: { tipo: 'trozo' }
    });
    lista.push({
      id: 'apoyos', titulo: 'La ecuación en los dos apoyos',
      texto: `Se llama x a la distancia horizontal de A a B. La de B a C es ${n(L)} − x. Las alturas se miden desde B.`,
      pista: 'Salen dos ecuaciones con dos incógnitas, x y H.',
      items: [linea('apoyos/A', 'En A:', `${n(ya)} = ${n(w)}·x² / (2·H)`), linea('apoyos/C', 'En C:', `${n(yc)} = ${n(w)}·(${n(L)} − x)² / (2·H)`)],
      nota: '', figura: { tipo: 'cuerpo', desde: 0, hasta: 2, cotas: true, cotaX: true }
    });
    lista.push({
      id: 'raiz', titulo: 'Posición del punto más bajo',
      texto: sim ? 'Las dos alturas son iguales. Al dividir una ecuación entre la otra desaparecen w y H, y B queda en el centro.' : 'Al dividir una ecuación entre la otra desaparecen w y H, y queda una ecuación de segundo grado en x.',
      pista: sim ? 'Si dos cuadrados son iguales y las dos distancias son positivas, las distancias son iguales.' : 'También puedes hacer la raíz cuadrada de los dos lados antes de despejar.',
      items: [
        linea('raiz/div', 'Dividiendo:', `${n(yc)} / ${n(ya)} = (${n(L)} − x)² / x²`),
        ...(sim ? [] : [
          linea('raiz/eq', 'Operando:', `${n(yc)}·x² = ${n(ya)}·(${n(L)} − x)²`),
          sigue('raiz/seg', 'Operando:', `${yc < ya ? '−' : ''}${n(Math.abs(yc - ya))}·x² + ${n(2 * ya * L)}·x − ${n(ya * L * L)} = 0`),
          linea('raiz/sol', 'Dos raíces:', `x = ${n(x)} m   y   x = ${n(otra)} m`, ['xB'])]),
        res('xB', 'x', x, 'm')
      ],
      nota: sim ? '' : { id: 'raiz/sol', html: `La raíz ${n(otra)} m se descarta: es de otra parábola que también pasa por A y por C, pero con el vértice fuera de la luz, a la ${otra < 0 ? 'izquierda de A' : 'derecha de C'}.` },
      figura: sim ? { tipo: 'cuerpo', desde: 0, hasta: 2, cotas: true, cotaX: true } : { tipo: 'raices', x, otra, ya, yc, L }
    });
    lista.push({
      id: 'H', titulo: 'Tracción horizontal H',
      texto: 'Con x conocida, cualquiera de las dos ecuaciones da H.',
      pista: 'Despeja H en la ecuación de A y compruébala en la de C.',
      items: [linea('H/eq', 'Despejando:', 'H = w·x² / (2·y)'), sigue('H/num', 'Despejando:', `H = ${n(w)}·${n(x)}² / (2·${n(ya)})`, ['xB']), res('H', 'H', H, 'kN')],
      nota: 'H es la tracción en el punto más bajo y la componente horizontal en todo el cable.',
      figura: { tipo: 'cuerpo', desde: 0, hasta: 1, corte: 'der', cotas: true, cotaX: true }
    });
    [['izq', 'A', Ay, 'Va', Va, x, 0, 1, 'izquierda'], ['der', 'C', Cy, 'Vb', Vb, L - x, 1, 2, 'derecha']].forEach(([id, N, Vy, mag, V, a, i, j, lado]) => lista.push({
      id: 'parte-' + id, titulo: `${SF('y')} = 0, parte ${lado}`,
      texto: `Se corta por B y se estudia la parte ${lado}. En B no hay componente vertical, así que ${N} recoge toda la carga que hay entre ${N} y B.`,
      pista: 'La resultante de la carga es w por la longitud horizontal de esa parte.',
      items: [linea(`parte-${id}/SFy`, `${SF('y')} = 0:`, `${Vy} − ${n(w)}·${n(a)} = 0`, ['xB']), res(mag, Vy, V, 'kN')],
      nota: '', figura: { tipo: 'cuerpo', desde: i, hasta: j, corte: id === 'izq' ? 'der' : 'izq', cotas: true, cotaX: true }
    }));
    const T = {};
    [['izq', 'A', Ay, 'Va', Va, 1], ['der', 'C', Cy, 'Vb', Vb, -1]].forEach(([id, N, Vy, mag, V, s], i) => {
      const t = T[id] = Math.hypot(H, V), ang = Math.atan(V / H) * g, T_ = `T<sub>${N}</sub>`, al = `α<sub>${N}</sub>`, cos = H / t, sen = V / t;
      lista.push({
        id: 'traccion-' + id, titulo: `Tracción en ${N}`,
        texto: `Se aísla ${N} con sus dos reacciones. La tracción del cable tiene la dirección de la tangente, con un ángulo ${al}.`,
        pista: 'Proyecta la tracción: con el coseno en horizontal y con el seno en vertical.',
        items: [
          linea(`traccion-${id}/SFx`, `${SF('x')} = 0:`, s > 0 ? `−${n(H)} + ${T_}·cos ${al} = 0` : `${n(H)} − ${T_}·cos ${al} = 0`, ['H']),
          linea(`traccion-${id}/SFy`, `${SF('y')} = 0:`, `${n(V)} − ${T_}·sen ${al} = 0`, [mag]),
          linea(`traccion-${id}/tg`, 'Dividiendo:', `tg ${al} = ${cociente(V, H)} = ${n4(V / H)}`, ['H', mag]),
          res('ang:' + id, al, ang, '°'),
          linea(`traccion-${id}/sc`, 'Proyecciones:', `sen ${al} = ${n4(sen)} ; cos ${al} = ${n4(cos)}`, ['ang:' + id]),
          linea(`traccion-${id}/T`, 'Despejando:', `${T_} = ${n(H)} / ${n4(cos)}`, ['H']),
          res('T:' + id, T_, t, 'kN')
        ],
        nota: i ? `La tracción máxima está siempre ${sim ? 'en los apoyos' : 'en el apoyo más alto'}. La mínima está en B, donde el cable es horizontal, y vale H.` : '',
        figura: { tipo: 'nudo', punto: i ? 2 : 0, incognita: 'uni', conocido: null, lado: id }
      });
    });
    // momentos en A, B o C
    const c = op.comp || {}, punto = ['izq', 'bajo', 'der'].includes(c.punto) ? c.punto : 'bajo', izq = c.parte !== 'der', N = { izq: 'A', bajo: 'B', der: 'C' }[punto], O = { izq: { x: 0, y: 0 }, bajo: { x, y: -ya }, der: { x: L, y: dy } }[punto];
    const fA = [{ eje: 'y', sentido: 1, x: 0, y: 0, simb: Ay, mag: 'Va', valor: Va }, { eje: 'x', sentido: -1, x: 0, y: 0, simb: 'H', mag: 'H', valor: H }];
    const fC = [{ eje: 'y', sentido: 1, x: L, y: dy, simb: Cy, mag: 'Vb', valor: Vb }, { eje: 'x', sentido: 1, x: L, y: dy, simb: 'H', mag: 'H', valor: H }];
    const q = (a, b) => ({ eje: 'y', sentido: -1, x: (a + b) / 2, y: 0, valor: w * (b - a) }), todo = punto !== 'bajo';
    const t = momentos(todo ? [...fA, q(0, L), ...fC] : izq ? [...fA, q(0, x)] : [q(x, L), ...fC], O), resto = t.reduce((s, z) => s + z.aporta, 0), lhs = `${SM(N)} = 0:`, id0 = `comprobar/${punto}/${todo ? 'todo' : izq ? 'izq' : 'der'}`;
    const mags = [...new Set(t.map((z) => z.mag).filter(Boolean))];
    lista.push({
      id: 'comprobar', titulo: `Comprobación: ${SM(N)} = 0`, opcion: 'comp', comp: { punto: ['izq', 'bajo', 'der'].indexOf(punto), parte: izq ? 'izq' : 'der' },
      texto: todo ? `Se toman momentos en ${N} con todo el cable. La carga se sustituye por su resultante, en el centro de la luz.` : `Se corta por B y se estudia la parte ${izq ? 'izquierda' : 'derecha'}. La otra, a trazos, se separa. La carga se sustituye por su resultante, en el centro de la parte elegida.`,
      pista: 'La tracción en B es horizontal y pasa por B: no da momento.',
      items: [linea(id0 + '/SM', lhs, `${suma(t)} = 0`, ['xB']), sigue(id0 + '/num', lhs, `${suma(t, () => true)} = ${n(resto)} ✓`, ['xB', ...mags])],
      nota: 'Las sumas se hacen con todos los decimales. Con los valores redondeados puede quedar un resto pequeño.',
      figura: { tipo: 'cuerpo', desde: todo || izq ? 0 : 1, hasta: todo || !izq ? 2 : 1, O: ['izq', 'bajo', 'der'].indexOf(punto), corte: todo ? null : izq ? 'der' : 'izq', cotas: true, resultante: true, cotaX: !todo }
    });
    return { pasos: lista, valores: { H, Va, Vb, x, otra, TA: T.izq, TC: T.der, restos: [resto, Va / H - 2 * ya / x] } };
  }

  raiz.EC = raiz.EC || {};
  raiz.EC.Parabola = { pasos };
  if (typeof module !== 'undefined') module.exports = { pasos };
})(typeof window !== 'undefined' ? window : globalThis);
