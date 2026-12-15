# Onzio mascot: face and motion

The mascot as a live component: the original 372px render, sharp at any density, with its own eyes redrawn as vectors so they can blink, look around and react. **The mascot never changes how it looks.** The eyes keep the render's exact shape, size and lean. Only motion is new.

## Files

| File | What it is |
| --- | --- |
| `face.tsx` | `<Face size ref>`: the ball, its ground shadow and the eyes, with an imperative API (below). |
| `face.module.css` | The layer stack and the contact-point transform origins. |
| `engine.ts` | Shared with the trophy (`../trophy/`): `Spring`, `blinkCurve`, `Body` (hop, squash, landing), `gazeClamp`. |
| `expressions.ts` | The 13 expressions as timed beats, plus `perform(name, face)`. |
| `gaze.ts` | `startSaccades(face)`: gaze B, the idle look-around for the heroes. |
| `safe-gaze.ts` | The gazes where the eyes stay clear of the black panels. `look()` clamps to them. |
| `../assets/mascot-ball-only.webp` | The ball, eyes painted out, ground shadow un-composited away. |
| `../assets/mascot-ground-shadow.webp` | The shadow on its own: grey 40, a Gaussian centred at (189, 311), σ 63 across, 9 up and 4.7 down, peak .62. |

Ball plus shadow re-stacked matches the original render to a mean of 0.6/255. The face at rest matches the original render to 1.27/255 at 2x.

## The face API

```tsx
const face = useRef<FaceApi>(null);
<Face ref={face} size={186} />

face.current.look(lon, lat, mode)   // gaze offset from rest, degrees; mode: "saccade" | "smooth" | "roll" | "blink" | "instant"
face.current.blink({ twice, slow, open })
face.current.squint(true | false)   // the happy squint, done with the lids: lower lids rise in an arch
face.current.hop(height)            // in render units (372 = the ball's box); 34 is a happy hop
face.current.nod()
face.current.ground(0 | 1)          // fade the ground shadow out (floating) or back in
```

- **Eyes.** The left eye is a 31 × 70 pill at (180.3, 165.7), the right 25 × 64 at (243.1, 148.1), both leaning 24°. These were fitted to the render pixel by pixel. They sit on the sphere: looking around moves them across its surface, so they foreshorten towards the rim. They never touch the black panels: every `look()` is clamped along its own direction to the safe area (`safe-gaze.ts`), pulled back 8% for overshoot. A 47,900-frame trace of the mascot in motion found no eye pixel on a panel.
- **Gaze springs.** Saccade k 1300, ζ .62: a fast dart with a hair of overshoot. Smooth k 120, ζ .9. Roll k 260, ζ .82. Eyes smear up to 7% along fast moves.
- **Blink.** The top lid drops (75ms), rests (30ms) and lifts (140ms). Slow: 260 / 160 / 380ms. `open: true` starts shut and only lifts, which is how the eyes reappear.
- **Body physics** (`PHYS` in `face.tsx`, render units and seconds). Gravity 2600. Crouch to .91 for 110ms. Stretch up to 6% in flight. The landing squash is sized by the impact (.017 per unit/s; a happy hop lands at ~.88), and it rebounds at .22 above 260 units/s. The squash spring is k 620, ζ .42, and volume is kept: scaleX = 1/√scaleY. The transform origin is the contact point (49.87%, 83.6%).
- **Shadow.** It stays on the ground. It shrinks and fades with height (72% size and 57% opacity at a happy hop's apex) and spreads when the ball squashes. `ground(0)` fades it out.

## Expressions (`expressions.ts`)

| Expression | What it does |
| --- | --- |
| Rest | Micro-saccades and a blink |
| Curious | Darts up and right, double blink |
| Thinking | Drifts up and left, a slow blink |
| Happy | Smiles with its lids, and a hop |
| Excited | Two quick hops, a double blink |
| Surprised | Eyes snap up, a startled jump |
| Yes | A nod: the ball dips into the ground twice |
| No | Left, right, left |
| Confused | Looks one way, then the other |
| Sleepy | Eyes sink, two slow blinks |
| Shy | Looks away, peeks, looks away |
| Listening | Leans its gaze aside, slow blink |
| Searching | A scan of quick saccades |

`perform("happy", face)` plays one and returns a cancel.

## Gaze B, the chosen idle (`gaze.ts`)

`startSaccades(face, { every: [2000, 4000] })`: the eyes dart between spots and hold still in between, sometimes blinking on a big jump. For the Teams and Leagues heroes it starts once the intro has played. The body stays still; only the eyes move.

## Thinking: the ball becomes the middle of three dots

This lives in `live-mascot.tsx`. The sequence:

1. The eyes sink and close (400ms).
2. The ball eases down to a dot (800ms, sine in-out) as two dots glide out from behind it. The shadow fades out.
3. A sine wave runs through the row: 0.95s a cycle, each dot 0.75 rad behind the last. It fades in and out over 450ms, the colour deepens at each crest, and the eyes sway with it.
4. The ball eases back up (900ms), the dots glide home, the shadow returns, and the eyes open in place.

Variant B uses the brand gradient: mint `#dcf3e1 → #bfe6c9` at rest, `#46cc62 → #087a41` at the crest.

## Motion language

The rules:

- Every state eases into the next; nothing cuts.
- Gaze changes are springs, or happen inside a blink.
- The eyes carry the expression.
- Nothing changes the mascot's design.
