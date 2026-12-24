# Café Barrage

A five-stage vertical arcade shooter from Jolly Chubby Studio. When an automated café chain takes over the skyline, five part-time maids raid the cleaning closet.

**EN · 繁體中文 · 日本語 · 简体中文**

## Play

Select a maid, tap the live shot preview to compare focused fire, then choose Easy, Normal or Hard. Break claw UFOs to collect up to three plushies. Rescue three of a kind to fuse them. A fourth rescue replaces the oldest companion.

| Action | Keyboard | Touch | Gamepad |
| --- | --- | --- | --- |
| Move | Arrows or WASD | Drag | Left stick or D-pad |
| Focus | Hold Shift or toggle F | Second finger or Focus button | Left trigger |
| Fire | Automatic by default, hold Z in manual mode | Automatic or hold and drag | Automatic or A |
| Bomb | X or Space | Bomb button | Right trigger |
| Pause | Esc or P | Pause button | Start |

The glowing ribbon knot is the only hitbox. Graze incoming rounds to fill the bell and earn eight seconds of double fire. Strawberry and macaron drops raise weapon power. Destroy a boss's marked components to weaken its attacks.

A continue revives the pilot in place with a fresh score. Clear all five stages to unlock her mecha illustration in the gallery. High scores are tracked by difficulty. Settings, scores and gallery unlocks are saved in the browser where storage is available.

## Build and test

The static web build starts at `index.html` and uses relative paths. Serve the project from its own directory. To generate a self-contained offline copy, run the build with Node 18 or newer. No package installation is needed.

```sh
node build.cjs
node test/simulation.cjs
```

The build refreshes `index.html` and writes `Cafe-Barrage.html`. An optional first argument changes the portable file's output path. The simulation covers the five pilots against all five bosses, phase changes, all four Jumbo abilities, grazing, Rush Hour and continues.

## Sound and accessibility

The game includes effects and short English arcade announcements. Character dialogue appears in the selected language. The optional music import accepts local MP3, WAV, Ogg and M4A files. Choose a single track, or use the filenames `menu`, `stage`, `boss`, `rush` and `clear` with one of those extensions. Imports stay local and can be removed from Settings.

Reduced motion, a darker playfield, touch offset and sensitivity, individual audio levels and automatic fire can be adjusted in Settings. Tab and Enter operate menu controls. On portrait screens the full arcade panels appear when paused.

See [asset credits](CREDITS.md).
