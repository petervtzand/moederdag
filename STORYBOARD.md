# Moederdag — Storyboard

> **Working title:** SUPER SARA — *Een dag met mama*
> Browser-only Mother's Day game gift for Sara. 11 mini-game stages framed as one chaotic day in her life, bookended by an arcade title screen and an end-of-day stats + prize reveal. Tone: funny, never punishing. Language: Dutch.

## Conventions used in this doc

Every stage section follows the same structure so it can be implemented directly:

- **ID** — stable string used in code (`stages/<id>.js`) and `PLAN.md`.
- **Engine** — which reusable engine drives it, or `bespoke`.
- **Synopsis** — one-sentence pitch.
- **Mechanics** — controls, timings, sabotage events.
- **Win / Lose** — exactly what triggers each, and what the lose state shows (always funny, instant retry).
- **Characters present** — who's on screen and where.
- **Dialogue stubs** — Dutch comic text-box lines, character → line. Edit freely; these are placeholders.
- **Assets needed** — photos, backgrounds, sounds.
- **Status** — `[ ]` not started · `[~]` in progress · `[x]` done.

Reusable engines (built once, reskinned per stage):

| Engine | Stages using it |
|---|---|
| `BalanceEngine` — survive 10 s while sabotage pushes you sideways | bed, dinner (+ Oma) |
| `SideScrollerEngine` — left-to-right travel, dodge obstacles, optional checkpoint to drop off a passenger | cycling, driving, driving-back |
| `JuggleEngine` — fixed task list + sabotage events; finish all tasks before timer runs out | porridge, dressing, groceries, bedtime |
| `FillBarEngine` — spam key to fill a bar, Enter for next item, finish N items before timer | emails, magazines |

Bespoke: title, workout (rhythm-QTE), slimste-mens (word grid), stats, prize-reveal.

## Stage intro system

Every stage (except title) opens with a short **StageIntro** cutscene before gameplay begins. The intro:

- Fades in from black over ~400 ms.
- Shows a **time card** in arcade font (e.g. `⏰ 06:30`) that slides in from the top.
- Plays a sequence of **comic text-box exchanges** between characters, each advancing on any key / click.
- Optionally shows a **simple animation** (character walking in, cycling off, etc.) using Phaser tweens on the cutout sprites.
- Ends with a **goal card**: one-line description of what Sara has to do, styled like a game objective (`🎯 Blijf 10 seconden in bed!`).
- Then a blinking `▸ DRUK OP EEN TOETS ◂` prompt. Any key starts the gameplay scene.

Implementation: a reusable `StageIntro` class in `js/ui/StageIntro.js`. Each stage scene calls `new StageIntro(this, config).play(() => this._startGameplay())`. The config object contains: `time`, `background`, `characters` (positions + animations), `dialog` (array of `{character, line}`), `goal`.

> Add `js/ui/StageIntro.js` as a task in **PLAN.md M1** (it's a UI primitive, not an engine).

Global controls (every stage):

- `~` — dev stage-skip menu (disabled in final build)
- `M` — mute/unmute
- `Esc` — pause

---

## title — Title screen

- **ID:** `title`
- **Engine:** bespoke
- **Synopsis:** Retro-arcade attract screen. Big flashing logo, all four characters bouncing/flashing across the screen, "PRESS ANY KEY TO START" blinking at the bottom. Any key drops into stage `s0630-bed`.

**Mechanics:**
- Background: dark CRT-style with subtle scanlines and a faint colour-cycle gradient.
- Title `SUPER SARA` in fat arcade font, with a `EEN DAG MET MAMA` subtitle. Title pulses scale 1.0 ↔ 1.05 every 600 ms and cycles hue every 200 ms.
- Four character cutouts (Sara, Peter, Madelief, Toon) bounce around the screen DVD-logo style at different speeds, flipping horizontally on wall bounce. Each flashes (alpha 1.0 ↔ 0.6) on a 300 ms cycle, offset so they're never all dim at once.
- Optional retro starfield or pixel-confetti behind everything.
- Footer: `▸ PRESS ANY KEY ◂` blinking at 2 Hz.
- Tiny credit line bottom-right: `© Pap, voor Sara — Moederdag 2026`.
- Background music: chiptune loop (Tone.js).

**Win:** any key or mouse click → fade to bed stage.
**Lose:** N/A.

**Characters present:** all four bouncing.

**Dialogue stubs:** none — title only.

**Assets needed:**
- All four character cutouts (any pose, ideally idle/excited).
- Arcade font (web font or pixel font like "Press Start 2P" via CDN).
- Chiptune title loop.

**Status:** `[ ]`

---

## s0630-bed — 06:30 Bed-balans

- **ID:** `s0630-bed`
- **Engine:** `BalanceEngine`
- **Synopsis:** Sara is asleep on the left of the bed, Peter on her left. Madelief joins from the right, then Toon — both want the right spot. Their pushing rocks the bed; Sara has to stay on it for 10 seconds.

**Intro cutscene:**
- Time card: `⏰ 06:30`
- Sara and Peter asleep in bed (snoring SFX).
- Madelief tiptoes in: *"Mama… mama… MAMA."*
- Sara: *"Hmm…?"*
- Toon stomps in behind Madelief: *"MAMA WAKKER!"*
- Goal card: `🎯 Blijf 10 seconden in bed!`

**Mechanics:**
- Side-view bed. Sara has a horizontal position `x ∈ [-1, +1]`, starts at `0`. Peter is a static obstacle on the far left (game-over on left edge too).
- Sabotage events (push impulses on Sara's `x`):
  - `t=2s` Madelief enters from right and shoves left: impulse −0.15 every 800 ms.
  - `t=5s` Toon also enters: adds another impulse −0.12 every 700 ms, slightly offset.
  - `t=8s` they fight each other: random ±0.2 jitter.
- Player counters with `←` / `→` (small corrective impulses, max ±0.08 per press).
- Bed edges at `x = ±1`. Drift physics: small auto-centring force (0.02 per frame) so it's not impossible.

**Win:** survive 10 s without `|x| ≥ 1`. Cutscene: Sara sits up dramatically, says one line, fade to next stage.
**Lose:** if `|x| ≥ 1` Sara falls out (slapstick *thud* sound + photo with hands-up pose). Toast `"Toon trapt je het bed uit — opnieuw!"`. Auto-retry after 1.5 s, with sabotage 10 % weaker each retry (silent ramp-down).

**Characters present:** Sara (centre, lying), Peter (far left, snoring), Madelief (enters right), Toon (enters right behind Madelief).

**Dialogue stubs:**
- Madelief: *"Mama ik wil naast jou!"*
- Toon: *"NEE IK!"*
- Madelief: *"Toon ga weg!"*
- Sara (win): *"Het is pas half zeven…"*
- Peter (snore SFX, no line)

**Assets needed:**
- Bed background (top-down or 3/4 view).
- Sara lying-down + sitting-up cutout.
- Peter sleeping cutout (snore optional).
- Madelief + Toon "pushing" cutouts.
- *Thud* SFX.

**Status:** `[ ]`

---

## s0700-porridge — 07:00 Pap, sap & koffie

- **ID:** `s0700-porridge`
- **Engine:** `JuggleEngine`
- **Synopsis:** Sara has to make porridge, pour juice, and brew coffee while keeping the kids from wrecking the kitchen.

**Intro cutscene:**
- Time card: `⏰ 07:00`
- Sara shuffles into the kitchen, eyes half-closed, hair still messy.
- Sara: *"Eerst koffie."*
- Madelief: *"Mama ik wil yoghurt, pap met honing, een ei én sinaasappelsap."*
- Toon: *"PAP! PAP! PAP!"*
- Sara stares into the middle distance.
- Goal card: `🎯 Maak het ontbijt zonder ongelukken!`

**Mechanics:**
- Three task icons in the top bar: 🥣 Pap · 🧃 Sap · ☕ Koffie. Each requires 3 clicks (stir / pour / serve) to complete.
- Sabotage events (interrupt — ignore them and they get worse):
  - Madelief tips over the juice → tap `J` quickly to catch it (3 s window).
  - Toon climbs the counter → tap `T` to lift him down.
  - Pap boils over → tap `P` to lower the heat.
- Random sabotage every 4–6 s.
- Sara has a `mood` bar that drains when sabotage is ignored. If `mood = 0` you fail.

**Win:** all three tasks completed before mood empties. ~60 s typical run.
**Lose:** mood empties → cutscene of Sara holding burnt pan with kids covered in juice. Toast `"Tweede kop koffie nodig — opnieuw."` Retry.

**Characters present:** Sara (kitchen counter), Madelief (table), Toon (climbing).

**Dialogue stubs:**
- Madelief: *"Ik wil GEEN pap, ik wil yoghurt!"*
- Toon: *"Sap! Sap! SAP!"*
- Sara: *"Eerst eten, dan praten."*

**Assets needed:**
- Kitchen background.
- Sara cooking cutout.
- Madelief sitting + spilling cutout.
- Toon climbing cutout.
- Icons for pap / sap / koffie.

**Status:** `[ ]`

---

## s0745-dressing — 07:45 Aankleden + tanden + brood (optioneel)

- **ID:** `s0745-dressing`
- **Engine:** `JuggleEngine` (reskin of porridge)
- **Synopsis:** Dress Madelief, dress Toon, brush both kids' teeth, smear a sandwich for Madelief — while they sabotage everything.

**Intro cutscene:**
- Time card: `⏰ 07:45`
- Sara: *"Madelief, aankleden. Nu."*
- Madelief (in pyjama, arms crossed): *"Welke jurk?"*
- Sara: *"Doet er niet toe, we gaan al over—"*
- Toon runs past completely naked: *"BLOOT!"*
- Goal card: `🎯 Iedereen aangekleed voor 08:10!`

**Mechanics:**
- Tasks: 👕 Madelief aankleden · 👖 Toon aankleden · 🪥 Tanden poetsen (×2) · 🥪 Brood smeren.
- Sabotage:
  - Madelief: *"Niet die trui!"* — task resets unless you press `M` to negotiate.
  - Toon: runs away pantsless — press `T` within 3 s to catch.
  - Toothpaste blob lands on shirt — press `Z` to wipe.
- Same `mood` bar as porridge.

**Cuttable:** if time runs short during build, this is the first stage to drop. Same engine as porridge so it adds little new gameplay.

**Win:** all tasks done with mood > 0.
**Lose:** mood empties → toast `"Madelief gaat in pyjama naar school. Opnieuw."`

**Characters present:** Sara, Madelief, Toon.

**Dialogue stubs:**
- Madelief: *"NEE die rok kriebelt!"*
- Toon: *"BLOOT!"*
- Sara: *"Madelief, alsjeblieft, het is kwart voor acht."*

**Assets needed:** hallway / living-room background, pyjama + outfit cutouts (or just reuse character cutouts with prop overlay).

**Status:** `[ ]`

---

## s0810-cycling — 08:10 Naar school fietsen

- **ID:** `s0810-cycling`
- **Engine:** `SideScrollerEngine`
- **Synopsis:** Sara cycles from home (left) to school (right). Drop off Toon at daycare (midpoint), then Madelief at school (right edge). Madelief rides her own bike alongside; Toon rides on Sara's child seat.

**Intro cutscene:**
- Time card: `⏰ 08:10`
- Sara loads Toon onto the bike seat. Toon: *"SNEEEEL!"*
- Madelief wobbles up on her own bike: *"Mama kijk, ik kan sturen met mijn ogen dicht!"*
- Sara: *"Dat doe je NIET."*
- Peter waves from the doorstep with a cup of coffee. Sara looks at it longingly.
- Peter: *"Succes!"* ☕
- Goal card: `🎯 Breng de kids naar school — zonder ongelukken!`

**Mechanics:**
- Auto-scroll background. Sara's bike has 3 vertical lanes.
- `↑` / `↓` switch lane.
- Obstacles: pedestrians, cars, fellow cyclists, a wandering dog. Hitting one pushes Sara back ~15 % of the screen and shakes the bike (no game over).
- Madelief rides next to Sara — same lane unless you hold `Shift` to nudge her into a different one (rarely needed).
- Daycare checkpoint at 50 %: passing it auto-drops Toon (sprite removes from back seat with a *bye* SFX).
- School checkpoint at 100 %: Madelief peels off with a wave.

**Win:** reach the school checkpoint within 60 s (generous).
**Lose:** timer runs out → toast `"Te laat! Juf kijkt boos. Opnieuw."` Retry.

**Characters present:** Sara (bike), Toon (back seat, until midpoint), Madelief (own bike).

**Dialogue stubs:**
- Madelief (mid-ride): *"Mama kijk, geen handen!"*
- Sara: *"Madelief! HANDEN!"*
- Toon (post-drop): *"Doei mama!"*

**Assets needed:**
- Bike-path background (parallax: houses, trees, sky).
- Sara on bike + Toon-on-back combined cutout (and Sara-alone after drop).
- Madelief on bike cutout.
- Obstacle sprites (pedestrian, car, dog, cyclist).
- Daycare + school facade.

**Status:** `[ ]`

---

## s0830-driving — 08:30 Auto naar werk

- **ID:** `s0830-driving`
- **Engine:** `SideScrollerEngine` (reskin of cycling, no checkpoint)
- **Synopsis:** Sara drives the Skoda Rapid from Alkmaar to Velserbroek. Avoid traffic, get to work in time.

**Intro cutscene:**
- Time card: `⏰ 08:30`
- Sara sits in the Skoda, finally alone. Silence. She takes a breath.
- Sara: *"…stilte."*
- Beat.
- Sara: *"Heerlijk."*
- Radio jingle plays (SFX). Traffic report: *"…en op de A9 staat het vast ter hoogte van—"*
- Sara: *"Nee."*
- Goal card: `🎯 Rij van Alkmaar naar Velserbroek!`

**Mechanics:**
- Same engine as cycling but faster scroll, no passenger drop-off, single goal at right edge.
- Obstacles: trucks, slow cars, cyclists (revenge!), a tractor.
- 3 lanes, same `↑` / `↓` controls.

**Win:** reach Velserbroek within 75 s.
**Lose:** timer runs out → toast `"File op de A9 — opnieuw."`

**Characters present:** Sara (driving the Skoda).

**Dialogue stubs:**
- Sara (mid-drive): *"Waarom rijdt iedereen op de linkerbaan."*
- Sara (win): *"Eindelijk."*

**Assets needed:**
- Skoda Rapid cutout (Peter has the photo).
- Highway background (parallax).
- Traffic sprites.
- Velserbroek office building.

**Status:** `[ ]`

---

## s0900-emails — 09:00–16:00 Mailbox-marathon

- **ID:** `s0900-emails`
- **Engine:** `FillBarEngine`
- **Synopsis:** Sara has 7 in-game hours (clock ticks fast) to read 10 emails. Spam `Space` to read each, `Enter` for the next.

**Intro cutscene:**
- Time card: `⏰ 09:00`
- Sara opens her laptop. The inbox counter reads: **47 ongelezen**.
- Sara: *"..."*
- Colleague pops head round the door: *"Sara, heb je mijn mail al gelezen?"*
- Sara (through gritted teeth): *"Ik ga er meteen mee beginnen."*
- Inbox counter ticks up to **48**.
- Goal card: `🎯 Lees 10 mails voor 16:00!`

**Mechanics:**
- Email panel shows subject + first line of email body.
- Reading bar fills 100 % in ~25 spacebar presses.
- On full bar, the email body fully renders (animated reveal). Enter to dismiss.
- Day-clock (top-right) ticks from 09:00 → 16:00 in 90 real seconds.
- Inbox counter shows `read / 10`.
- Optional spice: every 3rd email is absurd (e.g., `"Re: Re: Re: Verjaardag Bart van de buren"`).

**Win:** 10 emails read before the clock hits 16:00.
**Lose:** clock hits 16:00 with fewer than 10 read → toast `"Inbox-explosie. Opnieuw."`

**Characters present:** Sara at desk (static).

**Dialogue stubs (subject lines):**
- *"BELANGRIJK: lunchcommissie input gevraagd"*
- *"Re: Re: Re: Re: planning Q3"*
- *"Welkom bij onze nieuwsbrief"* (×3)
- *"Verjaardag Bart — taart of niet?"*

**Assets needed:**
- Office desk / monitor background.
- Sara typing cutout.
- Inbox UI mock (rectangle, list, etc — generated, no asset needed).

**Status:** `[ ]`

---

## s1600-driving-back — 16:00 Auto terug

- **ID:** `s1600-driving-back`
- **Engine:** `SideScrollerEngine` (cycling/driving reskin, mirrored)
- **Synopsis:** Reverse commute, slightly different traffic. Could be a 30-second sprint to keep tempo.

**Intro cutscene:**
- Time card: `⏰ 16:00`
- Sara packs her bag. Phone buzzes: message from Peter. *"Hoe laat ben je thuis?"*
- Sara types back: *"16:30 als het meezit"*
- Immediately: three messages from Madelief's school number. *"Mevrouw…"*
- Sara: *"Rijden."*
- Goal card: `🎯 Rij naar huis!`

**Mechanics:** identical to `s0830-driving`, shorter (45 s).

**Win:** reach Alkmaar within 45 s.
**Lose:** *"Spitsfile bij Beverwijk."*

**Characters present:** Sara (Skoda).

**Dialogue stubs:** Sara: *"Eindelijk naar huis."*

**Assets needed:** reuse `s0830-driving` assets, mirror the parallax.

**Status:** `[ ]`

---

## s1630-magazines — 16:30 De Volkskrant Magazine-stapel

- **ID:** `s1630-magazines`
- **Engine:** `FillBarEngine` (reskin of emails)
- **Synopsis:** Sara wants to catch up on her magazine pile. There are 5 to start, including one from a year ago. Every 1.5–2.5 magazines read, a new one lands on the pile. Has to clear them in 30 in-game minutes (~60 real s).

**Intro cutscene:**
- Time card: `⏰ 16:30`
- Sara walks in, spots the magazine stack on the table. Eyes light up.
- Sara: *"Nu even voor mezelf."*
- She sits down with a cup of tea. Bliss.
- Pan to the stack. The top magazine is from April 2025.
- Sara (less certain): *"...even bijwerken dan."*
- Goal card: `🎯 Lees de stapel leeg voor 17:00!`

**Mechanics:**
- Same fill-bar mechanic: spam `Space` to read, `Enter` for next.
- Pile counter on the side; new magazine drops with a satisfying *plop* every 1.5–2.5 reads.
- Goal: pile empty.
- Difficulty knob: drop probability — start gentle, ramp slightly. Tune to "doable but a little hard".

**Win:** pile empty before clock hits 17:00.
**Lose:** clock runs out → toast `"De stapel wint. Opnieuw."`

**Characters present:** Sara (couch).

**Dialogue stubs:**
- Sara: *"Deze van vorig jaar lees ik écht nog een keer."*
- *Plop SFX as new magazine arrives.*

**Assets needed:**
- Couch background.
- Volkskrant Magazine cover (use a real-ish cover or stylised).
- Sara reading cutout.
- *Plop* SFX.

**Status:** `[ ]`

---

## s1700-groceries — 17:00 Boodschappen met sabotage

- **ID:** `s1700-groceries`
- **Engine:** `JuggleEngine` (porridge reskin)
- **Synopsis:** Multiple-choice juggle: get the items + keep both kids in the cart. Items: komkommer, sojamelk, brood, bananen.

**Intro cutscene:**
- Time card: `⏰ 17:00`
- Sara holds up a shopping list. Peter's handwriting: *komkommer, sojamelk, brood, bananen*.
- Madelief is already IN the cart before they reach the door.
- Toon grabs a banana from a display stand at the entrance and takes a bite.
- Sara: *"TOON."*
- Toon (innocent face, banana in mouth): *"Mm?"*
- Goal card: `🎯 Haal alle boodschappen — en houd de kids bij je!`

**Mechanics:**
- Task icons: 🥒 Komkommer · 🥛 Sojamelk · 🍞 Brood · 🍌 Bananen · 👧 Madelief · 👦 Toon.
- Items take 1 click each (find aisle).
- Kids drift away or jump out of the cart on a timer; `M` returns Madelief, `T` returns Toon.
- Toon also occasionally eats a banana → re-grab bananas.
- Madelief runs to the gaming machine — single-shot mini-event (3 s to catch).

**Win:** finish list with both kids in the cart.
**Lose:** kid escapes for >10 s → toast `"Toon zit nu in het schap met de chips. Opnieuw."`

**Characters present:** Sara (cart), Madelief (variable), Toon (cart or roaming).

**Dialogue stubs:**
- Toon: *"Banaaaaaan!"*
- Madelief: *"Mama mag ik dit?"* (×N)
- Sara: *"Niet rennen!"*

**Assets needed:**
- Supermarket aisle background.
- Sara with shopping cart cutout (kids in cart variant).
- Item icons.

**Status:** `[ ]`

---

## s1800-dinner — 18:00 Avondeten op de bank

**Intro cutscene:**
- Time card: `⏰ 18:00`
- Everyone sits down. Sara has a plate. Looks good.
- Doorbell rings. Oma appears in the doorway with a Tupperware container.
- Oma: *"Ik kom even gezellig eten! Ik heb ook soep meegenomen!"*
- Sara looks at the bench. Not enough space. Oma is already sitting down.
- Madelief: *"OMA!"* (launches herself across the bench)
- Goal card: `🎯 Blijf 10 seconden op de bank zitten!`

## s1800-dinner — 18:00 Avondeten op de bank

- **ID:** `s1800-dinner`
- **Engine:** `BalanceEngine` (bed reskin)
- **Synopsis:** Eat dinner on the bench/couch. Both kids want to sit *next to mama* and push her off. Survive 10 s. Oma arrives mid-game as a bonus complication.

**Mechanics:** identical to bed (left/right impulses), but bench instead of bed, and Peter is anchored on the right.

- `t=0s` Intro cutscene: Oma arrives at the door. *"Ik kom even gezellig eten!"* She squeezes onto the bench next to Sara, adding an extra push impulse toward the left.
- `t=2s` Madelief + Toon push from the right as usual.
- `t=5s` Oma sabotage event — she shouts something across the table, mishears Sara's response, and leans over to ask again: extra leftward impulse + a 2 s window to press `O` to patiently repeat yourself. If ignored: slightly bigger nudge.
- `t=8s` Oma offers a second helping and leans across Sara's plate — big one-off impulse.
- Difficulty ramps down silently on each retry.

**Win:** survive 10 s. Sara: *"Lekker gegeten."* Oma: *"WAT ZEI JE?"*
**Lose:** falls off bench → plate crash SFX, toast `"Bord op de grond. Opnieuw."`

**Characters present:** Sara (centre), Peter (right, anchored), Madelief + Toon (right, pushing), Oma (left of Sara, also pushing but lovingly).

**Dialogue stubs:**
- Oma (intro): *"Ik kom even gezellig eten!"*
- Madelief: *"IK zit naast mama!"*
- Toon: *"NEE IK!"*
- Oma (sabotage): *"WAT ZEI JE LIEVERD?"*
- Oma (second helping): *"Nog een schepje? Je ziet zo mager!"*
- Sara: *"Ik wil gewoon… eten."*
- Sara (win): *"Lekker gegeten."*
- Oma (win): *"WAT ZEI JE?"*

**Assets needed:** dining-bench background, plate of food prop, Oma cutout (idle + leaning), all other characters at bench.

**Status:** `[ ]`

---

## s1830-bedtime — 18:30 Kinderen naar bed

- **ID:** `s1830-bedtime`
- **Engine:** `JuggleEngine` (reskin)
- **Synopsis:** Get both kids in bed: pyjamas, teeth, story, lights out — while they protest, escape, demand water. Peter is conspicuously absent.

**Intro cutscene:**
- Time card: `⏰ 18:30`
- Sara finishes dinner. Looks around. No Peter.
- Sara: *"Peter?"*
- Silence. Then: the sound of a bicycle bell from outside. 🔔
- Sara walks to the window. Peter cycles past in full cycling kit, gives a cheerful wave.
- Peter (on bike, disappearing): *"Succes liever!"* 🚴
- Sara stares out the window.
- Madelief: *"Mama, ik wil NIET naar bed."*
- Toon: *"NIET BED!"*
- Sara turns back to the room. Deep breath.
- Goal card: `🎯 Breng de kids naar bed — op eigen kracht!`

**Mechanics:**
- Tasks: 🩱 Pyjama × 2 · 🪥 Tanden × 2 · 📖 Voorlezen · 💡 Licht uit.
- Sabotage:
  - "WATER!" — press `W` to fetch water.
  - "Nog 1 verhaaltje!" — press `V` to negotiate.
  - Toon escapes — press `T` to put back.

**Win:** all done.
**Lose:** mood empties → *"Ze slapen niet. Opnieuw."*

**Cuttable:** second-to-cut after dressing. Same engine.

**Characters present:** Sara, Madelief, Toon (bedroom).

**Dialogue stubs:**
- Madelief: *"Maaaaama één verhaaltje nog!"*
- Toon: *"WATER!"*

**Assets needed:** bedroom background, pyjama cutouts.

**Status:** `[ ]`

---

## s1930-workout — 19:30 Mom-in-Balance

**Intro cutscene:**
- Time card: `⏰ 19:30`
- Sara rolls out a yoga mat. Phone propped against the wall showing Mom-in-Balance app.
- Trainer on screen (big smile): *"Hallo Sara! Klaar voor je work-out?"*
- Sara (in workout clothes, not fully convinced): *"...ja."*
- Trainer: *"We beginnen met burpees!"*
- Sara: *"Ik dacht dat we rustig zouden beginnen."*
- Trainer (still beaming): *"Dit IS rustig!"*
- Goal card: `🎯 10 burpees · 10 push-ups · 10 sit-ups — in de goede volgorde!`

- **ID:** `s1930-workout`
- **Engine:** bespoke (rhythm-QTE)
- **Synopsis:** A trainer barks `A` (burpees) / `B` (push-ups) / `C` (sit-ups). Sara has to hit the right key fast. 10 of each. Wrong key reduces that category's count.

**Mechanics:**
- Big letter prompt (`A` / `B` / `C`) appears every 1.0–1.5 s with audio cue.
- Correct key within 800 ms → counter ++.
- Wrong key → that category counter --, capped at 0.
- Three counters visible: `A 0/10` `B 0/10` `C 0/10`.

**Win:** all three counters reach 10 within 90 s.
**Lose:** timer ends → toast `"Trainer is teleurgesteld. Opnieuw."` (with playful judgey-coach photo if available).

**Characters present:** Sara (workout outfit), trainer (avatar or just speech bubble).

**Dialogue stubs:**
- Trainer: *"BURPEES!"* / *"PUSH UPS!"* / *"SIT UPS!"* (depending on cue).
- Sara: *"Ik kan niet meeeer."*

**Assets needed:** gym mat background, Sara workout cutout, trainer voice or written prompt.

**Status:** `[ ]`

---

## s2100-slimste-mens — 21:00 De Slimste Mens — eindronde

**Intro cutscene:**
- Time card: `⏰ 21:00`
- Sara collapses onto the couch next to Peter (who has clearly been home for a while, relaxed with a cup of tea).
- Sara: *"Hoe was je fietsritje?"*
- Peter (oblivious): *"Heerlijk! En jij?"*
- Sara stares at him for three full seconds.
- TV turns on. De Slimste Mens theme plays.
- Peter: *"O kijk, de finale!"*
- Goal card: `🎯 Vind de drie categorieën — de prijs staat erin!`



- **ID:** `s2100-slimste-mens`
- **Engine:** bespoke (word-grid puzzle)
- **Synopsis:** A 3×4 grid of 12 words. Three hidden categories of 4 words each. Find all three. The category names *are the prize*.

**Mechanics:**
- 3×4 tile grid, each tile is one word.
- Click a tile to mark/unmark.
- When 4 tiles are selected, click "Bevestig" (or press Enter) to check.
  - Correct → those 4 lock as a category, reveal the category name with a *ding* + photo flash.
  - Wrong → tiles flash red, deselect, no penalty (it's a gift).
- After 3 categories revealed, full reveal animation begins → transitions to `prize-reveal`.

**Win:** find all three categories.
**Lose:** N/A (no penalty — but unlimited tries means it's always solvable).

**Categories (placeholder — Peter to confirm):**
- **Tandem-rit** — 4 words associated with a tandem (e.g. *fiets, twee, sturen, achterop*).
- **IJs** — 4 words associated with ice cream (e.g. *kegel, vanille, smelten, hoorntje*).
- **Picknick** — 4 words associated with a picnic (e.g. *kleed, mand, gras, brood*).

> ✅ **Peter to fill** the actual 12 words and category names. The category names = the day's prize.

**Characters present:** Sara + Peter on couch (static, watching), small "TV" frame around the grid.

**Dialogue stubs:**
- Peter: *"Volgens mij heb ik het."*
- Sara (on each correct): *"Hè!"*

**Assets needed:** couch background, Sara + Peter watching cutout, TV frame, *ding* SFX.

**Status:** `[ ]`

---

## stats — Stats screen

- **ID:** `stats`
- **Engine:** bespoke
- **Synopsis:** End-of-day summary screen with funny stats, pre-prize reveal.

**Mechanics:**
- Counters tracked across the run, displayed as a list with little icons:
  - Emails gelezen
  - Magazines gelezen
  - Keren uit bed gevallen
  - Keren van de bank gevallen
  - Banaan gered van Toon
  - Verkeerde toets bij workout
  - Boodschappen gehaald
  - Files getrotseerd
  - Totaal aantal *"MAMA!"*'s gehoord (joke counter — increments off-screen at random)
- Big button "GA DOOR ➜" to reveal the prize.

**Status:** `[ ]`

---

## prize-reveal — De prijs

- **ID:** `prize-reveal`
- **Engine:** bespoke
- **Synopsis:** Animated reveal of the actual gift. Combines the three Slimste Mens categories: Tandem rit + IJs + Picknick.

**Mechanics:**
- Slow reveal: each category name flies in from off-screen, then a photo/illustration of the planned outing fades in behind it.
- Final card: *"Lieve Sara, fijne moederdag. Liefs van Pap, Madelief & Toon."* with a date / location placeholder Peter will fill privately.
- Optional: confetti and a triumphant chiptune fanfare.

**Status:** `[ ]`

> ✅ **Peter to provide** the actual prize text + any photos (tickets, location, date). Kept entirely offline; never uploaded.

---

## Asset checklist (consolidated)

Copy this into `assets/README.md` once shooting / cutting begins.

**Characters** (cutout PNGs, transparent bg, 2–3 poses each):

- Sara — idle, hands-up/excited, sad/tired (+ on-bike, in-Skoda, workout outfit).
- Peter — idle, snoring, on couch.
- Madelief — idle, excited, pushing, on her own bike.
- Toon — idle, climbing, pushing, in bike-seat.
- Oma — idle, leaning-over (dinner sabotage). Peter has photos.

**Backgrounds:**

- Bedroom (bed view) · Kitchen · Living room (hallway/dressing) · Bike-path parallax · Daycare facade · School facade · Highway parallax · Skoda interior · Office desk · Couch (magazines + slimste mens) · Supermarket aisle · Dinner bench · Kids' bedroom · Gym mat.

**UI / props:** Skoda Rapid photo · Volkskrant Magazine cover · grocery item icons · workout letter prompts · TV frame for slimste mens · arcade font (e.g. Press Start 2P).

**SFX (Tone.js or short MP3s):** title chiptune loop, *thud*, *plop*, *ding*, fanfare, generic UI clicks, mute toggle.
