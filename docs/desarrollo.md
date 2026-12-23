# Notas de desarrollo

Estructuras de cables, v0.8. La descripción general está en el `README.md`.

## Alcance

- Un cable entre dos apoyos fijos, a igual o distinta altura. Cargas verticales: puntuales (hasta 8) o uniforme por metro de proyección horizontal en toda la luz. No se mezclan.
- Dato que determina el cable: flecha de un punto, pendiente de un tramo extremo o profundidad del punto más bajo.
- La catenaria solo se explica; no se calcula. El cable no se conecta con otras estructuras.
- 12 ejercicios de clase y de examen (de los exámenes, solo la parte del cable). Cada uno indica qué se practica con él.
- Castellano, gallego e inglés. Al abrir: `?lang=gl`, la última elección o el idioma del navegador.

## Guardar, exportar e importar

- «Guardar» añade el cable a «Mis cables», al final de la lista de ejemplos. Queda en este navegador (`cables.guardados.v1`).
- «Exportar»: cable actual en JSON, ejercicio en PDF (enunciado solo, o con los apartados de la solución que se marquen) y copia de seguridad de todos los cables en JSON.
- «Importar»: un cable o una copia de seguridad. El archivo se comprueba antes de abrirlo, se puede deshacer y nunca sustituye un cable guardado con el mismo nombre: añade «nombre (2)».
- El JSON solo guarda el enunciado; la solución se calcula al abrirlo. El formato está descrito en `js/archivos/formato.js`.

## Dibujo principal

El enunciado (cable por determinar en rojo, con forma orientativa) no se mueve ni depende de la solución. El cable resuelto se superpone en azul oscuro, tramo a tramo, cuando se descubren sus flechas y su ángulo.

## Archivos

| Ruta | Contenido |
|---|---|
| `js/modelo.js` | Enunciado y operaciones de edición |
| `js/motor.js` | Solución de referencia |
| `js/didactica/` | Método manual paso a paso y estado de la práctica |
| `js/graficos/` | Dibujo principal, croquis y teoría |
| `js/i18n.js`, `js/idiomas/` | Idiomas: el texto en castellano es la clave |
| `js/archivos/` | Formato JSON, PDF y panel de guardar, exportar e importar |
| `js/editor.js`, `js/app.js` | Edición con ratón y teclado; unión de todo |
| `datos/ejercicios.js` | Biblioteca de ejercicios |
| `pruebas/` | Pruebas |

El método manual no usa las flechas ni las tracciones del motor: las obtiene por su camino y las pruebas comparan los dos.

## Qué viene de Articuladas v1.1

Cabecera, pie, colores, tipografía, estilos del editor, listas, pasos y teoría; los iconos de apoyo y flecha, el colocador de rótulos (`js/comun/svg.js`) y el historial (`js/comun/historial.js`), con cambios menores. Lo tapado se ve difuminado, como allí, pero lo que hay detrás es un texto de relleno: el valor no está en la página hasta que se descubre.

## Pruebas

    node pruebas/calculo.test.js       método manual frente al motor, y valores de clase
    node pruebas/exactitud.test.js     motor frente a un cálculo independiente, con errores en %
    node pruebas/modelo.test.js
    node pruebas/archivos.test.js
    node pruebas/idiomas.test.js
    node pruebas/navegador.test.js     (necesita Playwright; IDIOMA=en o IDIOMA=gl para otro idioma)
