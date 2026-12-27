**Castellano** · [Galego](README.gl.md) · [English](README.en.md)

# Estructuras de cables

Aplicación web interactiva para definir un cable colgado de dos apoyos, con cargas verticales, y estudiar su resolución paso a paso: reacciones, forma del cable y tracciones. Se ha preparado como herramienta de aprendizaje para el estudiantado de la materia **Fundamentos Físicos para la Arquitectura 1** de la Escuela Técnica Superior de Arquitectura de A Coruña (Universidade da Coruña).

**Abrir la aplicación:** https://pepe-vazquez.github.io/estructuras-cables/

Es una web estática: no necesita instalación ni servidor propio. Funciona en cualquier navegador actual, en ordenador, tableta o móvil, y también abriendo `index.html` directamente desde el disco.

## Qué permite hacer

- **Definir el cable en el dibujo:** apoyos a igual o distinta altura y cargas verticales, puntuales (hasta ocho) o uniforme por metro de proyección horizontal en toda la luz. Todo se arrastra o se teclea, con imán, cotas editables, deshacer y rehacer.
- **Elegir el dato adicional** que determina el cable: la flecha de un punto, la pendiente de un tramo extremo o la profundidad del punto más bajo.
- **Resolverlo primero a mano:** los resultados están ocultos al abrir. Cada ecuación y cada valor se descubre al pulsarlo, con pistas.
- **Seguir la resolución paso a paso:** equilibrio de todo el cable, momentos en un lado, equilibrio de cada punto, semejanza de triángulos y comprobación en el punto que se elija. Con carga uniforme, la parábola y la posición del punto más bajo.
- **Ver el resultado:** cable más grueso donde la tracción es mayor, tabla de resultados y polígono de fuerzas.
- **Explorar la familia de cables:** con las mismas cargas y los mismos apoyos, cómo cambian la flecha y las tracciones al variar H.
- **Ejemplos y exámenes:** doce, cada uno con lo que se practica en él.
- **La teoría en una página**, con la catenaria solo como explicación.
- **Guardar, exportar e importar:** «Guardar» deja el cable en «Mis cables» de este navegador. «Exportar» descarga el cable en JSON o una copia de seguridad de todos. «Importar» abre cualquiera de los dos.
- **PDF del ejercicio:** enunciado acotado y, si se marcan, la resolución paso a paso, el polígono de fuerzas y el cable resuelto con sus tablas.
- **Tres idiomas:** castellano, gallego e inglés. **Modo claro y oscuro.**

Unidades: m y kN. Cables flexibles, inextensibles y de peso despreciable. Los resultados deben revisarse con la documentación de la materia disponible en el campus virtual y en el equipo de Teams.

## Idiomas

- La primera vez, la aplicación se abre en el idioma del navegador: castellano, gallego o inglés. Con otros idiomas, se abre en inglés. Después recuerda el idioma elegido.
- Se puede enlazar directamente a un idioma añadiendo `?lang=es`, `?lang=gl` o `?lang=en` a la dirección. Por ejemplo: https://pepe-vazquez.github.io/estructuras-cables/?lang=en
- Los números se escriben con el formato de cada idioma: coma decimal en castellano y gallego, punto decimal en inglés.
- Cambiar de idioma no pierde el trabajo en curso.
- Los archivos exportados en cualquier idioma se abren con la aplicación en cualquier otro.

**Añadir un idioma nuevo.** Las traducciones están en `js/idiomas/`, un archivo por idioma. La clave de cada texto es el propio texto en castellano.

1. Copia `gl.js` con el código del idioma nuevo: `pt.js`, `fr.js`…
2. Traduce los valores, nunca las claves.
3. Añade el idioma a la lista `IDIOMAS` de `js/i18n.js` y el archivo a `index.html`.

`{0}`, `{1}`… son huecos que se rellenan con valores. Si falta alguna traducción, se muestra el texto en castellano. `node pruebas/idiomas.test.js` lista los textos que faltan.

## Estructura del repositorio

| Archivo o carpeta | Contenido |
|---|---|
| `index.html` | La página y el orden de carga de los scripts |
| `css/estilos.css` | Estilos |
| `js/` | Código: cálculo, editor, resolución paso a paso, gráficos, archivos y PDF, idiomas |
| `datos/ejercicios.js` | Ejemplos y exámenes (solo datos) |
| `img/` | Logotipos e iconos |
| `docs/desarrollo.md` | Notas de desarrollo |
| `pruebas/` | Pruebas automáticas (Node y navegador) |
| `README.md`, `README.gl.md`, `README.en.md` | Este documento, en castellano, gallego e inglés |
| `LICENSE` | Licencia MIT |

## Publicar una versión nueva

1. Sube los archivos y las carpetas de la versión nueva con **Add file → Upload files**, conservando las carpetas.
2. En el mensaje del cambio, indica la versión y las novedades. Por ejemplo: `v0.8 – …`.
3. Opcionalmente, crea un **Release** con la etiqueta de la versión.

GitHub Pages actualiza la página publicada en uno o dos minutos.

## Historial de versiones

| Versión | Fecha | Novedades |
|---|---|---|
| v0.8 | Diciembre 2026 | Primera versión en GitHub: cargas puntuales y uniforme, resolución paso a paso, familia de cables, teoría, tres idiomas, «Mis cables», JSON y PDF |

## Pruebas

```
node pruebas/calculo.test.js       # método manual frente al programa
node pruebas/exactitud.test.js     # programa frente a un cálculo independiente, con errores en %
node pruebas/modelo.test.js
node pruebas/archivos.test.js
node pruebas/idiomas.test.js
node pruebas/navegador.test.js     # necesita Playwright
```

## Autoría y créditos

- **Autor:** Pepe Vázquez-Rodríguez, doctor arquitecto, integrado en el Grupo de innovación educativa Diseño de Estructuras Arquitectónicas. Profesor titular del área de Estructuras Arquitectónicas de la Escuela Técnica Superior de Arquitectura, Universidade da Coruña.
- La aplicación se ha desarrollado con Claude (Anthropic) como principal desarrollador y ChatGPT como supervisor del trabajo.

## Licencia

Distribuido bajo la **licencia MIT** (ver `LICENSE`). Se permite copiar, modificar y redistribuir la aplicación libremente, siempre que se mantenga el aviso de autoría original.

Los logotipos institucionales que aparecen en la aplicación pertenecen a sus respectivos titulares y no están incluidos en esta licencia:

- Departamento de Construcciones y Estructuras Arquitectónicas, Civiles y Aeronáuticas
- Escuela Técnica Superior de Arquitectura
- Universidade da Coruña

El PDF incluye un subconjunto de la fuente **DejaVu Sans**, de licencia libre (Bitstream Vera / DejaVu), que permite incrustarla y redistribuirla.
