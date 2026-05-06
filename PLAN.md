# Moederdag — Implementation Plan

> **Living document.** Update this when the plan changes. Check it before starting work.
> One-day build, browser-only (Chrome on macOS), no server, no build step. Pattern mirrors `~/src/botfathers`: Phaser 3 via CDN, vanilla JS on `window.MD` namespace, opens via `file://`.
>
> Status markers: `[ ]` not started · `[~]` in progress · `[x]` done.

## Source-of-truth contract

- **`STORYBOARD.md`** — design spec. One section per stage with stable IDs (e.g. `s0630-bed`).
- **`PLAN.md`** (this file) — milestones + tasks. Every task references a storyboard section by anchor: `[s0630-bed](STORYBOARD.md#s0630-bed--0630-bed-balans)`.
- If a stage is added/renamed in `STORYBOARD.md`, the corresponding task block here must be added/renamed too. There is no separate sync skill — keep them aligned manually.

## Model & thinking budget

Switch models with **`/model`** (mid-session picker, no restart). Toggle Opus 4.6 fast mode with **`/fast`**.

| When | Model | Thinking |
|---|---|---|
| Default for this build | **Sonnet 4.6** | off / low |
| M2.1 first engine design (BalanceEngine) | **Opus 4.7** | light |
| M2.2 SideScrollerEngine API shape | **Opus 4.7** | light |
| M4.3 slimste mens grid validation logic | **Opus 4.7** | light |
| Stuck debugging anything subtle (timing, physics, retry ramp) | **Opus 4.7** | light–medium |
| Everything else (scaffolding, reskins, dialog, assets, polish) | **Sonnet 4.6** | off |

Rule of thumb: **start on Sonnet, escalate to Opus only when stuck or designing a load-bearing API, then switch back**. Extended thinking burns tokens *and* time — for a deadline build, "try → see → iterate" beats upfront deliberation.

Subagents to lean on: `Plan` for one-shot engine-design questions, `Explore` for grepping botfathers for patterns to copy. Don't parallelise coder agents — this is sequential vertical-slice work.

---

## Target file structure

```
moederdag/
  index.html                 # entry — Phaser CDN + Tone.js CDN + script tags
  STORYBOARD.md              # design (this file's sibling)
  PLAN.md                    # this file
  README.md                  # how to run (open index.html in Chrome)
  assets/
    raw/                     # original photos (gitignored)
    characters/{sara,peter,madelief,toon}/*.png
    backgrounds/*.{jpg,png}
    ui/{font,icons,sfx}/*
  js/
    config.js                # window.MD namespace, constants
    main.js                  # Phaser config bootstrap + scene registry
    systems/
      AssetLoader.js         # preload manifests
      InputManager.js        # global keys (mute, pause, dev-skip, any-key-start)
      AudioManager.js        # Tone.js wrapper
      DevMenu.js             # ~ key → stage-skip overlay
      DayClock.js             # global clock HUD (06:30 → 21:00, ticks per stage)
      StatTracker.js         # counters consumed by stats screen
    ui/
      ComicTextBox.js        # speech-bubble component (character + line)
    engines/
      BalanceEngine.js       # bed, dinner
      SideScrollerEngine.js  # cycling, driving, driving-back
      JuggleEngine.js        # porridge, dressing, groceries, bedtime
      FillBarEngine.js       # emails, magazines
    stages/
      title.js
      s0630_bed.js
      s0700_porridge.js
      s0745_dressing.js
      s0810_cycling.js
      s0830_driving.js
      s0900_emails.js
      s1600_driving_back.js
      s1630_magazines.js
      s1700_groceries.js
      s1800_dinner.js
      s1830_bedtime.js
      s1930_workout.js
      s2100_slimste_mens.js
      stats.js
      prize_reveal.js
    data/
      dialog.js              # all comic-text content (editable without code changes)
      stages.js              # ordered stage list + per-stage config
```

---

## Cut order (if time runs out)

In this order, drop stages without rebuilding anything:

1. `s0745-dressing` — same engine as porridge.
2. `s1830-bedtime` — same engine as porridge.
3. `s1600-driving-back` — same engine as cycling/driving.

That keeps every unique mechanic represented.

---

## Milestone 1 — Foundation (target ≤ 1.5 h)

The skeleton: open `index.html`, see the title screen, hit any key, land in a placeholder bed scene, hit `~` to skip.

- [ ] **M1.1** `index.html` with Phaser 3 + Tone.js CDN, all `<script>` tags in correct order.
- [ ] **M1.2** `js/config.js` — `window.MD = { config, constants, state }`. Phaser config (1280×720, scale FIT, transparent body bg).
- [ ] **M1.3** `js/main.js` — boot Phaser, register scenes from `js/data/stages.js` ordered list.
- [ ] **M1.4** `js/systems/AssetLoader.js` — single asset manifest, preload in a `BootScene`.
- [ ] **M1.5** `js/systems/InputManager.js` — global key wiring: any-key-start (title only), `~` dev menu, `M` mute, `Esc` pause.
- [ ] **M1.6** `js/systems/AudioManager.js` — Tone.js wrapper with `play(name)` and a mute toggle.
- [ ] **M1.7** `js/systems/DayClock.js` — top-right HUD, advances by `stage.advanceMinutes` between stages, no real-time tick except in stages that need it (emails / magazines).
- [ ] **M1.8** `js/systems/DevMenu.js` — `~` opens a list of all stage IDs, click to jump.
- [ ] **M1.9** `js/systems/StatTracker.js` — simple counters (`bump('falls')`, `set('emailsRead', n)`).
- [ ] **M1.10** `js/ui/ComicTextBox.js` — render a Phaser-text speech bubble with character portrait at side.
- [ ] **M1.10b** `js/ui/StageIntro.js` — reusable cutscene player: time card, dialog sequence, optional sprite animation, goal card, "druk op een toets" prompt. All stages call this before gameplay.
- [ ] **M1.11** `js/data/dialog.js` — Dutch dialogue stubs from `STORYBOARD.md`, keyed by stage ID.
- [ ] **M1.12** Title scene → bed scene transition working with placeholder rectangles.

**Acceptance:** opening `index.html` shows title; any key → bed placeholder; `~` skips to any stage.

---

## Milestone 2 — Reusable engines proven (target ≤ 2.5 h)

Implement the four engines, each verified by one real stage.

- [ ] **M2.1** `engines/BalanceEngine.js` + [`s0630-bed`](STORYBOARD.md#s0630-bed--0630-bed-balans).
  - Engine accepts `{ duration, sabotageEvents, dialog, win, lose }`.
  - Bed-specific config wires Madelief + Toon push impulses.
  - Difficulty ramps down silently on retry.
- [ ] **M2.2** `engines/SideScrollerEngine.js` + [`s0810-cycling`](STORYBOARD.md#s0810-cycling--0810-naar-school-fietsen).
  - Engine accepts `{ duration, lanes, obstacles, checkpoints, passenger, dialog }`.
  - Cycling config: 3 lanes, mid-checkpoint drops Toon, end checkpoint drops Madelief.
- [ ] **M2.3** `engines/JuggleEngine.js` + [`s0700-porridge`](STORYBOARD.md#s0700-porridge--0700-pap-sap--koffie).
  - Engine accepts `{ tasks, sabotage, mood, dialog }`.
  - Porridge config: 3 tasks, sabotage on `J/T/P`.
- [ ] **M2.4** `engines/FillBarEngine.js` + [`s0900-emails`](STORYBOARD.md#s0900-emails--0900--1600-mailbox-marathon).
  - Engine accepts `{ items, fillKeys, nextKey, total, gameClock, dialog }`.
  - Emails config: 10 items, ticking clock 09:00→16:00 in 90 s.

**Acceptance:** four stages playable end-to-end with real (or placeholder) photos. Engines have no stage-specific code.

---

## Milestone 3 — Content fill (target ≤ 2.5 h)

Reskin engines for the remaining stages. Each is a `stages/*.js` file + a config object — no engine changes.

- [ ] **M3.1** [`s1800-dinner`](STORYBOARD.md#s1800-dinner--1800-avondeten-op-de-bank) — BalanceEngine reskin.
- [ ] **M3.2** [`s0830-driving`](STORYBOARD.md#s0830-driving--0830-auto-naar-werk) — SideScrollerEngine reskin (no checkpoint).
- [ ] **M3.3** [`s1600-driving-back`](STORYBOARD.md#s1600-driving-back--1600-auto-terug) — SideScrollerEngine reskin, mirrored. *(Cuttable.)*
- [ ] **M3.4** [`s1700-groceries`](STORYBOARD.md#s1700-groceries--1700-boodschappen-met-sabotage) — JuggleEngine reskin.
- [ ] **M3.5** [`s0745-dressing`](STORYBOARD.md#s0745-dressing--0745-aankleden--tanden--brood-optioneel) — JuggleEngine reskin. *(Cuttable.)*
- [ ] **M3.6** [`s1830-bedtime`](STORYBOARD.md#s1830-bedtime--1830-kinderen-naar-bed) — JuggleEngine reskin. *(Cuttable.)*
- [ ] **M3.7** [`s1630-magazines`](STORYBOARD.md#s1630-magazines--1630-de-volkskrant-magazine-stapel) — FillBarEngine reskin with growing-pile twist.

**Acceptance:** every reusable-engine stage playable in order via dev menu and via natural progression.

---

## Milestone 4 — Bespoke stages + finale (target ≤ 1.5 h)

- [ ] **M4.1** [`title`](STORYBOARD.md#title--title-screen) full implementation — bouncing flashing characters, blinking "press any key", chiptune loop.
- [ ] **M4.2** [`s1930-workout`](STORYBOARD.md#s1930-workout--1930-mom-in-balance) — bespoke rhythm-QTE.
- [ ] **M4.3** [`s2100-slimste-mens`](STORYBOARD.md#s2100-slimste-mens--2100-de-slimste-mens--eindronde) — 3×4 grid puzzle. Words from `data/dialog.js` (Peter fills in actual prize words).
- [ ] **M4.4** [`stats`](STORYBOARD.md#stats--stats-screen) — pull from `StatTracker`.
- [ ] **M4.5** [`prize-reveal`](STORYBOARD.md#prize-reveal--de-prijs) — animated category reveal, final message card.

**Acceptance:** full play-through from title to prize reveal, in order, no dev-skip.

---

## Milestone 5 — Asset integration + polish + delivery (target ≤ 1 h)

- [ ] **M5.1** Drop in real character cutouts (Peter to send when each stage needs it).
- [ ] **M5.2** Drop in real backgrounds.
- [ ] **M5.3** Skoda Rapid photo wired into driving stages.
- [ ] **M5.4** Volkskrant Magazine cover in magazines stage.
- [ ] **M5.5** Real prize text + photo wired into prize-reveal (Peter to send privately).
- [ ] **M5.6** Tone.js audio passes: title loop, *thud*, *plop*, *ding*, fanfare, UI clicks.
- [ ] **M5.7** Disable `~` dev menu in final build (one-line flag in `config.js`).
- [ ] **M5.8** localStorage save/resume (resume from current stage on reload).
- [ ] **M5.9** README.md with one line: "Open `index.html` in Chrome."
- [ ] **M5.10** Sara-test: full play-through on the actual Mac she'll use.
- [ ] **M5.11** Final tweak pass — only fixes Sara would notice; no scope creep.

**Acceptance:** final build runs cleanly from `file://`, dev menu off, every stage has real assets, prize reveal has the real prize.

---

## Things to ask Peter for, in roughly the order needed

| When | What |
|---|---|
| M1 | Prefered title text (currently "SUPER SARA — Een dag met mama") |
| M2 (bed) | Sara lying-down + sitting-up cutout, Peter snoring cutout, Madelief + Toon pushing cutouts, bedroom photo |
| M2 (cycling) | Sara-on-bike-with-Toon cutout, Madelief-on-bike cutout, bike-path photo, school + daycare facades |
| M2 (porridge) | Kitchen photo, Sara cooking cutout, Madelief at table, Toon climbing |
| M2 (emails) | Office desk photo, Sara typing cutout |
| M3 (dinner) | Bench/dinner-table photo, all four characters + Oma at table, Oma cutout (idle + leaning) |
| M3 (driving) | Skoda Rapid photo, Sara driving cutout |
| M3 (groceries) | Supermarket aisle photo, Sara with cart |
| M4 (workout) | Gym/mat photo, Sara workout cutout, optional trainer photo |
| M4 (slimste mens) | The 12 actual words + 3 category names (= the prize) |
| M5 | Prize text, prize photos / location / date |
