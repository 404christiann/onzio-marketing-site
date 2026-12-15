# Onzio trophy: face and motion

The trophy built as a live component, the same way as the ball (`../mascot/README.md`). The source is the 1254px trophy render. The base is black instead of the render's purple. **Its look never changes.** The eyes keep the render's exact shape, size and ink. Only motion is new.

## Files

| File | What it is |
| --- | --- |
| `trophy-face.tsx` | `<TrophyFace size ref>`: the trophy, its two ground shadows and the eyes, with the ball's API plus `rock` and `puff`. |
| `trophy-face.module.css` | The layer stack. The body moves by one matrix; the shadows scale about their centres on the ground. |
| `expressions.ts` | 16 expressions: the ball's 13 (same beats) plus Champion, Wobble and Proud. `perform(name, face)`. |
| `safe-gaze.ts` | The gazes at which the eyes stay on plain gold. `look()` clamps to it. |
| `../mascot/engine.ts` | Shared with the ball: `Spring`, `blinkCurve`, `Body` (hop, squash, landing) and `gazeClamp`. |
| `../assets/trophy-body.webp` | The trophy cut from the white: eyes painted out, base recoloured black, alpha matted (re-stacks to the render at 0.47/255 mean). |
| `../assets/trophy-shadow-contact.webp`, `-ambient.webp` | The ground shadow lifted off the white as two layers, grey 40 with alpha, at half resolution. |

The asset pipeline (in Python) is: cut, fit the shadow, paint out and fit the eyes, recolour, then export. It ran offline from the render.
- **Cut.** Alpha comes from projecting each edge pixel between the nearest pure trophy colour and the nearest background colour. The gaps inside the handles count as background.
- **Shadow.** Fitted as two super-Gaussian layers, contact and ambient. The fit's residual is folded into the ambient layer and carried smoothly under the base by inpainting.
- **Eyes.** Painted out with a 4th-order polynomial fitted to a ring around each one. Then each was fitted as a pill to its sub-pixel coverage.
- **Base.** Each purple pixel maps by luminance onto a neutral black ramp (8 to 110, gamma 1.8). Where purple meets gold, only the purple share of the pixel is swapped.

At rest, the live face at 2x matches the black-base render to 0.64/255 on the body. The eye centroids match to 0.05px.

## Geometry

- **The cup** is a surface of revolution about x = 626.72. Its radius is R(y) = 290.98 − 0.1861 d − 0.000663 d², with d = y − 385.72, fitted to the silhouette.
- **The eyes** are decals at ±13.77° around the cup: 60 × 136 pills at (557.5, 385.7) and (696.0, 385.7), IoU .985 and .981. Their ink is the render's own gradient: #333 at the top, #181818 at the bottom, a touch darker at the sides.
  - Looking across rides around the cup, so the eyes narrow as they turn away.
  - Looking down follows the bowl, which curves in. Low eyes get a little shorter and lean in.
- **Safe gaze.** The eyes stay 12px clear of the rim, the shaded sides and the gloss.

## The face API

```tsx
const face = useRef<TrophyApi>(null);
<TrophyFace ref={face} size={360} />

face.current.look(lon, lat, mode)   // as the ball: "saccade" | "smooth" | "roll" | "blink" | "instant"
face.current.blink({ twice, slow, open })
face.current.squint(true | false)   // the happy squint, done with the lids: lower lids rise in an arch
face.current.hop(height, spin?)     // height in the ball's units (34 = happy), scaled to the trophy; spin tips it in flight (deg)
face.current.rock(deg)              // tip onto a base corner and rock to rest
face.current.puff(true | false)     // stand tall (a held 3.5% stretch) or settle
face.current.nod()
face.current.ground(0 | 1)
```

## Physics (render units, seconds)

- **Hop.** Gravity 9700. A crouch to .93 for 120ms. It stretches up to 5% in flight. The landing squash is sized by the impact (.00315 per unit/s), with a rebound at .18 above 1080 units/s. The squash spring is k 700, ζ .45. Volume is kept (scaleX = 1/√scaleY), about the contact point (626.5, 1184). A happy hop is 157 units and ~0.36s in the air: heavier than the ball.
- **Rocking.** It rocks like a rigid block on the base corners (±252 from centre).
  - Gravity's torque about the corner it stands on is near constant (10 rad/s²), so each rock is quicker than the last.
  - Each switch of corner keeps 60% of the speed, and it settles below 0.15 rad/s.
  - In the air nothing turns it. Landing on a corner slaps it back towards level (.0005 rad/s per unit/s of impact).
  - Squash, rock and lift compose into one CSS matrix.
- **Shadows.**
  - The contact shadow is the base touching the ground. It's gone ~40 units up, and when the trophy tips it gathers under the corner still down.
  - The ambient shadow is half its size at 260 units and fades with height.
  - Both spread a touch on a squash.

## Expressions

The ball's 13 (Rest, Curious, Thinking, Happy, Excited, Surprised, Yes, No, Confused, Sleepy, Shy, Listening, Searching), plus:

| Expression | What it does |
| --- | --- |
| Champion | A smiling victory leap with a 7° twist: lands on a corner, slaps level, rocks to rest |
| Wobble | Tipped 6° onto a corner, rattles to rest, glances aside |
| Proud | Stands tall, chin up, a slow blink |

With `prefers-reduced-motion`, nothing moves: springs jump to their targets and the body stays put.
