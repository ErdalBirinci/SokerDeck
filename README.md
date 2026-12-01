# SokerDeck

**A roguelike deckbuilder about riding the glucose waves of one long day.**

[**▶ Play in your browser**](https://erdalbirinci.github.io/SokerDeck/game.html) — no install, no build step, works offline once loaded.

[**Take the tour**](https://erdalbirinci.github.io/SokerDeck/) — the project landing page: the day, the cards, the enemies and the screens.

![SokerDeck title screen](screenshots/title.jpg)

---

## What it is

SokerDeck is a small, complete roguelike deckbuilder played in a single browser tab. You are one person with diabetes getting through an ordinary day: a morning jog, a donut at the office, a stressful meeting, a late-night pizza and finally a birthday cake buffet. Every wave is a turn-based card fight against carbohydrates, cortisol and your own insulin.

You build a deck, manage insulin as an energy resource, balance your blood sugar against **Hypo Risk**, and collect passive talents. One run takes about 10 minutes. Everything runs on vanilla JavaScript — no framework, no bundler, no network calls, no analytics.

The game is fictional. It is **not medical advice**.

---

## A day in seven stops

| Time  | Stop | Kind |
|-------|------|------|
| 06:40 | Daybreak Jog | Combat |
| 10:15 | 10 AM Donut | Combat |
| 13:00 | Stressful Meeting | Combat |
| 15:30 | Afternoon Break | Rest — heal, upgrade, or remove a card |
| 18:20 | Caramel Latte | Combat |
| 21:45 | Late-Night Fatty Pizza | Combat |
| 23:30 | Birthday Cake Buffet | Boss |

Keep your **Stability** above zero until morning. If it hits zero, the day ends there.

---

## The rules

- **Insulin is energy.** You refill to 3 at the start of every turn, and every card costs insulin. Unspent insulin does not carry over.
- **Draw 5, discard the rest.** Unplayed cards are shuffled back at end of turn.
- **Buffer** absorbs incoming damage and resets every turn — it is your block.
- **Read the telegraph.** The enemy shows its next move above its head. Play around the number, not the last hit.
- **Hypo Risk** punishes greedy boluses. At 3 stacks you take 6 damage and the stacks reset. `Glucose Tablets`, `Fruit Juice Shield` and `Hypo Guard` clear or prevent it.
- **Insulin Sensitivity** adds damage to every attack and stacks for the whole combat.
- **Keys:** `1`–`9` play cards, `E` ends the turn, `Esc` closes a dialog, `Enter` advances the first-battle tips.

### After each wave

Pick one of three cards to add to your deck, or skip for a small heal. After waves 2, 4 and 6 you also unlock a passive talent. The 15:30 rest stop offers a bigger choice: heal, upgrade a card, or remove one.

---

## Cards

24 cards across four rarities. You start with a 10-card deck: 4× Rapid-Acting Bolus, 3× 15-Minute Wait, 2× Fruit Juice Shield, 1× Basal Temp Reduction.

| Rarity | Cards |
|--------|-------|
| Starter | Rapid-Acting Bolus, 15-Minute Wait, Fruit Juice Shield, Basal Temp Reduction |
| Common | Correction Dose, Sugar-Free Swap, Dessert Refusal, Pre-Bolus, Walk It Off, Water Flush, Glucose Tablets |
| Uncommon | Stacked Bolus, Insulin Pump Burst, Slow-Release Insulin, Hypo Guard, Cinnamon Trick, Stress Relief, Sleep In, Double Check |
| Rare | Fasting Focus, Evening Walk, Ketone Flush, Continuous Monitor, Basal Bolus |

![Wave cleared — pick a card](screenshots/reward.jpg)

**Combos the game is built around**

- `15-Minute Wait` banks +5 damage for your next attack — line it up with `Rapid-Acting Bolus`.
- `Fruit Juice Shield` gives a big Buffer and wipes Hypo Risk in one card.
- `Basal Temp Reduction` is a Power: 1 less damage from everything, for the whole combat.
- `Cinnamon Trick` and `Correction Dose` stack Insulin Sensitivity, which then feeds `Fasting Focus`.

---

## Enemies

| Enemy | HP | Wave |
|-------|----|------|
| Daybreak Jog | 16 | Morning |
| 10 AM Donut | 22 | Office |
| Stressful Meeting | 28 | Cortisol |
| Caramel Latte | 32 | Afternoon |
| Late-Night Fatty Pizza | 42 | Night |
| Birthday Cake Buffet | 116 | Boss |

Every enemy follows a fixed, telegraphed pattern — a mix of attacks, multi-hits, block and strength buffs. Learning the pattern is the whole game.

![Battle screen](screenshots/battle-desktop.jpg)

---

## Talents

Nine passive talents, three offered after waves 2, 4 and 6:

`Insulin Sensitivity +1` · `Larger Bolus Supply` · `Thicker Baseline` · `Continuous Monitor` · `Hypo Tolerance` · `Dessert Resistance` · `Fast Metabolism` · `Bolus Mastery` · `Deep Sleep`

![Passive talents screen](screenshots/talents.jpg)

---

## Screenshots

| Mobile battle | Deck |
|---|---|
| ![Mobile battle screen](screenshots/battle-mobile.jpg) | ![Deck viewer](screenshots/deck.jpg) |

**First battle tutorial.** The first fight on a new device walks you through insulin, Buffer and the enemy telegraph with a spotlight ring, then never appears again.

![First battle tips](screenshots/first-battle-tips.jpg)

**Installable and offline.** The game is a PWA: add it to your home screen and it keeps working with no connection.

<img src="screenshots/offline-mobile.jpg" width="360" alt="Offline play on mobile">

---

## Install it as an app

- **iOS / iPadOS Safari:** Share → *Add to Home Screen*.
- **Android Chrome:** menu → *Install app* (or *Add to Home screen*).
- **Desktop Chrome / Edge:** install icon in the address bar.

Once installed it opens standalone, without browser chrome, and runs offline.

---

## Run it locally

There is no build step and no dependencies. Any static file server works:

```bash
python -m http.server 8000
# landing page: http://localhost:8000
# game:         http://localhost:8000/game.html
```

Opening `game.html` directly from disk also works, but the service worker and the install prompt need `http://localhost` or HTTPS.

---

## Tech notes

- `game.html` + `styles.css` + `game.js` — one page, one script, no framework.
- `index.html` + `landing.css` — a static project page with one small inline script for the header state and scroll reveals.
- 32 photographic card and enemy illustrations in `assets/`, plus a 10-card starter deck and emoji fallbacks if an image fails.
- PWA manifest (`manifest.webmanifest`) and generated icons in `icons/`.
- Service worker (`sw.js`) strategy:
  - **pages and code** (`/`, `game.js`, `styles.css`, `manifest.webmanifest`): network-first with a 3 s timeout, so a new deploy is picked up on the next load and the game still boots offline;
  - **images**: stale-while-revalidate;
  - one fixed cache bucket, so shipping a change needs no version bump.
- Progress is saved to `localStorage` (`sokerideck.run.v1`, `sokerideck.meta.v1`) — a run resumes on the same device, and `Continue Day` picks it up at the last wave.
- Fully responsive: the layout reflows to a two-column battlefield on phones, and every control is reachable with one thumb.

---

## Project structure

```
index.html              project landing page
landing.css             landing page styling
game.html               single-page game shell
styles.css              game styling
game.js                 game logic, cards, enemies, UI, service worker registration
manifest.webmanifest    PWA manifest (launches game.html)
sw.js                   offline / update strategy
assets/                 photographic art (cards, enemies, hero, player)
icons/                  PWA icons
screenshots/            images used in this README and the landing page
```

---

## Disclaimer

SokerDeck is a work of fiction made for fun. It is not a medical device, it does not model real glucose physiology, and nothing in it should be used to make treatment decisions.
