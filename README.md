# 🐲🐯 PAK 555 HACK — Dragon vs Tiger Predictor

> A real AI-powered Dragon vs Tiger casino card game predictor.  
> Navy-yellow **PAK 555 HACK** brand, 4-digit password gate, 5-layer weighted prediction engine, full history & pattern tracking.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Password Gate** | 4-digit lock screen (default code: `5555`), shake animation on wrong input, persisted in `localStorage` |
| **AI Prediction Engine** | 5-layer weighted system: Pattern DB · Streak · Frequency · Recency · Alternation |
| **Confidence Engine** | 50–95% confidence with labels: Low / Medium / High / Very High |
| **Pattern Library** | Live-learned 2–5 card sequence patterns stored in PostgreSQL |
| **History Engine** | Full game history with prediction accuracy tracking per round |
| **Backtest Engine** | Simulate AI against any D/T sequence, round-by-round breakdown |
| **Stats Dashboard** | KPI cards, outcome distribution chart, model stability line chart |
| **Card System** | DRAGON 🐲 (cyan) / TIGER 🐯 (orange) colored pill cards |
| **Social Links** | WhatsApp group, YouTube channel, Game Download buttons |

---

## 🗂️ Project Structure

```
pak-555-hack/
├── artifacts/
│   ├── dragon-tiger/          # React + Vite frontend
│   │   ├── src/
│   │   │   ├── App.tsx                    # Root app, QueryClient, PasswordGate, Wouter router
│   │   │   ├── main.tsx                   # React entry point
│   │   │   ├── index.css                  # Navy/yellow PAK 555 HACK CSS variables
│   │   │   ├── components/
│   │   │   │   ├── PasswordGate.tsx       # 4-digit lock screen (code: 5555)
│   │   │   │   ├── layout/
│   │   │   │   │   └── Shell.tsx          # Sticky header, tab nav, footer
│   │   │   │   └── ui/                    # 40+ shadcn/ui components
│   │   │   ├── pages/
│   │   │   │   ├── predictor.tsx          # Main predict page (GET PREDICTION button)
│   │   │   │   ├── history.tsx            # Game history table + accuracy stats
│   │   │   │   ├── patterns.tsx           # Sortable pattern matrix table
│   │   │   │   ├── backtest.tsx           # D/T sequence input, simulation, round results
│   │   │   │   ├── stats.tsx              # KPI cards + Recharts bar/line charts
│   │   │   │   └── not-found.tsx          # 404 page
│   │   │   ├── hooks/
│   │   │   │   ├── use-mobile.tsx
│   │   │   │   └── use-toast.ts
│   │   │   └── lib/
│   │   │       └── utils.ts               # cn() tailwind helper
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   └── api-server/            # Express.js API backend
│       ├── src/
│       │   ├── index.ts                   # Server entry, PORT env var
│       │   ├── app.ts                     # Express app, CORS, JSON, pino logger
│       │   ├── lib/
│       │   │   ├── logger.ts              # Pino logger (pretty in dev)
│       │   │   └── predictionEngine.ts    # ← 5-LAYER AI ENGINE (core logic)
│       │   └── routes/
│       │       ├── index.ts               # Mount health + predictor routers
│       │       ├── health.ts              # GET /api/healthz
│       │       └── predictor.ts           # POST /predict, GET/POST/DELETE /history,
│       │                                  #   GET /patterns, GET /stats, POST /backtest
│       ├── tsconfig.json
│       └── package.json
│
├── lib/
│   ├── db/                    # Drizzle ORM + PostgreSQL
│   │   ├── src/
│   │   │   ├── index.ts               # pg Pool + drizzle instance
│   │   │   └── schema/
│   │   │       ├── history.ts         # historyTable: id, result, predictedResult, wasCorrect, createdAt
│   │   │       ├── patterns.ts        # patternsTable: pattern, nextD, nextT, totalSeen, successRate, dominantNext
│   │   │       └── index.ts
│   │   ├── drizzle.config.ts
│   │   └── package.json
│   │
│   ├── api-spec/              # OpenAPI 3.1 specification
│   │   └── openapi.yaml       # Full spec: /predict, /history, /patterns, /stats, /backtest
│   │
│   ├── api-zod/               # Auto-generated Zod validators from OpenAPI spec
│   │   └── src/generated/
│   │
│   └── api-client-react/      # Auto-generated React Query hooks from OpenAPI spec
│       └── src/
│           ├── index.ts
│           ├── custom-fetch.ts        # Typed fetch with error handling
│           └── generated/
│               ├── api.ts             # useGetPrediction, useGetHistory, useAddHistory, ...
│               └── api.schemas.ts
│
├── pnpm-workspace.yaml        # pnpm monorepo config
├── tsconfig.base.json         # Shared TypeScript config
├── package.json               # Root workspace package
├── .env.example               # Environment variables template
└── README.md
```

---

## 🧠 5-Layer AI Prediction Engine

File: `artifacts/api-server/src/lib/predictionEngine.ts`

| Layer | Weight | Description |
|---|---|---|
| **Pattern Database** | 40% | Matches 2–5 card sequences against live-learned DB. Longer patterns weighted higher. |
| **Streak Analysis** | 20% | Detects current streak length. Break probability increases non-linearly (>4 = high reversal). |
| **Frequency Bias** | 15% | Global D/T frequency over last 30 results. Predicts regression to mean. |
| **Recency Trend** | 15% | Exponentially weighted last 10 results — heavier weight on newer rounds. |
| **Alternation Detection** | 10% | Detects D,T,D,T alternating patterns and predicts continuation. |

**Confidence formula:** `50% + |aiLayerScore| × 45%` → maps to 50–95% range  
**Confidence labels:** Low (<60%) · Medium (60–70%) · High (70–85%) · Very High (≥85%)

---

## 🗄️ Database Schema

### `history` table
| Column | Type | Description |
|---|---|---|
| `id` | serial PK | Auto-increment |
| `result` | text | `"D"` or `"T"` |
| `predicted_result` | text nullable | AI's prediction for this round |
| `was_correct` | boolean nullable | Whether AI was correct |
| `created_at` | timestamp | Auto-set |

### `patterns` table
| Column | Type | Description |
|---|---|---|
| `id` | serial PK | Auto-increment |
| `pattern` | text unique | Sequence string e.g. `"D,T,D"` |
| `next_d` | integer | Times Dragon followed this pattern |
| `next_t` | integer | Times Tiger followed this pattern |
| `total_seen` | integer | Total times pattern seen |
| `success_rate` | real | `max(nextD, nextT) / totalSeen` |
| `dominant_next` | text | `"D"` or `"T"` |
| `last_updated` | timestamp | Last time pattern was updated |

---

## 🚀 Setup & Run

### Prerequisites
- Node.js ≥ 18
- pnpm ≥ 9
- PostgreSQL database

### 1. Clone & Install
```bash
git clone https://github.com/YOUR_USERNAME/pak-555-hack.git
cd pak-555-hack
pnpm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env — set DATABASE_URL to your PostgreSQL connection string
```

### 3. Push Database Schema
```bash
pnpm --filter @workspace/db run push
```

### 4. Run Development Servers

**API Server** (port 3001):
```bash
PORT=3001 pnpm --filter @workspace/api-server run dev
```

**Frontend** (port 3000):
```bash
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/dragon-tiger run dev
```

---

## 🔐 Password Gate

Default access code: **`5555`**

To change it, edit line 3 of `artifacts/dragon-tiger/src/components/PasswordGate.tsx`:
```ts
const ACCESS_CODE = "5555"; // ← change this
```

The unlocked state is stored in `localStorage` under the key `dt_unlocked`.

---

## 📡 API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/healthz` | Health check |
| `POST` | `/api/predict` | Get AI prediction for given history |
| `GET` | `/api/history` | Fetch all game history (last 200) |
| `POST` | `/api/history` | Record a new result + trigger live pattern learning |
| `DELETE` | `/api/history` | Clear all history and patterns |
| `GET` | `/api/patterns` | Get all tracked patterns with success rates |
| `GET` | `/api/stats` | Overall accuracy stats, streaks, D/T distribution |
| `POST` | `/api/backtest` | Run backtest simulation on a D/T sequence |

Full spec: `lib/api-spec/openapi.yaml`

---

## 🎨 UI Theme

| Element | Value |
|---|---|
| Background | `#0b0b2e` (navy) |
| Card bg | `#13133a` |
| Border | `#2a2a5a` |
| Primary accent | `#f5c518` (PK yellow) |
| DRAGON color | `cyan-400` / `#22d3ee` |
| TIGER color | `orange-400` / `#fb923c` |
| Badge | `#0d9488` (teal) |
| Font | Inter + JetBrains Mono |

---

## 🔗 Social Links

- WhatsApp: https://whatsapp.com/channel/0029Valilem42Dca81uxDo3g/6385
- YouTube: https://youtube.com/@dragonvstigertrickslive

---

## ⚠️ Disclaimer

> For entertainment purposes only. Card game outcomes are random. This tool does not guarantee winnings.

---

## 📄 License

MIT
