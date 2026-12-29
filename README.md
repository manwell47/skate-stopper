<div align="center">

# 🛹 Skate Stopper

**Guess the skate trick before it happens.**

Real skate clips that stop right before the pop. You call the trick.

<a href="https://manwell47.github.io/skate-stopper/"><img src="https://img.shields.io/badge/PLAY_NOW-red?style=for-the-badge" alt="Play now" /></a>

Free, in your browser, no account and nothing to install.

<img src="docs/images/play.jpg" width="800" alt="A skate clip stopped before the pop, with four possible tricks shown as stickers on a skateboard" />

🇬🇧 English • [🇪🇸 Español](docs/README_ES.md) • [🇵🇹 Português](docs/README_PT.md) • [🇫🇷 Français](docs/README_FR.md) • [🇩🇪 Deutsch](docs/README_DE.md) • [🇮🇹 Italiano](docs/README_IT.md) • [🟢 Euskara](docs/README_EU.md) • [🇫🇮 Suomi](docs/README_FI.md) • [🇨🇳 中文](docs/README_ZH.md) • [🇰🇷 한국어](docs/README_KO.md) • [🇯🇵 日本語](docs/README_JA.md) • [🇮🇳 हिन्दी](docs/README_HI.md)

</div>

## How to play

1. Pick a tape. Four are ready to play: P Rod, Yuto Horigome, Dan Murphy and PJ Ladd.
2. Play solo or pass the phone around, with up to 10 players on one device.
3. Watch the run-up. The video stops right before the pop.
4. Call the trick. Get it right and you score 100 points.

Too fast? Replay it at 0.5x or 0.25x.

## Don't agree? Take it to the jury

Every skater has argued about what a trick is called. Challenge the result and, when the tape ends, your crew decides whether your answer counts.

<img src="docs/images/jury.jpg" width="800" alt="The jury screen, with one answer accepted and another waiting for a decision" />

## Make your own tapes

Paste a YouTube link, mark the pop frame by frame and name the trick. The editor knows stances, rotations, flips, grinds, manuals, grabs and stalls, and it can make up the wrong answers for you.

- **Lines or single tricks:** mark one trick or the whole line.
- **Hardcore Mode:** no options, players have to type the trick.
- **Share with your crew:** copy a clip's code from Footy Stash and send it. They add it with **IMPORT**.

<img src="docs/images/editor.jpg" width="800" alt="The tape editor, with buttons to adjust the pause frame by frame" />

## Good to know

- **On your phone:** use "Add to Home Screen" in your browser to play full screen.
- **Your data stays in your browser.** Clips and rankings are saved there, so clearing your browser data deletes them. Use **EXPORT** in Footy Stash to keep a copy of your clips.
- **Videos play from YouTube**, so an ad may show up. The game waits and carries on by itself.

## Run it locally

You need [Node.js](https://nodejs.org/) 20 or later.

```bash
git clone https://github.com/manwell47/skate-stopper.git
cd skate-stopper
npm install
npm run dev
```

Then open `http://localhost:3000`. Run the tests with `npm test`.

Built with React 19, TypeScript, Vite and Tailwind CSS.

## Contribute

Found a bug, a trick with the wrong name, or a clip that should ship with the game? [Open an issue](https://github.com/manwell47/skate-stopper/issues).

## License

Source-available, all rights reserved. You can read the code and run it on your computer, but not republish, rebrand or sell it. See [LICENSE](LICENSE) for the details.
