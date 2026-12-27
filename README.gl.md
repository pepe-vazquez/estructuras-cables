[Castellano](README.md) · **Galego** · [English](README.en.md)

# Estruturas de cables

Aplicación web interactiva para definir un cable colgado de dous apoios, con cargas verticais, e estudar a súa resolución paso a paso: reaccións, forma do cable e traccións. Preparouse como ferramenta de aprendizaxe para o estudantado da materia **Fundamentos Físicos para a Arquitectura 1** da Escola Técnica Superior de Arquitectura da Coruña (Universidade da Coruña).

**Abrir a aplicación:** https://pepe-vazquez.github.io/estructuras-cables/?lang=gl

É unha web estática: non necesita instalación nin servidor propio. Funciona en calquera navegador actual, en ordenador, tableta ou móbil, e tamén abrindo `index.html` directamente desde o disco.

## Que permite facer

- **Definir o cable no debuxo:** apoios a igual ou distinta altura e cargas verticais, puntuais (ata oito) ou uniforme por metro de proxección horizontal en toda a luz. Todo se arrastra ou se teclea, con imán, cotas editables, desfacer e refacer.
- **Elixir o dato adicional** que determina o cable: a frecha dun punto, a pendente dun tramo extremo ou a profundidade do punto máis baixo.
- **Resolvelo primeiro a man:** os resultados están ocultos ao abrir. Cada ecuación e cada valor descóbrese ao premelo, con pistas.
- **Seguir a resolución paso a paso:** equilibrio de todo o cable, momentos nun lado, equilibrio de cada punto, semellanza de triángulos e comprobación no punto que se elixa. Con carga uniforme, a parábola e a posición do punto máis baixo.
- **Ver o resultado:** cable máis groso onde a tracción é maior, táboa de resultados e polígono de forzas.
- **Explorar a familia de cables:** coas mesmas cargas e os mesmos apoios, como cambian a frecha e as traccións ao variar H.
- **Exemplos e exames:** doce, cada un co que se practica nel.
- **A teoría nunha páxina**, coa catenaria só como explicación.
- **Gardar, exportar e importar:** «Gardar» deixa o cable en «Os meus cables» deste navegador. «Exportar» descarga o cable en JSON ou unha copia de seguranza de todos. «Importar» abre calquera dos dous.
- **PDF do exercicio:** enunciado acoutado e, se se marcan, a resolución paso a paso, o polígono de forzas e o cable resolto coas súas táboas.
- **Tres idiomas:** castelán, galego e inglés. **Modo claro e escuro.**

Unidades: m e kN. Cables flexibles, inextensibles e de peso desprezable. Os resultados deben revisarse coa documentación da materia dispoñible no campus virtual e no equipo de Teams.

## Idiomas

- A primeira vez, a aplicación ábrese no idioma do navegador: castelán, galego ou inglés. Con outros idiomas, ábrese en inglés. Despois lembra o idioma escollido.
- Pódese ligar directamente a un idioma engadindo `?lang=es`, `?lang=gl` ou `?lang=en` ao enderezo. Por exemplo: https://pepe-vazquez.github.io/estructuras-cables/?lang=gl
- Os números escríbense co formato de cada idioma: coma decimal en castelán e galego, punto decimal en inglés.
- Cambiar de idioma non perde o traballo en curso.
- Os ficheiros exportados en calquera idioma ábrense coa aplicación en calquera outro.

**Engadir un idioma novo.** As traducións están en `js/idiomas/`, un ficheiro por idioma. A clave de cada texto é o propio texto en castelán.

1. Copia `gl.js` co código do idioma novo: `pt.js`, `fr.js`…
2. Traduce os valores, nunca as claves.
3. Engade o idioma á lista `IDIOMAS` de `js/i18n.js` e o ficheiro a `index.html`.

`{0}`, `{1}`… son ocos que se enchen con valores. Se falta algunha tradución, móstrase o texto en castelán. `node pruebas/idiomas.test.js` lista os textos que faltan.

## Estrutura do repositorio

| Ficheiro ou cartafol | Contido |
|---|---|
| `index.html` | A páxina e a orde de carga dos scripts |
| `css/estilos.css` | Estilos |
| `js/` | Código: cálculo, editor, resolución paso a paso, gráficos, ficheiros e PDF, idiomas |
| `datos/ejercicios.js` | Exemplos e exames (só datos) |
| `img/` | Logotipos e iconas |
| `docs/desarrollo.md` | Notas de desenvolvemento |
| `pruebas/` | Probas automáticas (Node e navegador) |
| `README.md`, `README.gl.md`, `README.en.md` | Este documento, en castelán, galego e inglés |
| `LICENSE` | Licenza MIT |

## Publicar unha versión nova

1. Sube os ficheiros e os cartafoles da versión nova con **Add file → Upload files**, conservando os cartafoles.
2. Na mensaxe do cambio, indica a versión e as novidades. Por exemplo: `v0.8 – …`.
3. Opcionalmente, crea un **Release** coa etiqueta da versión.

GitHub Pages actualiza a páxina publicada nun ou dous minutos.

## Historial de versións

| Versión | Data | Novidades |
|---|---|---|
| v0.8 | Decembro 2026 | Primeira versión en GitHub: cargas puntuais e uniforme, resolución paso a paso, familia de cables, teoría, tres idiomas, «Os meus cables», JSON e PDF |

## Probas

```
node pruebas/calculo.test.js       # método manual fronte ao programa
node pruebas/exactitud.test.js     # programa fronte a un cálculo independente, con erros en %
node pruebas/modelo.test.js
node pruebas/archivos.test.js
node pruebas/idiomas.test.js
node pruebas/navegador.test.js     # necesita Playwright
```

## Autoría e créditos

- **Autor:** Pepe Vázquez-Rodríguez, doutor arquitecto, integrado no Grupo de innovación educativa Deseño de Estruturas Arquitectónicas. Profesor titular da área de Estruturas Arquitectónicas da Escola Técnica Superior de Arquitectura, Universidade da Coruña.
- A aplicación desenvolveuse con Claude (Anthropic) como principal desenvolvedor e ChatGPT como supervisor do traballo.

## Licenza

Distribuído baixo a **licenza MIT** (ver `LICENSE`). Permítese copiar, modificar e redistribuír a aplicación libremente, sempre que se manteña o aviso de autoría orixinal.

Os logotipos institucionais que aparecen na aplicación pertencen aos seus respectivos titulares e non están incluídos nesta licenza:

- Departamento de Construcións e Estruturas Arquitectónicas, Civís e Aeronáuticas
- Escola Técnica Superior de Arquitectura
- Universidade da Coruña

O PDF inclúe un subconxunto da fonte **DejaVu Sans**, de licenza libre (Bitstream Vera / DejaVu), que permite incrustala e redistribuíla.
