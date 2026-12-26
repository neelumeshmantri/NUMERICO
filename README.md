<div align="center">

<img src="public/logo.png" alt="Numerico logo" width="240">

# Numerico

**A competitive, tile-laying, mathematical board game, now playable online.**

Place number tiles on a hexagonal board, build colour and number patterns, and complete secret goals built on prime, Fibonacci, Harshad and other special numbers.

<p>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-5fa04e?logo=node.js&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES2020-f7df1e?logo=javascript&logoColor=black">
  <img alt="WebSockets" src="https://img.shields.io/badge/realtime-WebSockets-1f6feb">
  <img alt="Hosted on Render" src="https://img.shields.io/badge/hosted%20on-Render-46e3b7?logo=render&logoColor=black">
  <img alt="No login needed" src="https://img.shields.io/badge/accounts-none%20needed-8250df">
</p>

**[Play it live](https://numerico.onrender.com)** &nbsp;|&nbsp; [Features](#features) &nbsp;|&nbsp; [How to play](#how-to-play) &nbsp;|&nbsp; [Run it yourself](#run-it-yourself) &nbsp;|&nbsp; [Tech stack](#tech-stack)

<img src="public/img/board.jpg" alt="The physical Numerico board game with its acrylic tiles" width="640">

<sub>The original board game: acrylic tiles, position cards and goal cards. Everything below is its digital version.</sub>

</div>

---

## About

Numerico is an educational board game designed by **Neel Umesh Mantri** to make number theory fun. Players learn the difference between whole, irrational, negative and decimal numbers, and meet special families such as Fibonacci, Harshad and triangular numbers, while competing for the highest score.

The physical game has been played at the European Conference on Games Based Learning and the International Educational Games Competition at Aarhus University, Denmark. This repository is the web version: two players, real time, in the browser, with no sign-up.

## Screenshots

| | |
|:--:|:--:|
| <img src="docs/landing.jpg" alt="Landing page with three ways to play"> | <img src="docs/game.jpg" alt="Gameplay with a hint and a goal tooltip"> |
| **Three ways to play:** online, with a friend, or solo | **In play:** live points, hint glow, goal tooltip, hand and market |
| <img src="docs/learn.jpg" alt="Animated Learn guide"> | <img src="docs/game-dark.jpg" alt="Dark mode gameplay"> |
| **Learn guide** with an animated walkthrough | **Dark mode** |

<div align="center">
  <img src="docs/mobile.jpg" alt="Gameplay on a phone" width="260"><br>
  <sub>Fully playable on a phone</sub>
</div>

## Features

### Ways to play
- **Quick match:** get paired with the next player who is looking for a game.
- **Play a friend:** create a game, share a 4-letter code, and your friend joins from their own device.
- **Play solo:** practise against the computer on **Easy** or **Normal**.
- **No accounts:** nobody has to sign up or log in.

### Built for learning
- **Learn guide:** a six-step walkthrough covering how to win, your turn, what the tiles show, colours and patterns, secret goals, and getting help. It opens automatically the first time you start a game (not on the landing page), and any time from the **?** button.
- **Animated demo** showing the exact taps: pick a tile from your hand, tap a free hexagon, take a tile from the market.
- **Step prompts:** the game screen shows just one short instruction ("Step 1 of 2: tap a tile in your hand"), and the tile or hexagon to tap next pulses.
- **Hint button:** highlights a tile and where to put it, with a plain-language reason such as "it fits your Prime goal". Each player gets **3 hints per game**. The server keeps the count, so reloading the page does not refill them.
- **Live point counters:** both players' scores (you and your opponent, or you and the computer) sit next to the boards and update after every move.
- **Sample Trial Play:** a button on the landing page (and in the Learn guide) plays a recorded trial game in a pop-up on the same page, with no new tab.
- **Goal tooltips:** hover over (or tap) a purple spot on your board to read its secret goal. **My goals** lists them with explanations and lets you reassign them.
- **Full-length number types:** Whole, Irrational, Negative and Decimal are spelled out on every tile and on the board edge, with a short explanation in the tile tooltip.

### Reliable multiplayer
- **Rejoin without logging in:** reload, lose signal or press Back by mistake and you return to the same game. Your seat is held for 5 minutes.
- **Server-authoritative:** the server checks every move, so nobody can cheat from the browser.
- **Truly secret goals:** your goals are never sent to your opponent's browser until the game ends.
- **Safe exits:** a leave-site warning during play, Back-button protection, and a clear red **Leave game** button.

### Polish
- **Light and dark mode** with a toggle that remembers your choice (and respects your system setting by default).
- **Responsive layout:** side-by-side boards on desktop, a hand-and-market-first layout on phones.
- **Accessible touches:** keyboard-focusable buttons, ARIA labels, and reduced-motion support.
- **The making of Numerico:** a closed-by-default story section with sketches, prototypes, cards, conference photos and handwritten player feedback.
- **Playtime counter:** the landing page shows total time played in hours and minutes.

### For the owner
- **Private stats page** at `/stats?key=YOUR_KEY` with games started, played for 5+ minutes, finished, solo, quick and private counts, and player-minutes per day.
- **Optional persistence** through a free Upstash Redis database, so numbers survive server restarts.

## How to play

Each player has their own hexagonal board with a ring of coloured, pre-printed edge hexagons. Each turn:

1. **Place** one tile from your hand on a free hexagon of your board.
2. **Take** one tile from the market. The market refills and your opponent plays.

The game ends when both boards are full. The highest score wins.

| You score | Points |
|---|---|
| Three touching tiles of the **same colour** (per group of three) | **10** |
| Three touching tiles of the **same number type** (per group of three) | **15** |
| Each **secret goal** completed | **30** |

- Colour and number type are independent: a tile of any colour can be any type.
- The printed edge hexagons count as touching tiles.
- **Goals:** surround a purple spot with six tiles that all fit its goal (Prime, Fibonacci, Harshad, Perfect squares, Triangular or Composite numbers). Only the number part counts: the root in an irrational is ignored, a negative sign is ignored, and decimals round to the nearest whole number.
- **Tie-break:** most number patterns, then most completed goals, then the win is shared.

## Run it yourself

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/neelumeshmantri/NUMERICO.git
cd NUMERICO
npm install
npm start
```

Open <http://localhost:3000>. To test with two devices, put both on the same Wi-Fi and open `http://<your-computer-ip>:3000`.

### Configuration

Everything is optional. These are environment variables:

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | Port to listen on (hosts set this for you) |
| `ADMIN_KEY` | none | Turns on the private `/stats?key=...` page |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | none | Saves stats in an Upstash Redis database and shows the public playtime line |
| `GRACE_MS` | `300000` | How long a dropped player's seat is held (5 minutes) |
| `MIN_PLAY_MS` | `300000` | How long a game must run to count as "played" in the stats |
| `IDLE_MS` | `180000` | Playtime only counts if a move was made within this window |
| `TICK_MS` | `60000` | How often playtime is counted |
| `BOT_MS` | `1100` | Pause between the computer's steps |
| `MAX_HINTS` | `3` | Hints each player gets per game |

### Deploy on Render

1. Push this repo to GitHub.
2. In Render, create a **Web Service** from the repo.
3. Build command `npm install`, start command `npm start`, instance type **Free**.
4. Optionally add the environment variables above, then deploy.

Free instances sleep after a period of inactivity and games live in memory, so a restart ends games in progress.

## How it works

```mermaid
flowchart LR
  A[Browser A] <-- WebSocket --> S[Node server]
  B[Browser B] <-- WebSocket --> S
  S --- E[engine.js: rules, scoring, hints]
  S -. optional .-> R[(Upstash Redis: stats)]
  S --- C[Computer opponent]
```

- **One rules engine, two places.** `public/engine.js` holds the entire game: tiles, boards, move checking, scoring, goals and the hint helper. The server runs it as the referee, and the browser reuses it to draw the board and compute hints.
- **The server owns the game.** Browsers only send moves like "place tile 42 on cell 1,-2". The server validates the move, updates the state and sends each player their own view, with the opponent's goals and the tile bag removed. Hints are worked out and counted there too, and the live scores come from the same engine.
- **Seats, not accounts.** Each player gets a secret random code for their seat, saved in the browser. After a disconnect the browser reconnects automatically and presents it to take the seat back.
- **The computer is just another seat.** In a solo game the server plays seat 2 using the same helper behind the Hint button, with a few deliberate mistakes on Easy and Normal.

### Project structure

```text
.
├── server.js            # HTTP + WebSocket server, rooms, matchmaking, reconnects, bot, stats
├── package.json
├── public/
│   ├── index.html       # The whole client: lobby, game, Learn guide, story (HTML + CSS + JS)
│   ├── engine.js        # Shared rules engine (runs in Node and in the browser)
│   ├── logo.png, favicon.png, apple-touch-icon.png
│   └── img/             # Photos and sketches from the making of Numerico
└── docs/                # README screenshots
```

### Endpoints

| Path | Who can use it | Returns |
|---|---|---|
| `/` and static files | everyone | The game |
| `/api/played` | everyone | Total playtime in minutes for the landing page (`null` without a database) |
| `/stats?key=...` | owner only | Private statistics. Anyone without the key gets a "Not found" page |

## Tech stack

| Area | What is used |
|---|---|
| **Languages** | JavaScript (ES2020, in Node and the browser), HTML5, CSS3, SVG, JSON |
| **Runtime** | Node.js 18+ using only built-ins (`http`, `fs`, `path`, `crypto`, global `fetch`) |
| **Dependency** | [`ws`](https://github.com/websockets/ws) for WebSockets (the only npm package) |
| **Front end** | Plain HTML, CSS and JavaScript with no framework and no build step. Board and demo are inline SVG. Animations use CSS keyframes. Theming uses CSS custom properties |
| **Realtime** | WebSockets with ping/pong keep-alives and automatic reconnects |
| **Data (optional)** | [Upstash Redis](https://upstash.com) through its REST API, for playtime and stats |
| **Hosting** | [Render](https://render.com) web service, deployed from GitHub |
| **Source control** | Git and GitHub |

### Tools used along the way

| Tool | Used for |
|---|---|
| **Canva** | Designing the original board, cards and logo artwork |
| **Claude** (Anthropic) | Pair-programming the web version, including the rules engine, server and interface |
| **Playwright** and **jsdom** | Automated browser checks and the README screenshots |
| **Terminal, Git, npm** | Day-to-day development |

## Roadmap

- 3 and 4 player games, as in the physical rules
- A global leaderboard for the highest scores
- More special-number goals from the original design: happy, abundant, palindromic and cube numbers
- Tokens commemorating Indian mathematicians for goal achievers
- Rooms that survive server restarts
- A harder computer opponent

## Release notes

| Version | What changed |
|---|---|
| **v7** | Hints limited to 3 per game, counted on the server. The Learn guide now opens when your first game starts instead of on the landing page. New **Sample Trial Play** button plays a video pop-up on the same page. Live point counters for both players |
| **v6** | New README with screenshots, tech stack and release notes. Conference photos added to the "Out in the world" section |
| **v5** | Solo mode against the computer (Easy and Normal). Solo games add playtime once, online games add it for each player |
| **v4** | New landing page with the logo, centred layout and side-by-side modes. Story section became a closed accordion with a bubbly button. Playtime shown in hours and minutes, counted per player, starting at one hour |
| **v3** | Decluttered game screen, animated Learn guide, Hint button, goal tooltips, light and dark toggle, bigger **?** button, red **Leave game** button, full-length number type names |
| **v2** | Rejoin after a reload or dropped connection, without logging in |
| **v1** | Online two-player game with side-by-side boards, secret goals, shared rules engine, first-visit tutorial, favicon, "making of" story with player feedback, private stats page and optional Redis storage |

## Credits

Game design, rulebook and artwork by **Neel Umesh Mantri**. With thanks to those he credits in the rulebook: Mr Prem Sagar, Dr Kavita Mantri, Mr Hari Srinivasan, Mrs Jyothi Krishnan, Mr Karan Rajpurohit and Mrs Sorna Valli.

Photos and handwritten feedback are from the Numerico maker portfolio.

## License

No license has been chosen yet, so all rights are reserved by the author. Add a `LICENSE` file to change that.
