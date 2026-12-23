/* Exactitud: el motor frente a dos cálculos independientes, que no comparten código con él.
   A. Método de rigidez: se resuelve la posición de los puntos con un sistema lineal para un H
      supuesto, y H se busca por bisección hasta cumplir el dato. La carga uniforme se reparte
      en 400 cargas puntuales.
   B. Solo con las coordenadas y las tracciones del resultado, se comprueba el equilibrio de
      cada punto y de todo el cable.
   También mide el error de resolver a mano arrastrando valores redondeados a dos decimales. */
'use strict';
const assert = require('assert');
const M = require('../js/modelo.js'), Motor = require('../js/motor.js'), Ej = require('../datos/ejercicios.js');

// alturas (hacia arriba) de los puntos interiores para un H: tridiagonal, equilibrio vertical en cada uno
function formas(xs, P, yB, H) {
  const n = P.length, a = xs.slice(1).map((x, i) => H / (x - xs[i])), d = [], c = [], b = [];
  for (let i = 0; i < n; i += 1) { d[i] = a[i] + a[i + 1]; c[i] = -a[i + 1]; b[i] = -P[i] + (i === n - 1 ? a[n] * yB : 0); }
  for (let i = 1; i < n; i += 1) { const m = -a[i] / d[i - 1]; d[i] -= m * c[i - 1]; b[i] -= m * b[i - 1]; }
  const y = [];
  for (let i = n - 1; i >= 0; i -= 1) y[i] = (b[i] - (i < n - 1 ? c[i] * y[i + 1] : 0)) / d[i];
  return [0, ...y, yB];
}
function independiente(q) {
  const yB = q.desnivel || 0, N = 400, uni = !!q.w, dx = q.L / N;
  const xs = uni ? [...Array(N + 1)].map((_, i) => i * dx) : [0, ...q.cargas.map((c) => c[0]), q.L];
  const P = uni ? Array(N - 1).fill(q.w * dx) : q.cargas.map((c) => c[1]), extremo = uni ? q.w * dx / 2 : 0;
  const medida = (y) => {
    if (q.flecha) return -y[q.flecha[0] + 1] - q.flecha[1];
    if (q.pendiente) return (q.pendiente[0] === 'izq' ? -(y[1] - y[0]) / (xs[1] - xs[0]) : (yB - y[y.length - 2]) / (q.L - xs[xs.length - 2])) - q.pendiente[1];
    let i = 1; for (let k = 1; k < y.length - 1; k += 1) if (y[k] < y[i]) i = k;            // vértice de la parábola por los tres puntos más bajos
    const A = (y[i + 1] - 2 * y[i] + y[i - 1]) / 2, B = (y[i + 1] - y[i - 1]) / 2;
    if (Math.abs(B) > 2.001 * A) return -1;                      // vértice fuera de la luz: H es demasiado grande
    return -(y[i] - B * B / (4 * A)) - q.bajo;
  };
  let lo = 1e-6, hi = 1e9;                                    // más H, menos profundidad
  for (let k = 0; k < 200; k += 1) { const H = Math.sqrt(lo * hi); if (medida(formas(xs, P, yB, H)) > 0) lo = H; else hi = H; }
  const H = Math.sqrt(lo * hi), y = formas(xs, P, yB, H), n = xs.length - 1;
  const Va = -H * (y[1] - y[0]) / (xs[1] - xs[0]) + extremo, Vb = -H * (y[n - 1] - y[n]) / (xs[n] - xs[n - 1]) + extremo;
  const T = xs.slice(1).map((x, i) => H * Math.hypot(x - xs[i], y[i + 1] - y[i]) / (x - xs[i]));
  return { H, Va, Vb, Tmax: uni ? Math.max(Math.hypot(H, Va), Math.hypot(H, Vb)) : Math.max(...T), T, y };
}
const pc = (a, b, esc) => 100 * Math.abs(a - b) / esc;
function comparar(q) {
  const r = Motor.resolver(M.crear(q), 1);
  if (!r.valido) return null;
  const z = independiente(q), esc = r.Tmax, e = [pc(r.H, z.H, r.H), pc(r.Va, z.Va, esc), pc(r.Vb, z.Vb, esc), pc(r.Tmax, z.Tmax, esc)];
  if (!q.w) {
    r.tramos.forEach((t, i) => e.push(pc(t.T, z.T[i], t.T)));
    const alto = Math.max(...r.puntos.map((p) => Math.abs(p.f)));
    r.puntos.forEach((p, i) => e.push(pc(-p.f, z.y[i], alto)));
    // B. equilibrio de cada punto con sus coordenadas
    const u = r.puntos.map((p) => [p.x, -p.f]), F = u.map(() => [0, 0]);
    r.tramos.forEach((t, i) => { const [a, b] = [u[i], u[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = [(b[0] - a[0]) / l * t.T, (b[1] - a[1]) / l * t.T]; F[i][0] += c[0]; F[i][1] += c[1]; F[i + 1][0] -= c[0]; F[i + 1][1] -= c[1]; });
    F[0][0] -= r.H; F[0][1] += r.Va; F[F.length - 1][0] += r.H; F[F.length - 1][1] += r.Vb;
    q.cargas.forEach((c, i) => { F[i + 1][1] -= c[1]; });
    F.forEach((f) => { e.push(100 * Math.hypot(...f) / esc); });
  }
  const total = q.w ? q.w * q.L : q.cargas.reduce((a, c) => a + c[1], 0);
  e.push(pc(r.Va + r.Vb, total, total));
  return Math.max(...e);
}

// a mano: cada valor se redondea a dos decimales antes de usarlo (coseno y seno, a cuatro)
function aMano(q) {
  const r = Motor.resolver(M.crear(q), 1), d2 = (v) => Math.round(v * 100) / 100, d4 = (v) => Math.round(v * 1e4) / 1e4, e = [];
  if (q.w) {
    const x = d2(r.xB), H = d2(q.w * x * x / (2 * q.bajo)), Va = d2(q.w * x), Vb = d2(q.w * (q.L - x));
    e.push(pc(H, r.H, r.H), pc(Va, r.Va, r.Tmax), pc(Vb, r.Vb, r.Tmax));
    [[Va, r.extremos[0]], [Vb, r.extremos[1]]].forEach(([V, t]) => e.push(pc(d2(H / d4(Math.cos(d2(Math.atan(V / H) * 180 / Math.PI) * Math.PI / 180))), t.T, t.T)));
  } else {
    const H = d2(r.H); let V = d2(r.Va), f = 0;
    e.push(pc(H, r.H, r.H));
    r.tramos.forEach((t, i) => {
      const al = d2(Math.atan(V / H) * 180 / Math.PI), a = r.puntos[i + 1].x - r.puntos[i].x;
      e.push(pc(d2(H / d4(Math.cos(al * Math.PI / 180))), t.T, t.T));
      f = d2(f + d2(a * V / H)); if (i < r.tramos.length - 1) { e.push(pc(f, r.puntos[i + 1].f, Math.max(...r.puntos.map((p) => Math.abs(p.f))))); V = d2(V - q.cargas[i][1]); }
    });
  }
  return Math.max(...e);
}

console.log('Ejemplo   motor frente a cálculo independiente (%)   a mano, con dos decimales (%)');
let peorEj = 0, peorMano = 0;
Ej.forEach((x) => { const a = comparar(x.datos), b = aMano(x.datos); peorEj = Math.max(peorEj, a); peorMano = Math.max(peorMano, b); console.log(`  ${x.id}      ${a.toExponential(1).padEnd(43)} ${b.toFixed(3)}`); });

let s = 11, n = 0, peor = 0;
const az = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
for (let i = 0; i < 4000; i += 1) {
  const L = az(4, 80), desnivel = i % 3 ? az(-12, 12) : 0;
  let q;
  if (i % 4 === 1) q = { L, desnivel, w: az(1, 40), bajo: az(0.5, 20) };
  else { const k = 1 + Math.floor(az(0, 7.99)), cargas = [...Array(k)].map((_, j) => [L * (j + az(0.6, 1.2)) / (k + 0.7), az(0.5, 40)]); q = i % 4 ? { L, desnivel, cargas, flecha: [Math.floor(az(0, k - 0.01)), az(0.5, 20)] } : { L, desnivel, cargas, pendiente: [i % 8 ? 'izq' : 'der', az(0.1, 3)] }; }
  const e = comparar(q);
  if (e !== null) { n += 1; if (e > peor) peor = e; assert(e < 1e-4, `error del ${e} % en ${JSON.stringify(q)}`); }
}
assert(n > 2500 && peorEj < 1e-6 && peorMano < 1);
console.log(`exactitud.test.js: correcto (${n} cables al azar; error máximo ${peor.toExponential(1)} %; ejemplos ${peorEj.toExponential(1)} %; a mano ${peorMano.toFixed(2)} %)`);
