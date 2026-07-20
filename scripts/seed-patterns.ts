/**
 * PAK 555 HACK — Pattern Library Seed Script
 * =============================================
 * Use this script to pre-populate the Pattern Library from a known
 * historical sequence of game results, instead of building it through
 * live play.
 *
 * Usage:
 *   DATABASE_URL=postgresql://user:pass@host:5432/db pnpm tsx scripts/seed-patterns.ts
 *
 * See PATTERN_GUIDE.md for full documentation.
 */

import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

// ─── Inline schema (so this script runs standalone) ──────────────────────────
import {
  pgTable,
  serial,
  text,
  integer,
  real,
  timestamp,
  boolean,
} from "drizzle-orm/pg-core";

const patternsTable = pgTable("patterns", {
  id: serial("id").primaryKey(),
  pattern: text("pattern").notNull().unique(),
  nextD: integer("next_d").default(0).notNull(),
  nextT: integer("next_t").default(0).notNull(),
  totalSeen: integer("total_seen").default(0).notNull(),
  successRate: real("success_rate").default(0).notNull(),
  dominantNext: text("dominant_next").notNull(),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

const historyTable = pgTable("history", {
  id: serial("id").primaryKey(),
  result: text("result").notNull(),
  predictedResult: text("predicted_result"),
  wasCorrect: boolean("was_correct"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ═════════════════════════════════════════════════════════════════════════════
//  ██████╗  █████╗ ██╗    ██╗    ███████╗███████╗ ██████╗
//  ██╔══██╗██╔══██╗██║    ██║    ██╔════╝██╔════╝██╔═══██╗
//  ██████╔╝███████║██║ █╗ ██║    ███████╗█████╗  ██║   ██║
//  ██╔══██╗██╔══██║██║███╗██║    ╚════██║██╔══╝  ██║▄▄ ██║
//  ██║  ██║██║  ██║╚███╔███╔╝    ███████║███████╗╚██████╔╝
//  ╚═╝  ╚═╝╚═╝  ╚═╝ ╚══╝╚══╝    ╚══════╝╚══════╝ ╚══▀▀═╝
//
//  PASTE YOUR GAME SEQUENCE BELOW
//  ─────────────────────────────────────────────────────────
//  Rules:
//    • Only D (Dragon / Outcome A) and T (Tiger / Outcome B)
//    • Uppercase letters only
//    • No spaces, commas, or any other characters
//    • Minimum recommended length: 50 results
//    • Ties / side-pots: skip them (do not include)
//
//  Example (replace with your real game data):
//    "DTDDTTDTTDDTDTDTTDDTDDTTDTDTDDTTDTDDTDTDTTDDTDTDTDD"
// ═════════════════════════════════════════════════════════════════════════════

const RAW_SEQUENCE =
  "DTDDTTDTTDDTDTDTTDDTDDTTDTDTDDTTDTDDTDTDTTDDTDTDTDDTT" +
  "TDTDDDTTDTDTDTTDTDDTDTDTTDDTDTDTDDTTDTDDTDTDTTDDTDTDT" +
  "DDTTDTDTTTDDTDTDTTDTDDTDTDDDTTDTDTDTTDTDDTDTDTTDDTDTDT";

// ═════════════════════════════════════════════════════════════════════════════
//  OPTIONS
// ═════════════════════════════════════════════════════════════════════════════

const OPTIONS = {
  /**
   * true  → DELETE all existing patterns before inserting new ones
   *         Use when switching to a completely different game
   * false → MERGE new patterns with existing ones (additive)
   *         Use when adding more data to the same game
   */
  clearExistingPatterns: true,

  /**
   * true  → Also seed the history table with the raw sequence
   *         This populates the History page in the app
   * false → Only update the patterns table (history stays unchanged)
   */
  seedHistory: true,

  /**
   * Minimum pattern length to extract (2 = pairs)
   * Keep at 2 for best coverage
   */
  minPatternLength: 2,

  /**
   * Maximum pattern length to extract (5 = quintuples)
   * Longer patterns need more data to be statistically reliable
   */
  maxPatternLength: 5,

  /**
   * Minimum times a pattern must be seen to be included
   * Lower = more patterns but less reliable
   * Higher = fewer patterns but more reliable
   */
  minimumSeen: 1,
};

// ─────────────────────────────────────────────────────────────────────────────

type Outcome = "D" | "T";

function parseSequence(raw: string): Outcome[] {
  const parsed = raw
    .toUpperCase()
    .split("")
    .filter((c): c is Outcome => c === "D" || c === "T");

  return parsed;
}

function extractPatterns(
  sequence: Outcome[],
  minLen: number,
  maxLen: number
): Map<string, { nextD: number; nextT: number }> {
  const counts = new Map<string, { nextD: number; nextT: number }>();

  for (let len = minLen; len <= maxLen; len++) {
    for (let i = 0; i <= sequence.length - len - 1; i++) {
      const patternArr = sequence.slice(i, i + len);
      const next = sequence[i + len];
      const key = patternArr.join(",");

      const existing = counts.get(key) ?? { nextD: 0, nextT: 0 };
      if (next === "D") existing.nextD++;
      else if (next === "T") existing.nextT++;
      counts.set(key, existing);
    }
  }

  return counts;
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("❌ DATABASE_URL environment variable is required.");
    console.error(
      "   Usage: DATABASE_URL=postgresql://... pnpm tsx scripts/seed-patterns.ts"
    );
    process.exit(1);
  }

  const pool = new pg.Pool({ connectionString: dbUrl });
  const db = drizzle(pool, { schema: { patternsTable, historyTable } });

  console.log("\n🐲🐯 PAK 555 HACK — Pattern Library Seed Script");
  console.log("═".repeat(55));

  // ── Parse sequence ──────────────────────────────────────────
  const sequence = parseSequence(RAW_SEQUENCE);
  const skipped = RAW_SEQUENCE.length - sequence.length;

  console.log(`\n📋 Sequence info:`);
  console.log(`   Raw length  : ${RAW_SEQUENCE.length} characters`);
  console.log(`   Valid D/T   : ${sequence.length} results`);
  if (skipped > 0) {
    console.log(`   Skipped     : ${skipped} non-D/T characters (ties, spaces, etc.)`);
  }
  console.log(
    `   Dragons (D) : ${sequence.filter((x) => x === "D").length}`,
    `(${((sequence.filter((x) => x === "D").length / sequence.length) * 100).toFixed(1)}%)`
  );
  console.log(
    `   Tigers  (T) : ${sequence.filter((x) => x === "T").length}`,
    `(${((sequence.filter((x) => x === "T").length / sequence.length) * 100).toFixed(1)}%)`
  );

  if (sequence.length < 10) {
    console.error("\n❌ Sequence is too short. Minimum is 10 results.");
    process.exit(1);
  }

  // ── Clear existing patterns ─────────────────────────────────
  if (OPTIONS.clearExistingPatterns) {
    await db.delete(patternsTable);
    console.log("\n🗑️  Cleared existing patterns.");
  } else {
    console.log("\n♻️  Merging with existing patterns (clearExistingPatterns = false).");
  }

  // ── Extract patterns ────────────────────────────────────────
  const counts = extractPatterns(
    sequence,
    OPTIONS.minPatternLength,
    OPTIONS.maxPatternLength
  );
  console.log(
    `\n🔍 Extracted ${counts.size} unique patterns (lengths ${OPTIONS.minPatternLength}–${OPTIONS.maxPatternLength})`
  );

  // ── Insert patterns ─────────────────────────────────────────
  let inserted = 0;
  let skippedLowSample = 0;

  for (const [pattern, { nextD, nextT }] of counts) {
    const totalSeen = nextD + nextT;
    if (totalSeen < OPTIONS.minimumSeen) {
      skippedLowSample++;
      continue;
    }

    const dominantNext: Outcome = nextD >= nextT ? "D" : "T";
    const successRate = Math.max(nextD, nextT) / totalSeen;

    await db
      .insert(patternsTable)
      .values({
        pattern,
        nextD,
        nextT,
        totalSeen,
        successRate,
        dominantNext,
        lastUpdated: new Date(),
      })
      .onConflictDoUpdate({
        target: patternsTable.pattern,
        set: {
          nextD,
          nextT,
          totalSeen,
          successRate,
          dominantNext,
          lastUpdated: new Date(),
        },
      });

    inserted++;
  }

  console.log(`✅ Inserted/updated ${inserted} patterns`);
  if (skippedLowSample > 0) {
    console.log(
      `   (${skippedLowSample} skipped — below minimumSeen threshold of ${OPTIONS.minimumSeen})`
    );
  }

  // ── Seed history ────────────────────────────────────────────
  if (OPTIONS.seedHistory) {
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

    console.log(`✅ Seeded ${rows.length} history entries`);
  }

  // ── Summary ─────────────────────────────────────────────────
  console.log("\n" + "═".repeat(55));
  console.log("🎯 Pattern Library is ready!");
  console.log("   Open the app → Patterns tab to verify.\n");

  await pool.end();
  process.exit(0);
}

main().catch((err) => {
  console.error("\n❌ Seed script failed:", err.message);
  process.exit(1);
});
