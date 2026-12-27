[Castellano](README.md) · [Galego](README.gl.md) · **English**

# Cable structures

An interactive web app for defining a cable hanging from two supports under vertical loads and studying its solution step by step: reactions, shape of the cable and tensions. It was prepared as a learning tool for students of the course **Fundamentos Físicos para la Arquitectura 1** (Physical Foundations of Architecture 1) at the School of Architecture of A Coruña (Universidade da Coruña).

**Open the app:** https://pepe-vazquez.github.io/estructuras-cables/?lang=en

It is a static website: it needs no installation and no server of its own. It works in any current browser, on a computer, tablet or phone, and also by opening `index.html` straight from disk.

## What it does

- **Define the cable in the drawing:** supports at the same or different levels and vertical loads, either point loads (up to eight) or a uniform load per metre of horizontal projection over the whole span. Everything can be dragged or typed, with snap, editable dimensions, undo and redo.
- **Choose the additional condition** that determines the cable: the sag of a point, the slope of an end segment or the depth of the lowest point.
- **Solve it by hand first:** results are hidden when the app opens. Each equation and value is revealed when pressed, with hints.
- **Follow the step-by-step solution:** equilibrium of the whole cable, moments on one side, equilibrium of each point, similar triangles and a check about any chosen point. With a uniform load, the parabola and the position of the lowest point.
- **See the result:** a thicker cable where the tension is greater, a table of results and the force polygon.
- **Explore the family of cables:** with the same loads and supports, how the sag and the tensions change as H varies.
- **Examples and exams:** twelve, each stating what you practise with it.
- **The theory on one page**, with the catenary only explained.
- **Save, export and import:** “Save” keeps the cable in “My cables” in this browser. “Export” downloads the cable as JSON or a backup of all of them. “Import” opens either.
- **Exercise PDF:** dimensioned problem statement and, if ticked, the step-by-step solution, the force polygon and the solved cable with its tables.
- **Three languages:** Spanish, Galician and English. **Light and dark mode.**

Units: m and kN. Flexible, inextensible cables of negligible weight. Results must be checked against the course material on the virtual campus and in the Teams group.

## Languages

- The first time, the app opens in the browser’s language: Spanish, Galician or English. With any other language, it opens in English. After that it remembers the chosen language.
- You can link straight to a language by adding `?lang=es`, `?lang=gl` or `?lang=en` to the address. For example: https://pepe-vazquez.github.io/estructuras-cables/?lang=en
- Numbers use each language’s format: decimal comma in Spanish and Galician, decimal point in English.
- Switching language keeps the work in progress.
- Files exported in any language open in the app in any other.

**Adding a new language.** The translations are in `js/idiomas/`, one file per language. The key of each text is the Spanish text itself.

1. Copy `gl.js` with the code of the new language: `pt.js`, `fr.js`…
2. Translate the values, never the keys.
3. Add the language to the `IDIOMAS` list in `js/i18n.js` and the file to `index.html`.

`{0}`, `{1}`… are placeholders filled with values. If a translation is missing, the Spanish text is shown. `node pruebas/idiomas.test.js` lists the missing texts.

## Repository structure

| File or folder | Contents |
|---|---|
| `index.html` | The page and the script loading order |
| `css/estilos.css` | Styles |
| `js/` | Code: calculation, editor, step-by-step solution, graphics, files and PDF, languages |
| `datos/ejercicios.js` | Examples and exams (data only) |
| `img/` | Logos and icons |
| `docs/desarrollo.md` | Development notes (in Spanish) |
| `pruebas/` | Automated tests (Node and browser) |
| `README.md`, `README.gl.md`, `README.en.md` | This document, in Spanish, Galician and English |
| `LICENSE` | MIT licence |

## Publishing a new version

1. Upload the files and folders of the new version with **Add file → Upload files**, keeping the folders.
2. In the commit message, give the version and what is new. For example: `v0.8 – …`.
3. Optionally, create a **Release** tagged with the version.

GitHub Pages updates the published page within a minute or two.

## Version history

| Version | Date | What is new |
|---|---|---|
| v0.8 | December 2026 | First version on GitHub: point and uniform loads, step-by-step solution, family of cables, theory, three languages, “My cables”, JSON and PDF |

## Tests

```
node pruebas/calculo.test.js       # manual method against the program
node pruebas/exactitud.test.js     # program against an independent calculation, errors in %
node pruebas/modelo.test.js
node pruebas/archivos.test.js
node pruebas/idiomas.test.js
node pruebas/navegador.test.js     # needs Playwright
```

## Authorship and credits

- **Author:** Pepe Vázquez-Rodríguez, PhD architect, member of the educational innovation group Design of Architectural Structures. Associate Professor (Profesor titular) in Architectural Structures at the School of Architecture, Universidade da Coruña.
- The app was developed with Claude (Anthropic) as lead developer and ChatGPT as supervisor of the work.

## Licence

Distributed under the **MIT licence** (see `LICENSE`). You may copy, modify and redistribute the app freely, provided the original authorship notice is kept.

The institutional logos shown in the app belong to their respective owners and are not covered by this licence:

- Department of Architectural, Civil and Aeronautical Constructions and Structures
- School of Architecture
- Universidade da Coruña

The PDF embeds a subset of the **DejaVu Sans** font, under a free licence (Bitstream Vera / DejaVu) that allows embedding and redistribution.
