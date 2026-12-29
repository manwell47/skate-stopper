<div align="center">

# 🛹 Skate Stopper

**Adivina el truco antes de que pase.**

Clips de skate reales que se paran justo antes del pop. Tú dices el truco.

<a href="https://manwell47.github.io/skate-stopper/"><img src="https://img.shields.io/badge/JUGAR_AHORA-red?style=for-the-badge" alt="Jugar ahora" /></a>

Gratis, en el navegador, sin cuenta ni instalación.

<img src="images/play.jpg" width="800" alt="Un clip de skate parado antes del pop, con cuatro trucos posibles en pegatinas sobre una tabla" />

[🇬🇧 English](../README.md) • 🇪🇸 Español • [🇵🇹 Português](README_PT.md) • [🇫🇷 Français](README_FR.md) • [🇩🇪 Deutsch](README_DE.md) • [🇮🇹 Italiano](README_IT.md) • [🟢 Euskara](README_EU.md) • [🇫🇮 Suomi](README_FI.md) • [🇨🇳 中文](README_ZH.md) • [🇰🇷 한국어](README_KO.md) • [🇯🇵 日本語](README_JA.md) • [🇮🇳 हिन्दी](README_HI.md)

</div>

## Cómo se juega

1. Elige una cinta. Hay cuatro listas para jugar: P Rod, Yuto Horigome, Dan Murphy y PJ Ladd.
2. Juega en solitario o pasa el móvil: hasta 10 jugadores en el mismo dispositivo.
3. Mira la entrada. El vídeo se para justo antes del pop.
4. Elige el truco. Si aciertas, 100 puntos.

¿Lo has visto demasiado rápido? Repítelo a 0.5x o 0.25x.

## ¿No estáis de acuerdo? Que decida el jurado

Todo skater ha discutido por el nombre de un truco. Rebate el resultado y, al acabar la cinta, la crew decide si tu respuesta vale.

<img src="images/jury.jpg" width="800" alt="La pantalla del jurado, con una respuesta aceptada y otra pendiente de decidir" />

## Haz tus propias cintas

Pega un enlace de YouTube, marca el pop fotograma a fotograma y ponle nombre al truco. El editor conoce stances, rotaciones, flips, grinds, manuals, grabs y stalls, y puede inventarse las respuestas falsas por ti.

- **Rondas o trucos sueltos:** marca un truco o la ronda entera.
- **Modo Hardcore:** sin opciones, hay que escribir el truco.
- **Comparte con la crew:** copia el código de un clip desde Footy Stash y envíalo. Se añade con **IMPORT**.

<img src="images/editor.jpg" width="800" alt="El editor de cintas, con los botones para ajustar la pausa fotograma a fotograma" />

## Conviene saber

- **En el móvil:** usa «Añadir a pantalla de inicio» en el navegador para jugar a pantalla completa.
- **Tus datos se quedan en tu navegador.** Clips y rankings se guardan ahí, así que si borras los datos del navegador se pierden. Usa **EXPORT** en Footy Stash para guardar una copia de tus clips.
- **Los vídeos se ven desde YouTube**, así que puede salir algún anuncio. La partida espera y sigue sola.
- **El juego está en inglés.**

## Ejecutarlo en tu ordenador

Necesitas [Node.js](https://nodejs.org/) 20 o superior.

```bash
git clone https://github.com/manwell47/skate-stopper.git
cd skate-stopper
npm install
npm run dev
```

Después abre `http://localhost:3000`. Los tests se lanzan con `npm test`.

Hecho con React 19, TypeScript, Vite y Tailwind CSS.

## Colaborar

¿Has encontrado un fallo, un truco mal puesto o tienes un clip que debería venir en el juego? [Abre un issue](https://github.com/manwell47/skate-stopper/issues).

## Licencia

Código visible, todos los derechos reservados. Puedes leerlo y ejecutarlo en tu ordenador, pero no volver a publicarlo, cambiarle la marca ni venderlo. Los detalles están en [LICENSE](../LICENSE).
