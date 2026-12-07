<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center"><img src="assets/en/banner.png" alt="Coach VGC: team preview coach for Pokémon Champions and Showdown" width="100%"></p>

<p align="center">
  <a href="https://jhidalgo17.github.io/coach-vgc/"><img alt="Open the app" src="https://img.shields.io/badge/Open%20the%20app-ec6a47?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
  <a href="https://github.com/jhidalgo17/coach-vgc/actions/workflows/test.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/jhidalgo17/coach-vgc/test.yml?style=for-the-badge&label=tests"></a>
  <a href="https://github.com/jhidalgo17/coach-vgc/actions/workflows/update.yml"><img alt="Meta data" src="https://img.shields.io/github/actions/workflow/status/jhidalgo17/coach-vgc/update.yml?style=for-the-badge&label=meta%20data"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-2b2f38?style=for-the-badge"></a>
</p>

<p align="center">
  <a href="https://jhidalgo17.github.io/coach-vgc/"><b>Open the app</b></a> ·
  <a href="#-install-it-on-your-phone">Install on your phone</a> ·
  <a href="https://github.com/jhidalgo17/coach-vgc/issues/new?template=fallo.yml">Report a bug</a> ·
  <a href="https://github.com/jhidalgo17/coach-vgc/issues/new?template=idea.yml">Suggest an idea</a>
</p>

**Coach VGC** helps you prepare Pokémon VGC games in **Pokémon Champions** and **Pokémon Showdown**, always on the current regulation. Add your opponent's six and it tells you **which four to bring and how to lead**, with the reasons. It also has an exact Champions **damage calculator**, the **real teams** doing well in recent tournaments, and a **replay analyser** that points out mistakes turn by turn.

It's free, works on any phone or computer, needs no account and keeps working offline once installed.

> [!NOTE]
> Fan-made and non-profit. Use the helper to practise; in official tournaments switch on **tournament mode** (helper off).

---

## ✨ What it does

<table>
<tr>
<td width="50%" valign="top">

### 🧠 Team preview coach
Tap or search the opponent's six, or **paste their open team sheet**. You get the **three best plans** (four Pokémon + lead), each with its reasons: answers to Trick Room, Tailwind, Psychic Terrain, Intimidate, weather wars, Commander…

</td>
<td width="50%"><img src="assets/en/plans.webp" alt="Plans with reasons" width="100%"></td>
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
Paste a Showdown replay link (or upload the file) and it marks concrete mistakes per turn: attacking into Protect, double targeting, failed Sucker Punch or Fake Out, priority blocked by Psychic Terrain, switching into a super-effective hit… plus KOs, Mega timing and luck.

</td>
<td width="50%"><img src="assets/en/replay.webp" alt="Replay analysis" width="100%"></td>
</tr>
<tr>
<td width="50%"><img src="assets/en/current.webp" alt="Current game" width="100%"></td>
<td width="50%" valign="top">

### 📒 Your own log
Mark each game as you play (what you brought, what they brought, your lead, notes, win or loss), **with or without the helper**. The log tells you how often you actually win with each plan strength, so you learn when to trust the coach.

<img src="assets/en/log.webp" alt="Your log" width="100%">

</td>
</tr>
</table>

---

## 🚀 Quick start

1. **Open** [jhidalgo17.github.io/coach-vgc](https://jhidalgo17.github.io/coach-vgc/) and choose **Champions** or **Showdown**, **Bo1** or **Bo3**, and your language (**ES / EN**).
2. **Load your team**: in **Teams**, press *Use as my team* on any meta team, or paste yours (Showdown format) in **Team**.
3. **Add the opponent** in **Preview**: search their six, or press *Paste opponent sheet* and paste their open team sheet.
4. **Read the three plans**, open the matchups or the calculator if you have doubts, and press *I'm bringing this plan*.
5. **Play** and mark **I won / I lost** in *Current game*. In a Bo3, mark what they brought each game: it weighs more in the next one.
6. **Review**: upload Showdown replays in **Games** and check your **Log**.

<details>
<summary><b>📖 Full guide: every section, step by step</b></summary>

#### Preview
- **Opponent**: tap the legal Pokémon (sorted by tournament usage for your format) or search in English or Spanish. *Paste opponent sheet* loads their real items, abilities and moves, so the coach and the calculator stop guessing.
- **Mega Stones**: if they have two or more, you'll see *Which one Mega Evolved?*. Until you mark it, the coach assumes any of them can; after you mark one, the others are treated as their base form.
- **Plans**: each plan shows the lead, the back two, its strength (high, medium, low) and its pros (＋) and cons (－). Strength is a label: your log tells you how much it's worth.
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
- **Champions** can't export battle logs, so mark the game in *Current game* and add what happened here.

#### Tournament mode
The **Helper** switch hides plans, matchups, rules and the calculator, and leaves only the timer and the game log. Use it in official events.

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
Use it to prepare and to practise. During official games, switch on tournament mode or don't use it.
</details>
<details><summary><b>Why are the stat points “assumed”?</b></summary>
Open team sheets show items, abilities and moves, but not stat points. The app uses a standard spread and marks it as assumed; change it if you know the real one.
</details>
<details><summary><b>Can I import a Champions battle?</b></summary>
Not yet: Pokémon Champions doesn't export battle logs. Mark the game in <i>Current game</i> instead.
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
