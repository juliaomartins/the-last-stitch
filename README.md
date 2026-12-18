# The Last Stitch

**Frankenstein: The Creator's Choice**

A first-person Gothic horror game that runs inside a Reddit post. You are Victor Frankenstein, alone in your laboratory on a stormy night in 1797. Gather the materials, assemble and calibrate the creature, and decide whether to pull the lever. Careful, humane choices give a peaceful awakening; careless or cruel ones wake it in rage.

Built on the Reddit Developer Platform (Devvit Web) with React Three Fiber, Three.js, Drei, Zustand, Tailwind CSS and Hono. Made for [Reddit Game of the Day 2026](https://redditgameofday2026.devpost.com/). Reddit app: [the-last-stitch](https://developers.reddit.com/apps/the-last-stitch).

## Playing

The post shows an inline splash in the feed. **Enter the Laboratory** opens the game in Reddit's expanded view, on the main menu over the live laboratory:

- **Play** starts a new experiment. If a run is saved, it asks first.
- **Continue** appears only when a run is saved on this device, and resumes it where you stood.
- **How to play**, **Settings** (volume, music, look sensitivity, markers, graphics quality) and **Credits**.
- **Community** appears when the post has results: how everyone who played this post fared. There is no leaderboard, because the game keeps no player rankings.
- **Tonight's words** appears once you have finished a run on the post: the daily Night Log (below), without replaying.
- **Exit** returns to the feed.

The run is saved in the browser as you play (progress, satchel, position), so leaving through the pause menu loses nothing. Music and interface sounds are generated in the browser with the Web Audio API; there are no audio files. With reduced motion turned on in the system, the menus skip their animations and the camera cuts instead of gliding.

| Desktop | Phone or tablet | Action |
|---|---|---|
| Mouse or touchpad | Drag anywhere | Look (click the scene to capture the mouse; Esc releases it and pauses) |
| W A S D or arrow keys, Shift to run | Left stick, push fully to run | Move |
| E | E button (shows what you are looking at) | Interact, take, examine |
| F | F button (appears when you can operate) | Use the equipped tool |
| Tab | Satchel button | Inventory |
| Esc or P | Pause button (top right) | Pause: resume, restart, settings, how to play, main menu, leave to Reddit |
| Esc | × on the panel | Close the open panel, or go back to the menu it was opened from |
| F2 | `?perf` in the URL | Input monitor and performance overlay |

A playthrough:

1. Explore the laboratory.
2. Collect the materials: the preserved heart (east shelves), a brain (the cabinet on the west wall; you may take only one), the galvanic serum (front table), and the suture kit and surgical tools (east bench). The anatomy journal (west bench) and the wool blanket (crate by the door) are optional.
3. Examine the body (E on the table).
4. Operate (F on the body): choose how to join the limbs, prepare the heart and set the restraints.
5. Calibrate the neural apparatus at the console beside the table.
6. Speak to the creature, cover it with the blanket, or not, then pull the lever.
7. Give the creature tonight's two first words on the letter board that rises from the console; then it wakes.

### The screen during play

The game screen stays quiet, so the laboratory gets your attention:

- **Objective:** one line at the top left, with `(n/5)` while you collect materials. When you finish an objective, a short notice names the next one. The full checklist is in the pause menu, and on phones you can tap the line to open it.
- **Hints:** instead of a controls legend, one small hint at a time (move, look, then the satchel after your first pickup, then running after a walk). Each hint goes away once you have done what it says, and the browser remembers this, so returning players see none. E and F need no hint, because the crosshair shows the key and the action exactly when they apply. All controls are in **How to play**.
- **Vital signs:** four small icon bars at the bottom right. They appear after the first choice that changes them, and each change shows briefly beside its bar ("+5 Creature trust", in red for a drop).
- **Notices:** pickups, objectives and refusals appear at the top as short notices, at most two at a time, and fade by themselves.
- **Markers:** gold diamonds float over whatever the current objective needs. Only the one nearest the crosshair shows its name and distance. Optional items (journal, blanket) get a smaller parchment diamond. When the nearest needed item is out of view, an arrow at the edge of the screen points the way. Markers can be switched off in **Settings**.

### Tonight's words (the Night Log)

When you pull the lever, the storm holds the creature in the surge and a brass letter board rises from the control console, right in the laboratory: tonight's two **first words**. A new pair arrives every day at 00:00 UTC, the same for everyone (Night 1 was 14 December 2026).

- **Word I, The Body,** is an easy, everyday question about the human body (for example *Which organ pumps blood around the body?* → `HEART`); **Word II, The Novel,** is about Mary Shelley's *Frankenstein* (1818). Each answer comes with a short fact worth remembering.
- Each word shows with blanks, like `H _ A _ T`, over a tray of brass letters such as `X W E A R`. Your 3D hand follows the pointer over the board. Click or tap a letter and the hand carries it to the next empty slot; click or tap a placed letter and it goes back to the tray. On a keyboard, type the letters and use Backspace; the hand moves the same way.
- A full word is checked at once. Right: **+5**. Wrong: **−5**, and one correct letter is set in place so you can fix the word. Word I moves **neural stability**, Word II **creature trust**, so tonight's words can tip the ending.
- Only the **first full try** of each word counts. Later tries in the same night, and later runs that night, reuse that result, so replaying does not farm the +5.
- After each word the board's plate shows a short fact and the share of tonight's players who knew it first try. The next word comes in by itself after a few seconds (click, tap or Enter skips the wait).
- There is no summary or button: after Word II the plate shows both marks for about two seconds, the board sinks, and the creature wakes. Two lamps on the frame show each word's first try (green right, red wrong). A later run the same night shows the board filled in, then wakes the creature.
- **Tonight's words** in the main menu, and a button on the feed splash, glide the camera to the same board without replaying once you have finished a run on the post. There the plate also shows your streak (🔥 nights in a row) and the time until new words; **×** or Esc returns to the menu.
- Nothing is drawn over the scene but the usual pause button and vital signs (and the **×** from the menu). Screen readers hear the plate and the word so far through a hidden live region, and the whole board can be played from the keyboard.
- The words and answers stay on the server; the browser only gets the blanks and the tray. Logged-out players can play, but only Reddit accounts count toward the figures and streaks. If the words cannot be loaded, the creature wakes as before.

### The ending

The ending screen shows your time played (pauses not counted) and the four vital signs against what a gentle awakening needs, then how everyone who played the same post fared.

### Sharing your result

**Share your result** on the ending screen opens a preview of the comment, then posts it on the post:

- the ending (🕊️ A Gentle Awakening or ⚡ The Creator Destroyed) and the time played;
- tonight's first words, if you gave them: their marks and stat changes, and your streak, never the words themselves (for example `🌙 Night 12 · first words: ✗ ✓ (Neural stability −5 · Creature trust +5) · 🔥 5 nights in a row`);
- body stability, neural stability, emotional stability and creature trust, each with the value it needed;
- for a bad ending, why it woke in rage, stat by stat, right under the numbers;
- the choices you made.

The server rebuilds the result from your choices with the game's own rules, and the Night line from its own record of your night, so a shared comment can only show a result the game can produce, never text sent by the browser. It posts from your Reddit account. If Reddit refuses that, or publishes it from the game's account instead (posting as the user needs Reddit's approval for the app), the game's account posts it and names you, so a shared result is never anonymous. You can also copy the text and paste it yourself. One share every two minutes per player and post.

### Weekly community report

Every Monday at 00:05 UTC (`scheduler` in `devvit.json`), once the week has ended, the app comments on each post that was played that week (Monday to Sunday, up to midnight) with the share of **A Gentle Awakening** and **The Creator Destroyed**, for the week and all time, and pins it when it is a moderator. A week in which nobody finished the game on a post gets no report. This week counts everyone who finished on the post that week, once each (their first ending that week), so players who come back are in every week they play. All time counts each Reddit account once (its first ending). Replays cannot tip either result. The report also shows the week's **top choices** (the option most creators picked for each choice, with its share, and the average dials of the runs that were calibrated), **the choice that decided it** (the one whose two options led to the most different endings) and **the rarest choice**, from the choices the game sends with each player's first ending that week. Only totals are kept, and these parts appear once at least 3 creators' choices are recorded. Moderators can post the current week so far from the post's menu: **The Last Stitch: post weekly results now**.

## Development

Requirements: Node.js 24 (see `.nvmrc`) and a Reddit account connected to [Reddit Developers](https://developers.reddit.com/).

| Command | What it does |
|---|---|
| `npm run login` | Log the Devvit CLI into Reddit |
| `npm run dev` | Playtest live on Reddit (`devvit playtest`) |
| `npm run build` | Build the client and server into `dist/` |
| `npm run type-check` | Type-check client, server and shared code |
| `npm run lint` | Lint `src/` |
| `npm test` | Unit tests (game rules, API routes, post creation, quality tiers) |
| `npm run optimize:models` | Rebuild `public/models/` from `assets-src/models/` (see below) |
| `npm run deploy` | Type-check, lint and upload a new version |
| `npm run launch` | Deploy and publish for review |

### Performance

- **Quality tiers** (`TIERS` in `src/client/game/state/settingsStore.ts`):

  | Tier | Max pixel ratio | Point lights | Floor mirror | Anti-aliasing | Bloom resolution | Shadow map |
  |---|---|---|---|---|---|---|
  | High | 1.75 | 14 | every frame | 4× | full | 1024 |
  | Balanced | 1.5 | 9 | every 2nd frame | off | half | 1024 |
  | Low | 1.25 | 4 | off | off | half | 512 |

- **Auto quality:** desktops start on High and phones on Low. Auto steps down when the frame rate drops.
- **Adaptive resolution:** on every tier, resolution goes down toward 1× when frames drop and climbs back when there is headroom.
- **Faster first paint:** the 3D engine and scene load as a separate script, so the title screen appears while they download.
- **Early model downloads:** `game.html` preloads the models, so they download before any script runs.
- **Shader warm-up:** shaders for things not yet on screen (blanket, straps, markers, lightning) compile behind the title screen (`scene/ShaderWarmup.tsx`), so they never stall a frame in play.
- **Cheaper startup textures:** on Low, startup textures are painted at half size.
- **Model pipeline:** `npm run optimize:models` reads the source models in `assets-src/models/` (never its own output, so runs are repeatable), caps textures at 1024 px (WebP) and quantizes geometry (`KHR_mesh_quantization`, which three.js reads natively), writing to `public/models/`.
  - The creature went from 1597 KB to 941 KB and the hands from 549 KB to 269 KB. Texture memory dropped by about 64 MB.
  - Draco, meshopt and KTX2 are avoided because they need WebAssembly decoders, which Reddit's iframe may not allow.
- **Measuring on a device:** open the game with `?perf` (or press F2) to see fps, frame time, draw calls, triangles, shaders, pixel ratio and tier.

### Automated testing

Append `?labdebug` to the game URL to expose the store, camera and renderer on `window.__lab` for scripted play-testing.

## Architecture

```
src/
├── client/                 Runs in the post's iframe
│   ├── splash.html/.ts     Inline feed view: title, community result, "Enter the Laboratory", "Tonight's words"
│   ├── game.html/.tsx      Expanded view: mounts the React game
│   ├── nightlog.html/.tsx  Expanded view opened from the splash: the game with tonight's words open
│   └── game/
│       ├── scene/          React Three Fiber scene: laboratory, machines, props, creature, hands, storm, player controller, the Night Log's 3D letter board
│       ├── ui/             HUD, panels, title and ending screens, touch controls
│       ├── state/          Zustand stores: game progress, settings and quality tiers, the Night Log board
│       ├── audio.ts        Procedural Web Audio: rain, hum, thunder, crackle, roar
│       ├── api.ts          Community results and the Night Log from the server
│       └── platform.ts     Touch detection, pointer lock inside Reddit's iframe
├── server/                 Devvit serverless backend (Hono)
│   ├── routes/api.ts       /api/init, /api/ending (Redis tally per post), /api/share, /api/night-log
│   ├── content/nightWords.ts  The Night Log's 60 nights of words (server only)
│   ├── core/nightLog.ts    Night Log puzzles, grading, figures and streaks
│   ├── core/post.ts        Creates the game post, and re-creates it if it was removed
│   └── routes/menu.ts, triggers.ts   Post creation from the subreddit menu, on install and on upgrade
└── shared/
    ├── api.ts              Request and response types
    └── logic/              Pure, deterministic game rules (unit tested), shared with the server
```

Stats are never accumulated; they are recomputed from the record of choices (`computeStats` in `src/shared/logic/rules.ts`). The ending is good only if body ≥ 60, neural ≥ 60, emotional ≥ 55 and trust ≥ 50. 

### Notes for the Reddit port

- Fonts are bundled with `@fontsource`, and the GLB models ship in `public/models/`, because the post iframe cannot load third-party resources.
- The client minifier keeps function and class names (`vite.config.ts`). Without that, post-processing renders a black screen.
- Pointer lock may be refused inside Reddit's iframe; the game then turns the view by plain mouse movement and screen-edge turning.
- Phones and tablets get on-screen controls and a compact HUD, and start on the Low quality tier.

## Credits

- Inspired by Mary Shelley, *Frankenstein; or, The Modern Prometheus* (1818).
- Creature model: ["Frankenstein S Monster"](https://sketchfab.com/3d-models/frankenstein-s-monster-0e8d66cb3d4b486b9172f320f70b520f) by [ennana](https://sketchfab.com/samierh49), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Textures re-encoded and resized.
- First-person hands: ["hands animation"](https://sketchfab.com/3d-models/hands-animation-9f63e924253b4179adb79b117a26d385) by [hugo colauto](https://sketchfab.com/hugocolauto), Sketchfab Standard licence. Reduced to one hand and two poses.
- Fonts: Cinzel, Cormorant Garamond and Inter, SIL Open Font License.
