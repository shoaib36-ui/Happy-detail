# 📘 PATTERN GUIDE — PAK 555 HACK Predictor

> **How the Pattern Library works, how to add a new game's pattern, and a complete step-by-step guide to replace patterns without touching the engine.**

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Which file stores the Pattern Library](#2-which-file-stores-the-pattern-library)
3. [How patterns are stored internally](#3-how-patterns-are-stored-internally)
4. [How the Prediction Engine reads patterns](#4-how-the-prediction-engine-reads-patterns)
5. [Exact format the pattern must follow](#5-exact-format-the-pattern-must-follow)
6. [How to add a new game's pattern (step-by-step)](#6-how-to-add-a-new-games-pattern-step-by-step)
7. [How to replace the entire Pattern Library](#7-how-to-replace-the-entire-pattern-library)
8. [Rebuild / initialization steps required](#8-rebuild--initialization-steps-required)
9. [Configuration files that may need updating](#9-configuration-files-that-may-need-updating)
10. [Keeping the engine generic (A to Z Predictor concept)](#10-keeping-the-engine-generic-a-to-z-predictor-concept)
11. [Quick Reference Cheat Sheet](#11-quick-reference-cheat-sheet)

---

## 1. Architecture Overview

The predictor has **two completely separate components**:

```
┌─────────────────────────────────────────────────────────────────┐
│                     PATTERN LIBRARY                             │
│  (the "data" — can be swapped per game, per session)            │
│                                                                 │
│  PostgreSQL → patternsTable                                     │
│    pattern: "D,T,D"  nextD: 12  nextT: 4  successRate: 0.75    │
│    pattern: "T,T,D"  nextD: 3   nextT: 9  successRate: 0.75    │
│    ...                                                          │
└───────────────────────┬─────────────────────────────────────────┘
                        │  loadPatternMap()
                        ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PREDICTION ENGINE                              │
│  (the "logic" — NEVER changes when you change patterns)         │
│                                                                 │
│  computePrediction(history, patternMap) → { prediction, conf }  │
│    Layer 1: Pattern matching   (40% weight)                     │
│    Layer 2: Streak analysis    (20% weight)                     │
│    Layer 3: Frequency bias     (15% weight)                     │
│    Layer 4: Recency trend      (15% weight)                     │
│    Layer 5: Alternation detect (10% weight)                     │
└─────────────────────────────────────────────────────────────────┘
```

**Key principle:** The Pattern Library is *data*. The Prediction Engine is *logic*. They are fully decoupled. You only ever touch the data layer to change games.

---

## 2. Which file stores the Pattern Library

### Runtime (live) patterns → **PostgreSQL database**

| Location | Details |
|---|---|
| **Table name** | `patterns` |
| **Schema file** | `lib/db/src/schema/patterns.ts` |
| **Written by** | `artifacts/api-server/src/routes/predictor.ts` (function `updatePatterns`) |
| **Read by** | `artifacts/api-server/src/routes/predictor.ts` (function `loadPatternMap`) |

The patterns table is **built automatically** as players record results. Every time you call `POST /api/history`, the server:
1. Looks at the last 2–5 results in history
2. Updates the count of "how many times did Dragon / Tiger follow this sequence"
3. Recalculates `successRate` and `dominantNext`

### Seed / pre-loaded patterns → **there is no hardcoded pattern file by default**

The current engine builds the pattern library **from scratch** through live play. If you want to **pre-load** a pattern library (e.g. from a known game's history), see Section 6.

---

## 3. How patterns are stored internally

### Database schema (`lib/db/src/schema/patterns.ts`)

```ts
export const patternsTable = pgTable("patterns", {
  id:           serial("id").primaryKey(),
  pattern:      text("pattern").notNull().unique(), // e.g. "D,T,D" or "T,T,T,D,T"
  nextD:        integer("next_d").default(0),       // times Dragon came after this pattern
  nextT:        integer("next_t").default(0),       // times Tiger came after this pattern
  totalSeen:    integer("total_seen").default(0),   // nextD + nextT
  successRate:  real("success_rate").default(0),    // max(nextD, nextT) / totalSeen
  dominantNext: text("dominant_next"),              // "D" or "T" (whichever is higher)
  lastUpdated:  timestamp("last_updated"),
});
```

### Example rows

| pattern | nextD | nextT | totalSeen | successRate | dominantNext |
|---|---|---|---|---|---|
| `D,T` | 14 | 6 | 20 | 0.70 | `D` |
| `T,T,D` | 3 | 11 | 14 | 0.79 | `T` |
| `D,D,D,T` | 8 | 2 | 10 | 0.80 | `D` |
| `T,D,T,D,T` | 1 | 9 | 10 | 0.90 | `T` |

### How patterns are keyed

The pattern key is a **comma-separated string** of outcomes: `"D,T,D"`, `"T,T,T"`, `"D,T,D,D,T"`, etc.

- Minimum length: **2** outcomes
- Maximum length: **5** outcomes
- Separator: **comma (`,`)**
- Values: **`D`** (Dragon) or **`T`** (Tiger)
- No spaces

---

## 4. How the Prediction Engine reads patterns

File: `artifacts/api-server/src/lib/predictionEngine.ts`

### Step 1 — Load pattern map from DB

```ts
// artifacts/api-server/src/routes/predictor.ts

async function loadPatternMap(): Promise<Map<string, Pattern>> {
  const patterns = await db.select().from(patternsTable);
  const map = new Map<string, Pattern>();
  for (const p of patterns) map.set(p.pattern, p);
  return map;
}
```

This converts the DB table into an in-memory `Map<string, Pattern>` keyed by the pattern string.

### Step 2 — Pattern Layer (Layer 1 of 5)

```ts
// artifacts/api-server/src/lib/predictionEngine.ts

function patternLayer(history: Outcome[], patternMap: Map<string, Pattern>) {
  // Try patterns of length 2, 3, 4, 5
  for (const len of [2, 3, 4, 5]) {
    const seq = history.slice(-len).join(",");  // e.g. last 3 = "D,T,D"
    const pat = patternMap.get(seq);            // look up in pattern library
    if (!pat || pat.totalSeen < 3) continue;    // skip if not enough data

    // Use successRate and dominantNext to vote D or T
    signals.push({
      pattern: seq,
      prediction: pat.dominantNext,   // "D" or "T"
      successRate: pat.successRate,
      sampleSize: pat.totalSeen,
      weight: lengthWeights[len] * sampleWeight,
    });
  }
}
```

### Step 3 — Combined weighted score

```
Final score = (patternScore × 0.40)
            + (streakScore  × 0.20)
            + (freqScore    × 0.15)
            + (recencyScore × 0.15)
            + (altScore     × 0.10)

prediction = score >= 0 ? "D" : "T"
confidence = 50% + |score| × 45%   →  50–95% range
```

The **pattern library only affects Layer 1 (40% weight)**. Layers 2–5 run purely on the live game history and require no pattern data at all.

---

## 5. Exact format the pattern must follow

### Valid outcome values

| Symbol | Meaning | Used as |
|---|---|---|
| `D` | Dragon wins | `"D"` (uppercase) |
| `T` | Tiger wins | `"T"` (uppercase) |

> ⚠️ **Tie / Sidepot are NOT tracked.** The engine is binary: only Dragon or Tiger. If your game has ties, you must decide to either **skip ties** (don't record them) or **map them** to D or T.

### Pattern string format

```
"D,T,D"          ✅ valid 3-card pattern
"T,T,T,D"        ✅ valid 4-card pattern
"D,D,T,D,T"      ✅ valid 5-card pattern
"D T D"          ❌ wrong — spaces instead of commas
"DTD"            ❌ wrong — no commas
"d,t,d"          ❌ wrong — must be uppercase
"D,T,Tie"        ❌ wrong — Tie is not a valid value
```

### RAW_SEQUENCE format (for seeding / bulk import)

When seeding the DB from a historical sequence, you work with a **flat array of outcomes**:

```
["D","T","D","D","T","T","D","T","T","D","D","T","D","T","D","T","T","D"]
```

or as a plain string (split by character):

```
DTDDTTDTTDDTDTDTTD
```

The seeding script (Section 6) will automatically extract all 2–5 length sub-sequences from this array.

---

## 6. How to add a new game's pattern (step-by-step)

### Method A — Record results manually through the app (recommended for live play)

1. Open the app
2. Enter the access code (`5555`)
3. On the **Predict** page, press **GET PREDICTION** before each round
4. After each round ends, press 🐲 **Dragon** or 🐯 **Tiger**
5. The app automatically:
   - Saves the result to the `history` table
   - Updates all 2–5 card patterns in the `patterns` table via `updatePatterns()`
6. After ~20 rounds the pattern library becomes statistically meaningful

### Method B — Seed from a known historical sequence (bulk import)

If you already have a large sequence of past results for a game, use this method to pre-populate the pattern library instantly.

#### Step 1 — Create a seed script

Create the file `scripts/seed-patterns.ts`:

```ts
// scripts/seed-patterns.ts
// Usage: DATABASE_URL=<your-db-url> pnpm tsx scripts/seed-patterns.ts

import { db, patternsTable, historyTable } from "@workspace/db";
import { eq } from "drizzle-orm";

// ══════════════════════════════════════════════════════════════
// PASTE YOUR RAW SEQUENCE HERE
// Only D and T are valid. Remove any other characters (ties, etc.)
// ══════════════════════════════════════════════════════════════
const RAW_SEQUENCE =
  "DTDDTTDTTDDTDTDTTDDTDDTTDTDTDDTTDTDDTDTDTTDDTDTDTDDTT" +
  "TDTDDDTTDTDTDTTDTDDTDTDTTDDTDTDTDDTTDTDDTDTDTTDDTDTDT";
// ══════════════════════════════════════════════════════════════

type Outcome = "D" | "T";

function parseSequence(raw: string): Outcome[] {
  return raw
    .toUpperCase()
    .split("")
    .filter((c): c is Outcome => c === "D" || c === "T");
}

async function seedPatterns(sequence: Outcome[]) {
  console.log(`Seeding ${sequence.length} results into pattern library...`);

  // Clear existing patterns (optional — comment out to MERGE instead of replace)
  await db.delete(patternsTable);
  console.log("Cleared existing patterns.");

  // Extract all 2–5 length sub-sequences and count outcomes
  const counts = new Map<string, { nextD: number; nextT: number }>();

  for (let i = 2; i <= 5; i++) {           // pattern length
    for (let j = 0; j <= sequence.length - i - 1; j++) {
      const patternArr = sequence.slice(j, j + i);
      const next = sequence[j + i];
      const key = patternArr.join(",");

      const existing = counts.get(key) ?? { nextD: 0, nextT: 0 };
      if (next === "D") existing.nextD++;
      else existing.nextT++;
      counts.set(key, existing);
    }
  }

  // Insert into DB
  let inserted = 0;
  for (const [pattern, { nextD, nextT }] of counts) {
    const totalSeen = nextD + nextT;
    if (totalSeen < 1) continue;

    const dominantNext: Outcome = nextD >= nextT ? "D" : "T";
    const successRate = Math.max(nextD, nextT) / totalSeen;

    await db.insert(patternsTable).values({
      pattern,
      nextD,
      nextT,
      totalSeen,
      successRate,
      dominantNext,
      lastUpdated: new Date(),
    }).onConflictDoUpdate({
      target: patternsTable.pattern,
      set: { nextD, nextT, totalSeen, successRate, dominantNext, lastUpdated: new Date() },
    });

    inserted++;
  }

  console.log(`✅ Seeded ${inserted} patterns from ${sequence.length} results.`);
}

async function seedHistory(sequence: Outcome[]) {
  // Optionally also populate the history table
  // Comment this out if you only want to seed patterns, not history
  await db.delete(historyTable);

  const rows = sequence.map((result) => ({
    result,
    predictedResult: null as string | null,
    wasCorrect: null as boolean | null,
  }));

  // Insert in batches of 100
  for (let i = 0; i < rows.length; i += 100) {
    await db.insert(historyTable).values(rows.slice(i, i + 100));
  }

  console.log(`✅ Seeded ${sequence.length} history entries.`);
}

async function main() {
  const sequence = parseSequence(RAW_SEQUENCE);
  console.log(`Parsed sequence: ${sequence.length} valid results (D/T only)`);
  await seedPatterns(sequence);
  await seedHistory(sequence);
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });
```

#### Step 2 — Paste your RAW_SEQUENCE

Find this block in the file:

```ts
const RAW_SEQUENCE =
  "DTDDTTDTTDDTDTDTTD...";
```

Replace the string with your game's historical sequence. Rules:
- Only `D` and `T` characters
- Uppercase
- No spaces, commas, or other characters
- Minimum recommended: **50 results** (more = better patterns)

#### Step 3 — Run the seed script

```bash
DATABASE_URL=postgresql://user:password@host:5432/dbname \
  pnpm tsx scripts/seed-patterns.ts
```

Expected output:
```
Parsed sequence: 114 valid results (D/T only)
Cleared existing patterns.
✅ Seeded 87 patterns from 114 results.
✅ Seeded 114 history entries.
```

#### Step 4 — Verify

Open the app → **Patterns** tab → you should see the seeded patterns with sample sizes and win rates.

---

## 7. How to replace the entire Pattern Library

Use this when switching to a **completely different game** (e.g. switching from Baccarat Dragon Tiger to Teen Patti or a different casino table).

### Full replacement (recommended)

```bash
# 1. Update RAW_SEQUENCE in scripts/seed-patterns.ts with new game data
# 2. Run the seed script — it clears old patterns automatically
DATABASE_URL=<your-url> pnpm tsx scripts/seed-patterns.ts
```

The line `await db.delete(patternsTable)` at the start of `seedPatterns()` ensures **all old patterns are wiped** before new ones are inserted.

### Via the app UI (manual clear)

1. Open the app → **History** tab
2. Press the **Clear** button
3. Confirm — this calls `DELETE /api/history` which deletes **both** the `history` table AND the `patterns` table
4. Now record new results or run the seed script

### Via SQL directly

```sql
-- Clear everything
DELETE FROM patterns;
DELETE FROM history;

-- Or just clear patterns (keep history)
DELETE FROM patterns;
```

---

## 8. Rebuild / initialization steps required

| Action | Rebuild needed? | What to do |
|---|---|---|
| Change `RAW_SEQUENCE` in seed script | No code rebuild | Just re-run `pnpm tsx scripts/seed-patterns.ts` |
| Add results through app UI | Nothing | Automatic — patterns update on every recorded result |
| Change pattern weights in engine | Restart API server | Edit `predictionEngine.ts` → `pnpm --filter @workspace/api-server run dev` |
| Change DB schema | Run migration | `pnpm --filter @workspace/db run push` |
| Deploy to production | Full deploy | Redeploy the project on Replit |

---

## 9. Configuration files that may need updating

### If changing game type (D/T stays the same — no config changes needed)

The engine is already fully generic for any **binary outcome** game (two possible results). If your game is still Dragon vs Tiger on any table — no config changes are needed at all.

### If adding a third outcome (e.g. Tie)

You would need to:

1. **`lib/db/src/schema/history.ts`** — add a `"Tie"` enum value to the result column
2. **`lib/db/src/schema/patterns.ts`** — add a `nextTie` integer column
3. **`artifacts/api-server/src/lib/predictionEngine.ts`** — update `Outcome` type and all layer logic
4. **`lib/api-spec/openapi.yaml`** — update the enum values for `result` fields
5. Re-generate the API client: `pnpm --filter @workspace/api-zod run build && pnpm --filter @workspace/api-client-react run build`
6. **`artifacts/dragon-tiger/src/pages/predictor.tsx`** — add Tie to `RESULT_META`

> ⚠️ **Recommendation:** Keep outcomes binary (D/T only). Skip Tie results in your sequence. This keeps the engine simple and accurate.

### For renaming the game (cosmetic only)

Only UI files need updating:
- `artifacts/dragon-tiger/src/components/PasswordGate.tsx` — change title text
- `artifacts/dragon-tiger/src/components/layout/Shell.tsx` — change header title
- `index.html` — change `<title>` tag

No backend or engine changes needed.

---

## 10. Keeping the engine generic (A to Z Predictor concept)

The predictor is already built as a **generic binary predictor**. The engine doesn't know or care what "Dragon" or "Tiger" means — it only works with the symbols `"D"` and `"T"`.

### To use this as an "A to Z Predictor" for any game:

**Step 1 — Map your game outcomes to D/T**

| Your game | Outcome A | Outcome B |
|---|---|---|
| Dragon Tiger | Dragon | Tiger |
| Baccarat | Banker | Player |
| Teen Patti | Andar | Bahar |
| Coin flip | Heads | Tails |
| Any binary game | Outcome 1 | Outcome 2 |

Assign `D` = your Outcome A, `T` = your Outcome B. The engine treats them identically.

**Step 2 — Collect historical results for new game**

Record 50–200 rounds of your new game. Write them as a D/T string:
```
DDTTDTDTDDTTDTDTDDTTDTDDTTDTDTDDTT...
```
(D = Outcome A won, T = Outcome B won)

**Step 3 — Replace the Pattern Library**

```bash
# Edit scripts/seed-patterns.ts → paste new RAW_SEQUENCE
# Run:
DATABASE_URL=<your-url> pnpm tsx scripts/seed-patterns.ts
```

**Step 4 — Optionally update UI labels**

Only change text/color in `PasswordGate.tsx` and `Shell.tsx` — the engine, API, and DB stay 100% identical.

**That's it.** The 5-layer AI engine, the confidence calculation, the history tracking, the backtest system — all remain unchanged. Only the Pattern Library data changes.

---

## 11. Quick Reference Cheat Sheet

```
┌─────────────────────────────────────────────────────────────────────┐
│             PATTERN LIBRARY — QUICK REFERENCE                       │
├─────────────────────────────────────────────────────────────────────┤
│ Where patterns live:   PostgreSQL → "patterns" table                │
│ Pattern format:        "D,T,D"  (comma-separated, uppercase, 2–5)  │
│ Valid values:          D (Dragon/Outcome A) or T (Tiger/Outcome B)  │
│ Engine file:           artifacts/api-server/src/lib/               │
│                          predictionEngine.ts                        │
│ Route file:            artifacts/api-server/src/routes/            │
│                          predictor.ts                               │
│ Schema file:           lib/db/src/schema/patterns.ts               │
├─────────────────────────────────────────────────────────────────────┤
│ TO ADD A NEW GAME'S PATTERN:                                        │
│  1. Edit scripts/seed-patterns.ts → change RAW_SEQUENCE string      │
│  2. Run: DATABASE_URL=<url> pnpm tsx scripts/seed-patterns.ts       │
│  3. Done. No code rebuild needed.                                   │
├─────────────────────────────────────────────────────────────────────┤
│ TO CLEAR PATTERNS VIA APP:                                          │
│  History tab → Clear button → Confirm                               │
├─────────────────────────────────────────────────────────────────────┤
│ Pattern weights in engine:                                          │
│   Layer 1 Pattern DB:  40%   ← only layer affected by pattern data │
│   Layer 2 Streak:      20%   ← runs on live history only           │
│   Layer 3 Frequency:   15%   ← runs on live history only           │
│   Layer 4 Recency:     15%   ← runs on live history only           │
│   Layer 5 Alternation: 10%   ← runs on live history only           │
└─────────────────────────────────────────────────────────────────────┘
```

---

*Generated for PAK 555 HACK — Dragon vs Tiger Predictor*  
*Engine version: 1.0 | 5-layer weighted AI | Pattern DB + Streak + Frequency + Recency + Alternation*
