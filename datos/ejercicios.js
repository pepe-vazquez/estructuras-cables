/* Estructuras de cables · Biblioteca de ejercicios (solo datos).
   cargas: [x, P]; flecha: [índice de la carga, profundidad bajo A]; pendiente: [lado, tangente];
   bajo: profundidad del punto más bajo respecto a A; desnivel: altura del apoyo derecho sobre A. */
(function (raiz) {
  'use strict';
  const P = 'Calcula las reacciones, la posición de todos los puntos del cable y la tracción y el ángulo de cada tramo.';
  const U = 'Calcula la posición del punto más bajo, las reacciones y la tracción máxima y mínima del cable.';
  const EX = 'Del examen se toma solo la parte del cable. ';
  const Ejercicios = [
    { id: 'p1', grupo: 'Cargas puntuales', nombre: 'Una carga de 4 kN', texto: 'La carga cuelga 4 m por debajo de los apoyos. ' + P, datos: { L: 5, cargas: [[2, 4]], flecha: [0, 4] } },
    { id: 'p2', grupo: 'Cargas puntuales', nombre: 'Dos cargas de 3 y 2 kN', texto: 'Se conoce la flecha de B, 4 m. ' + P, datos: { L: 6, cargas: [[2, 3], [5, 2]], flecha: [0, 4] } },
    { id: 'p3', grupo: 'Cargas puntuales', nombre: 'Dos cargas de 10 y 15 kN', texto: 'Se conoce la flecha de B, 6 m. ' + P, datos: { L: 12, cargas: [[3, 10], [7, 15]], flecha: [0, 6] } },
    { id: 'p4', grupo: 'Cargas puntuales', nombre: 'Tres cargas de 3, 4 y 4 kN', texto: 'Se conoce la flecha de C, 6 m. ' + P, datos: { L: 27, cargas: [[5, 3], [15, 4], [25, 4]], flecha: [1, 6] } },
    { id: 'd1', grupo: 'Cargas puntuales con apoyos a distinta altura', nombre: 'Cargas de 3 y 10 kN', texto: 'El apoyo D está 4 m por encima de A. Se conoce la flecha de C, 5 m bajo A. ' + P, datos: { L: 15, desnivel: 4, cargas: [[3, 3], [8, 10]], flecha: [1, 5] } },
    { id: 'd2', grupo: 'Cargas puntuales con apoyos a distinta altura', nombre: 'Cargas de 4, 2 y 7 kN', texto: 'El apoyo E está 4 m por encima de A. Se conoce la flecha de C, 10 m bajo A. ' + P, datos: { L: 11, desnivel: 4, cargas: [[2, 4], [6, 2], [9, 7]], flecha: [1, 10] } },
    { id: 'u1', grupo: 'Carga uniforme', nombre: '40 m con 5 kN/m', texto: 'El punto más bajo está 3 m por debajo de A y 9 m por debajo de C. ' + U, datos: { L: 40, desnivel: 6, w: 5, bajo: 3 } },
    { id: 'u2', grupo: 'Carga uniforme', nombre: '6 m con 20 kN/m', texto: 'El punto más bajo está 2 m por debajo de A y 4 m por debajo de C. ' + U, datos: { L: 6, desnivel: 2, w: 20, bajo: 2 } },
    { id: 'u3', grupo: 'Carga uniforme', nombre: '9 m con 5 kN/m', texto: 'El punto más bajo está 11 m por debajo de A y 7 m por debajo de C. ' + U, datos: { L: 9, desnivel: -4, w: 5, bajo: 11 } },
    { id: 'u4', grupo: 'Carga uniforme', nombre: '20 m con 5 kN/m', texto: 'El punto más bajo está 10 m por debajo de A y 7 m por debajo de C. ' + U, datos: { L: 20, desnivel: -3, w: 5, bajo: 10 } },
    { id: 'e1', grupo: 'Exámenes', nombre: '2005/06 · Dos cargas de 11 kN', texto: EX + 'Los puntos B y C están 1 m por debajo de los apoyos. ' + P, datos: { L: 9, cargas: [[3, 11], [6, 11]], flecha: [0, 1] } },
    { id: 'e2', grupo: 'Exámenes', nombre: '2016/17 · Cargas de 10 y 3 kN', texto: EX + 'El apoyo D está 4 m por debajo de A, y el tramo CD sube 2,5 m en 12 m. ' + P, datos: { L: 22, desnivel: -4, cargas: [[4, 10], [10, 3]], pendiente: ['der', 2.5 / 12] } },
    { id: 'e3', grupo: 'Exámenes', nombre: '2016/17 · Cuatro cargas de 20 kN', texto: EX + 'La tangente del ángulo de los tramos extremos con la horizontal vale 1/2. ' + P, datos: { L: 50, cargas: [[10, 20], [20, 20], [30, 20], [40, 20]], pendiente: ['izq', 0.5] } },
    { id: 'e4', grupo: 'Exámenes', nombre: 'Cable parabólico de 35 m', texto: EX + 'Los apoyos están a la misma altura y la flecha es de 2,50 m. ' + U, datos: { L: 35, w: 2.5, bajo: 2.5 } }
  ];
  raiz.EC = raiz.EC || {};
  raiz.EC.Ejercicios = Ejercicios;
  if (typeof module !== 'undefined') module.exports = Ejercicios;
})(typeof window !== 'undefined' ? window : globalThis);
