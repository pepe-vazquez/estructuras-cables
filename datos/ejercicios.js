/* Estructuras de cables · Biblioteca de ejercicios (solo datos).
   Pocos y distintos: cada uno enseña algo que los demás no enseñan, y «objetivo» lo dice.
   cargas: [x, P]; flecha: [índice de la carga, profundidad bajo A]; pendiente: [lado, tangente];
   bajo: profundidad del punto más bajo respecto a A; desnivel: altura del apoyo derecho sobre A.
   texto: frases del enunciado; se traducen al mostrarlas. */
(function (raiz) {
  'use strict';
  const P = 'Calcula las reacciones, la posición de todos los puntos del cable y la tracción y el ángulo de cada tramo.';
  const U = 'Calcula la posición del punto más bajo, las reacciones y la tracción máxima y mínima del cable.';
  const EX = 'Del examen se toma solo la parte del cable.';
  const G1 = 'Cargas puntuales', G2 = 'Cargas puntuales con apoyos a distinta altura', G3 = 'Carga uniforme', G4 = 'Exámenes';
  const Ejercicios = [
    { id: 'p1', grupo: G1, nombre: 'Una carga de 4 kN', texto: ['La carga está 4,00 m por debajo de los apoyos.', P], objetivo: 'El caso más sencillo: un solo punto cargado y dos tramos.', datos: { L: 5, cargas: [[2, 4]], flecha: [0, 4] } },
    { id: 'p3', grupo: G1, nombre: 'Dos cargas de 10 y 15 kN', texto: ['Se conoce la flecha de B, 6,00 m.', P], objetivo: 'Ver cómo cambia la componente vertical de la tracción al pasar por cada carga, mientras H no cambia.', datos: { L: 12, cargas: [[3, 10], [7, 15]], flecha: [0, 6] } },
    { id: 'p4', grupo: G1, nombre: 'Tres cargas de 3, 4 y 4 kN', texto: ['Se conoce la flecha de C, 6,00 m.', P], objetivo: 'Recorrer el cable desde los dos apoyos y comparar la inclinación de los tramos con su tracción.', datos: { L: 27, cargas: [[5, 3], [15, 4], [25, 4]], flecha: [1, 6] } },
    { id: 'd1', grupo: G2, nombre: 'Cargas de 3 y 10 kN', texto: ['El apoyo D está 4,00 m por encima de A. Se conoce la flecha de C, 5,00 m bajo A.', P], objetivo: 'Con apoyos a distinta altura, H también genera momento: hay que resolver dos ecuaciones a la vez.', datos: { L: 15, desnivel: 4, cargas: [[3, 3], [8, 10]], flecha: [1, 5] } },
    { id: 'd3', grupo: G2, nombre: 'Dos cargas de 6 kN en un cable muy inclinado', texto: ['El apoyo D está 6,00 m por debajo de A. Se conoce la flecha de B, 3,50 m bajo A.', P], objetivo: 'Todos los tramos bajan hacia D: fíjate en el signo de las tracciones y en el sentido de la reacción vertical de D.', datos: { L: 12, desnivel: -6, cargas: [[4, 6], [8, 6]], flecha: [0, 3.5] } },
    { id: 'u0', grupo: G3, nombre: '20,00 m con 4 kN/m', texto: ['Los apoyos están a la misma altura y el punto más bajo está 2,00 m por debajo de ellos.', U], objetivo: 'El caso simétrico, que permite comprobar la fórmula H = w·L² / (8·f).', datos: { L: 20, w: 4, bajo: 2 } },
    { id: 'u2', grupo: G3, nombre: '6,00 m con 20 kN/m', texto: ['El punto más bajo está 2,00 m por debajo de A y 4,00 m por debajo de C.', U], objetivo: 'Con el apoyo derecho más alto, la posición del punto más bajo se obtiene con una ecuación cuadrática.', datos: { L: 6, desnivel: 2, w: 20, bajo: 2 } },
    { id: 'u4', grupo: G3, nombre: '20,00 m con 5 kN/m', texto: ['El punto más bajo está 10,00 m por debajo de A y 7,00 m por debajo de C.', U], objetivo: 'Con el apoyo derecho más bajo: decide antes de calcular hacia qué lado se desplaza el punto más bajo.', datos: { L: 20, desnivel: -3, w: 5, bajo: 10 } },
    { id: 'e1', grupo: G4, nombre: '2005/06 · Dos cargas de 11 kN', texto: [EX, 'Los puntos B y C están 1,00 m por debajo de los apoyos.', P], objetivo: 'Cable simétrico con un tramo horizontal: ¿cuánto vale la tracción en ese tramo?', datos: { L: 9, cargas: [[3, 11], [6, 11]], flecha: [0, 1] } },
    { id: 'e2', grupo: G4, nombre: '2016/17 · Cargas de 10, 3 y 6 kN', texto: [EX, 'El apoyo E está 4,00 m por debajo de A, y el punto C está 2,50 m por debajo de E.', P], objetivo: 'Tres cargas y apoyos a distinta altura: ¿es C, el punto de flecha conocida, el más bajo del cable?', datos: { L: 22, desnivel: -4, cargas: [[4, 10], [10, 3], [16, 6]], flecha: [1, 6.5] } },
    { id: 'e3', grupo: G4, nombre: '2016/17 · Cuatro cargas de 20 kN', texto: [EX, 'La tangente del ángulo de los tramos extremos con la horizontal vale 1/2.', P], objetivo: 'Cargas iguales a la misma distancia: el cable se aproxima a una parábola.', datos: { L: 50, cargas: [[10, 20], [20, 20], [30, 20], [40, 20]], pendiente: ['izq', 0.5] } },
    { id: 'e4', grupo: G4, nombre: 'Cable parabólico de 35,00 m', texto: [EX, 'Los apoyos están a la misma altura y la flecha es de 2,50 m.', U], objetivo: 'Flecha pequeña respecto a la luz: compara el valor de H con la carga total.', datos: { L: 35, w: 2.5, bajo: 2.5 } }
  ];
  raiz.EC = raiz.EC || {};
  raiz.EC.Ejercicios = Ejercicios;
  if (typeof module !== 'undefined') module.exports = Ejercicios;
})(typeof window !== 'undefined' ? window : globalThis);
