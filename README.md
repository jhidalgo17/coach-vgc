<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center"><img src="assets/en/banner.png" alt="Coach VGC: team preview coach for Pokémon Champions and Showdown" width="100%"></p>

<p align="center">
  <a href="https://jhidalgo17.github.io/coach-vgc/"><img alt="Open the app" src="https://img.shields.io/badge/Open%20the%20app-ec6a47?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
  <a href="https://github.com/jhidalgo17/coach-vgc/actions/workflows/test.yml"><img alt="Tests" src="https://github.com/jhidalgo17/coach-vgc/actions/workflows/test.yml/badge.svg" height="28"></a>
  <a href="https://github.com/jhidalgo17/coach-vgc/actions/workflows/update.yml"><img alt="Meta data" src="https://github.com/jhidalgo17/coach-vgc/actions/workflows/update.yml/badge.svg" height="28"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-2b2f38?style=for-the-badge"></a>
</p>

<p align="center">
  <a href="https://jhidalgo17.github.io/coach-vgc/"><b>Open the app</b></a> ·
  <a href="https://jhidalgo17.github.io/coach-vgc/instalar.html"><b>Put it on Showdown (one click, free)</b></a> ·
  <a href="#-install-it-on-your-phone">Install on your phone</a> ·
  <a href="https://github.com/jhidalgo17/coach-vgc/issues/new?template=fallo.yml">Report a bug</a> ·
  <a href="https://github.com/jhidalgo17/coach-vgc/issues/new?template=idea.yml">Suggest an idea</a>
</p>

**Coach VGC** helps you prepare Pokémon VGC games in **Pokémon Champions** and **Pokémon Showdown**, always on the current regulation. Add your opponent's six and it tells you **which four to bring and how to lead**, with the reasons. It also has an exact Champions **damage calculator**, the **real teams** doing well in recent tournaments, and a **replay analyser** that points out mistakes turn by turn.

It's free, works on any phone or computer, needs no account and keeps working offline once installed.

> [!NOTE]
> Fan-made and non-profit. The turn-by-turn helper is for practice: tournaments (in person or online) don't allow outside assistance during a game.

---

## ✨ What it does

<table>
<tr>
<td width="50%" valign="top">

### 📊 Your stats
In Review → Stats: win rate with open and closed team sheets, streak, ELO, your most played and best leads, good and bad matchups by opponent Pokémon, the players you meet most, your most used fours and Bo3 by sets (sets won, how often you win G1, close after winning it and come back after losing it). Filter by result, format, team sheets, your lead, an opponent Pokémon or minimum ELO, or by tapping any row. All free and in your browser.

Also: **import all your Showdown games at once** with your username (Replays → “Import my replays”), each one analysed; **sessions** (games less than 2 hours apart) and **your teams** as filters; **notes** and the replay link on every game in the log, and **CSV export** for Excel or Google Sheets.

### 📝 Game sheet and points optimiser
In Prepare → Game sheet: your full team and a plan for each opponent (the meta's top 8 teams, the ones you face most or the ones you save), with the lead and back two the coach suggests, why, your record against similar teams and your notes. Print it, save it as PDF or copy it as text. In My team, “Optimise points” finds the fewest points to outspeed an opponent, survive its attack or secure a KO, and applies them.

### 🎮 The game helper
On the public site the helper records the game (on Showdown it does it by itself) and analyses it when it ends; turn-by-turn advice is in the private version.

Add the opponent's six and a full-screen helper opens. **Step 1:** which four to bring and who leads, with the two or three reasons that matter. **Step 2, every turn:** tap who's on the field and roughly how much HP they have, and it tells you what to do with each of your two Pokémon, using the real damage calc, the speed order and the mechanics (Psychic Terrain blocking priority, Tailwind, Trick Room, Protect when you're about to be knocked out…). **Step 3:** win or loss, straight to your log.

It reasons like a strong player, not just a calculator: it says whether you're ahead or behind (play safe or take the risk), names your win condition and their biggest threat, predicts what the opponent will most likely do (Fake Out, Protect, Tailwind…), prefers the play they can't punish, marks reads as reads, avoids double Protect when behind and suggests switching to a teammate that takes the hit better. It also thinks about what they have in the back: a weather setter that undoes yours (Pelipper against your sun), Intimidate or the Tatsugiri + Dondozo combo. Live, it counts stat stages (Stamina, Commander, Snarl…) and Focus Sash.

**Tap the move each Pokémon used** and the helper learns from the game: it updates what to expect from each opponent with their real moves, knows a repeat Protect is unlikely and that a Choice Scarf, Band or Specs user stays locked into the same attack. When a Showdown game ends, paste the replay link: it shows the turns where you played differently from its advice and whether it cost you.

With **Just log** it's the same flow without advice, to record your games quickly.

</td>
<td width="50%"><img src="assets/en/play2.webp" alt="Turn-by-turn advice" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="assets/en/play1.webp" alt="What to bring" width="100%"></td>
<td width="50%" valign="top">

### 🧠 Team preview coach
Tap or search the opponent's six, or **paste their open team sheet**. You get the **three best plans** (four Pokémon + lead), each with its reasons: answers to Trick Room, Tailwind, Psychic Terrain, Intimidate, weather wars, Commander…

</td>
</td>
</tr>
<tr>
<td width="50%"><img src="assets/en/matrix.webp" alt="One-on-one matchups" width="100%"></td>
<td width="50%" valign="top">

### ⚔️ One-on-one matchups and table rules
A grid shows who beats whom (○ you win · – it depends · ✕ it wins). Tap a cell to open it in the calculator. **Table rules** remind you what their sheet can do: redirection, Wide Guard, Prankster, Sucker Punch…

<img src="assets/en/rules.webp" alt="Table rules" width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🧮 Exact Champions damage calculator
The [@smogon/calc](https://github.com/smogon/damage-calc) engine with Champions data from [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) and the game's stat formula: **HP = base + points + 75; other stats = (base + points + 20) × nature**. Checked roll by roll against the community's NCP calculator (9 of 9 cases identical). Weather and terrain are set from abilities automatically.

</td>
<td width="50%"><img src="assets/en/calc.webp" alt="Damage calculator" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="assets/en/teams.webp" alt="Real teams" width="100%"></td>
<td width="50%" valign="top">

### 🏆 Real teams, updated every day
The top 3 of recent tournaments for the current regulation, split by **Bo1 and Bo3**, plus Champions **rental teams with their code** from Victory Road. Search by Pokémon, player or event, sort by win rate, popularity, date or size, and load any team as yours in one tap.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🎬 Replay analysis
Paste a Showdown replay link (or upload the file) and it marks concrete mistakes per turn. If you played it with the helper, it is linked to that game in your log and compares the advice with what you played. It spots: attacking into Protect, double targeting, failed Sucker Punch or Fake Out, priority blocked by Psychic Terrain, switching into a super-effective hit… plus KOs, Mega timing and luck.

**Live from Showdown:** from [the install page](https://jhidalgo17.github.io/coach-vgc/instalar.html), drag the **one-click bookmark** to your bookmarks bar. It's free, installs nothing and needs no Tampermonkey. Click it on Showdown and every game logs itself and lands in your log, analysed, when it ends. Turn-by-turn advice is only in the private version.

</td>
<td width="50%"><img src="assets/en/replay.webp" alt="Replay analysis" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="assets/en/plans.webp" alt="Plans with reasons" width="100%"></td>
<td width="50%" valign="top">

### 📒 Your own log
Every game you finish in the helper is saved (what you brought, what they brought, your lead, notes, win or loss), **with or without advice**. The log tells you how often you actually win with each plan strength, so you learn when to trust the coach.

<img src="assets/en/log.webp" alt="Your log" width="100%">

</td>
</tr>
</table>

---

## 🚀 Quick start

1. **Open** [jhidalgo17.github.io/coach-vgc](https://jhidalgo17.github.io/coach-vgc/) and choose **Champions** or **Showdown**, **Bo1** or **Bo3**, and your language (**ES / EN**).
2. **Load your team**: in **Teams**, press *Use as my team* on any meta team, or paste yours (Showdown format) in **Team**.
3. **Add the opponent** in **Prepare → Opponent**: search their six, or press *Paste opponent sheet* and paste their open team sheet (or its pokepast.es link).
4. **The helper opens by itself** (or press **Play**): check the four to bring, press *Start the game* and, each turn, tap who's on the field and their HP.
5. **Finish the game** and mark **I won / I lost**. In a Bo3, what they brought weighs more in the next game.
6. **Review**: upload Showdown replays and check your **Log**.

<details>
<summary><b>📖 Full guide: every section, step by step</b></summary>

#### Prepare → Opponent
- **Opponent**: tap the legal Pokémon (sorted by tournament usage for your format) or search in English or Spanish. *Paste opponent sheet* loads their real items, abilities and moves, so the coach and the calculator stop guessing.
- **Mega Stones**: if they have two or more, you'll see *Which one Mega Evolved?*. Until you mark it, the coach assumes any of them can; after you mark one, the others are treated as their base form.
- **Plans** (also in the helper): each plan shows the lead, the back two, its strength (high, medium, low) and its pros (＋) and cons (－). Strength is a label: your log tells you how much it's worth.
- **90 s timer**: the official team preview time.

#### Bo3 sets
Mark what they brought (1 tap) and their lead (2 taps) each game. The next game's plans weigh what they've already shown, but still assume they can bring any of the six.

#### Calculator
Load attacker and defender from your team or theirs, change nature, item, ability, boosts, status, HP and stat points (66 in total, 32 max per stat), and set weather, terrain, screens, Helping Hand, Friend Guard, crits or single target. You see the % range, the KO chance and all 16 rolls.

#### Teams
- **Current format / All / Rental teams** filters.
- **Search** by Pokémon (also Megas), player or event, and sort by **best win rate**, **most used archetype** (share of the meta with 5+ of the same six), **most recent** or **biggest tournament**.
- **Copy Showdown** exports the team; **Copy sheet** gives you a text version to build it by hand in Champions; **Rental code** copies the Champions code when one exists.

#### Games (replays)
- **Showdown**: paste the replay link, upload the downloaded file, or paste the text of the link ending in `.log`. The first time it asks which player you are and remembers your name.
- **Champions** can't export battle logs, so play it with **Play** (with advice or *Just log*), or add a game by hand here.

#### Live (Showdown)
1. Open [the install page](https://jhidalgo17.github.io/coach-vgc/instalar.html). The easiest is the **one-click bookmark**: drag it to your bookmarks bar and click it on Showdown, free and nothing to install. There is also an extension (the `extension/` folder, or [the .zip](https://jhidalgo17.github.io/coach-vgc/coach-vgc-extension.zip) to load unpacked) and the [`live.user.js`](https://jhidalgo17.github.io/coach-vgc/live.user.js) script for Tampermonkey (on Android, use Firefox).
2. Go to Showdown. A **Coach VGC** button appears at the bottom right: the coach docks on the right of Showdown, which gets narrower so nothing is covered. Drag its edge to resize, **›** hides it and **⧉** opens it in its own window. It stays open when you reload Showdown.
3. Play. On the public site the game logs itself and lands analysed in your log and Stats when it ends; turn-by-turn advice is in the private version. With the helper (private): at team preview you get their six and your plans; every turn, who is on the field, HP, moves, move order, Tailwind, Trick Room, weather, terrain and Megas fill themselves in, and each turn's advice is kept. When the game ends it goes to your log and is analysed in Review (advice vs what you played), no replay needed.
- If you open the window mid-game, it catches up. Your team is read from Showdown, with points and nature worked out from its stats.
- When one of your games ends, the script uploads its replay (like Showdown's «Upload and share replay» button) for the daily review; turn it off with **⤴** in the panel.
- The first time, press **Use my log from the app** inside the panel: the browser asks once, and the panel then shares the app's log. If it doesn't allow it, open the app once in a normal tab and try again. The script only reads the battle: it sends nothing to Showdown and never plays for you. Don't use it in tournaments whose rules ban outside help.

#### Play (the helper)
- **Step 1**: the recommended four and lead (tap to change), the key reasons and the other plans.
- **Step 2**: their two and your two on the field (⇄ to switch), HP chips (100/75/50/25 %, KO), Tailwind, Trick Room and whether they Mega Evolved. Advice for each of your Pokémon with the real damage %, KO chance, speed order and warnings. Without their sheet it assumes their most used sets and says so.
  - Under each Pokémon, **Used this turn**: tap the move (or *Other…* if it isn't in its usual set). Next turn's advice takes it into account (their real moves, repeated Protect, Choice items) and it is saved turn by turn in your log.
- **Step 3**: result, notes and, on Showdown, the replay link (optional) to compare advice and plays. **Just log** hides the advice.
- Your game is saved as you go: close it and come back to the same turn.

</details>

---

## 📱 Install it on your phone

| Android (Chrome) | iPhone (Safari) | Computer (Chrome / Edge) |
|---|---|---|
| Open the link → menu **⋮** → **Install app** (or *Add to Home screen*) | Open the link → **Share** → **Add to Home Screen** | Open the link → install icon in the address bar |

Once installed it opens like an app and works offline. Your team and log are saved **only on your device**.

---

## 🔄 Where the data comes from

```mermaid
flowchart LR
  A["Pokémon Showdown<br/>legality · stats · moves"] --> R
  B["Limitless public API<br/>tournament teams · Bo1/Bo3"] --> R
  C["Victory Road<br/>rental team codes"] --> R
  D["PokeAPI<br/>names · 2D sprites"] --> R
  R(("Daily robot<br/>GitHub Actions")) --> J["data.json"]
  J --> W["Coach VGC<br/>GitHub Pages"]
```

Every day a GitHub Action checks legality, recalculates usage (overall, Bo1 and Bo3), the most common sets and the best teams, and reads the rental codes. When a new regulation starts, the robot rebuilds the Pokémon list, the names and the sprites by itself.

---

## ❓ FAQ

<details><summary><b>Is it allowed in tournaments?</b></summary>
Use it to prepare and to practise. Tournaments, in person or online, don't allow outside assistance during a game, so don't use the turn-by-turn advice there.
</details>
<details><summary><b>Why are the stat points “assumed”?</b></summary>
Open team sheets show items, abilities and moves, but not stat points. The app uses a standard spread and marks it as assumed; change it if you know the real one.
</details>
<details><summary><b>Can I import a Champions battle?</b></summary>
Not yet: Pokémon Champions doesn't export battle logs. Play it with <i>Play</i> and the game is logged anyway.
</details>
<details><summary><b>Is my data uploaded anywhere?</b></summary>
No. Your team, games and notes stay in your browser. The only network requests are the app's own files and, if you paste one, the Showdown replay.
</details>
<details><summary><b>Something's wrong or missing.</b></summary>
Please <a href="https://github.com/jhidalgo17/coach-vgc/issues/new/choose">open an issue</a>: we check them every day.
</details>

---

## 🤝 Contributing

Ideas, bug reports and translations are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and the [roadmap](ROADMAP.md).

<details>
<summary><b>For developers</b></summary>

A static site with no build step:

| File | What it does |
|---|---|
| `docs/index.html` | Interface and state |
| `docs/engine.js` | Team preview engine (plans, matchups, mechanics) |
| `docs/replay.js` | Showdown replay parser and checks |
| `docs/calc.js` | Bundled @smogon/calc (`scripts/calc-entry.js`) |
| `docs/i18n.js` · `docs/i18n/en.json` | Spanish → English translations |
| `scripts/update_*.py` | Daily data robot |
| `tests/` | Playwright tests (full flow + English pass) |

```bash
cd docs && python3 -m http.server 8769     # run locally
python3 tests/ui_flow.py && python3 tests/i18n_scan.py
npx esbuild scripts/calc-entry.js --bundle --minify --format=iife --outfile=docs/calc.js   # rebuild the calc
```

</details>

---

<sub>Fan-made, non-profit project, not affiliated with Nintendo, The Pokémon Company, Game Freak or Creatures. Pokémon and its names are trademarks of their respective owners. Sprites: PokeAPI. Code under the MIT licence.</sub>
