# 一花ガチャ — Ichica Gacha

A full-stack Japanese gacha card collection game built with Node.js, Express, and React. Pull cards, build your collection, climb the leaderboard, and complete daily missions.

---

## Features

- **Gacha System** — Pull cards from multiple banners with soft pity (75) and hard pity (90) mechanics
- **Card Collection** — 30+ collectible cards across five rarity tiers: UR, SSR, SR, R, and N — each with Japanese names, stats, skills, and lore
- **User Accounts** — JWT-based registration and login with player profiles, levels, and ranks
- **Leaderboard** — Compete against other players for top rankings
- **Shop** — Purchase gems and crystals to fuel your pulls
- **Daily Missions** — Complete objectives each day for rewards
- **Login Streak** — 30-day consecutive login reward calendar
- **Achievements** — Unlock milestones as you play

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router 6, Tailwind CSS, Framer Motion |
| Backend | Node.js, Express 4 |
| Database | sql.js (SQLite in-memory, no native compilation required) |
| Auth | JWT + bcryptjs |
| Build | Vite 5 |
| State | Zustand |

---

## Getting Started

### Prerequisites

- Node.js v18 or higher
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/<your-username>/ichica-gacha.git
cd ichica-gacha

# Install all dependencies (root + server + client)
npm run install:all
```

### Development

```bash
# Start both the backend (port 3001) and frontend (port 5173) concurrently
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

On Windows you can also run `start.bat` to launch both servers in separate windows.

### Production

```bash
# Build the React frontend
cd client && npm run build

# Start the Express server (serves both API and built frontend)
cd ..
npm start
```

The app will be available at [http://localhost:3001](http://localhost:3001).

---

## Project Structure

```
ichica-gacha/
├── server/
│   ├── routes/
│   │   ├── auth.js          # Register / login / current user
│   │   ├── gacha.js         # Card pull mechanics
│   │   ├── collection.js    # User card collection
│   │   ├── leaderboard.js   # Rankings
│   │   ├── shop.js          # Currency shop
│   │   └── user.js          # Profile & stats
│   ├── middleware/
│   │   └── auth.js          # JWT verification
│   ├── database.js          # sql.js setup, schema, and seeding
│   └── index.js             # Express app entry point
└── client/
    └── src/
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── HomePage.jsx
        │   ├── GachaPage.jsx
        │   ├── CollectionPage.jsx
        │   ├── LeaderboardPage.jsx
        │   ├── ShopPage.jsx
        │   ├── ProfilePage.jsx
        │   └── MissionsPage.jsx
        ├── components/
        │   ├── CardDisplay.jsx
        │   └── Layout.jsx
        ├── hooks/
        │   └── useStore.js   # Zustand global state
        └── App.jsx           # Route definitions
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create a new account |
| POST | `/api/auth/login` | Login and receive a JWT |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/gacha/pull` | Pull cards from a banner |
| GET | `/api/gacha/banners` | List available banners |
| GET | `/api/collection` | Get your card collection |
| GET | `/api/leaderboard` | Get player rankings |
| GET | `/api/shop/items` | List shop items |
| POST | `/api/shop/purchase` | Purchase an item |
| GET | `/api/user/profile` | Get user profile and stats |
| GET | `/api/user/missions` | Get daily missions |

---

## Deploying Online (Render)

GitHub can only host static files, so you need a free platform like [Render](https://render.com) to run the Node.js backend. Once deployed you get a public URL anyone can visit.

### Steps

1. Push this repo to GitHub (if not already done).
2. Go to [render.com](https://render.com) and sign up / log in.
3. Click **New → Web Service** and connect your GitHub account.
4. Select this repository.
5. Render will auto-detect the `render.yaml` file and pre-fill:
   - **Build Command:** `npm run install:all && cd client && npm run build`
   - **Start Command:** `npm start`
6. Click **Deploy**. Render will build and start the app (takes ~2 minutes on first deploy).
7. Your live URL will look like `https://ichica-gacha.onrender.com`.

> **Note:** The free tier spins the server down after 15 minutes of inactivity. The first visit after idle may take ~30 seconds to wake up.

---

## License

MIT
