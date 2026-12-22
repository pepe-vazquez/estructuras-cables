# Estructuras de cables · v0.7.2

Aplicación docente para la materia Fundamentos Físicos para la Arquitectura 1 (ETSAC, Universidade da Coruña). Misma familia que Estructuras articuladas, Diagramas e Inercias. Se abre con doble clic en `index.html`: no necesita servidor ni instalación.

## Alcance

- Un cable entre dos apoyos fijos, a igual o distinta altura. Cargas verticales: puntuales (hasta 8) o uniforme por metro de proyección horizontal en toda la luz. No se mezclan.
- Dato que determina el cable: flecha de un punto, pendiente de un tramo extremo o profundidad del punto más bajo.
- La catenaria solo se explica; no se calcula. El cable no se conecta con otras estructuras.
- 14 ejercicios de clase y de examen (de los exámenes, solo la parte del cable).

## Dibujo principal

El enunciado (cable por determinar en rojo, con forma orientativa) no se mueve ni depende de la solución. El cable resuelto se superpone en azul oscuro, tramo a tramo, cuando se descubren sus flechas y su ángulo.

## Archivos

| Ruta | Contenido |
|---|---|
| `js/modelo.js` | Enunciado y operaciones de edición |
| `js/motor.js` | Solución de referencia |
| `js/didactica/` | Método manual paso a paso y estado de la práctica |
| `js/graficos/` | Dibujo principal, croquis y teoría |
| `js/editor.js`, `js/app.js` | Edición con ratón y teclado; unión de todo |
| `datos/ejercicios.js` | Biblioteca de ejercicios |
| `pruebas/` | Pruebas |

El método manual no usa las flechas ni las tracciones del motor: las obtiene por su camino y las pruebas comparan los dos.

## Qué viene de Articuladas v1.1

Cabecera, pie, colores, tipografía, estilos del editor, listas, pasos y teoría; los iconos de apoyo y flecha, el colocador de rótulos (`js/comun/svg.js`) y el historial (`js/comun/historial.js`), con cambios menores. Lo tapado se ve difuminado, como allí, pero lo que hay detrás es un texto de relleno: el valor no está en la página hasta que se descubre.

## Pruebas

    node pruebas/calculo.test.js
    node pruebas/modelo.test.js
    node pruebas/navegador.test.js     (necesita Playwright)

## Pendiente

Gallego e inglés, PDF del ejercicio y guardar o abrir archivos.
