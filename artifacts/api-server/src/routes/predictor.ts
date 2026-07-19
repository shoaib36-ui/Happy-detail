import { Router } from "express";
import { db, historyTable, patternsTable } from "@workspace/db";
import { desc, sql, eq } from "drizzle-orm";
import { computePrediction, runBacktest } from "../lib/predictionEngine.js";
import type { Outcome } from "../lib/predictionEngine.js";
import type { Pattern } from "@workspace/db";

const router = Router();

// ─── Load pattern map from DB ─────────────────────────────────────────────

async function loadPatternMap(): Promise<Map<string, Pattern>> {
  const patterns = await db.select().from(patternsTable);
  const map = new Map<string, Pattern>();
  for (const p of patterns) map.set(p.pattern, p);
  return map;
}

// ─── Update patterns after a new result ──────────────────────────────────

async function updatePatterns(history: Outcome[], newResult: Outcome) {
  for (let len = 2; len <= 5; len++) {
    if (history.length < len) continue;
    const seq = history.slice(-len).join(",");

    const existing = await db
      .select()
      .from(patternsTable)
      .where(eq(patternsTable.pattern, seq))
      .limit(1);

    if (existing.length === 0) {
      const nextD = newResult === "D" ? 1 : 0;
      const nextT = newResult === "T" ? 1 : 0;
      await db.insert(patternsTable).values({
        pattern: seq,
        nextD,
        nextT,
        totalSeen: 1,
        successRate: 1.0,
        dominantNext: newResult,
        lastUpdated: new Date(),
      });
    } else {
      const p = existing[0];
      const nextD = p.nextD + (newResult === "D" ? 1 : 0);
      const nextT = p.nextT + (newResult === "T" ? 1 : 0);
      const totalSeen = nextD + nextT;
      const dominantNext = nextD >= nextT ? "D" : "T";
      const successRate = Math.max(nextD, nextT) / totalSeen;

      await db
        .update(patternsTable)
        .set({ nextD, nextT, totalSeen, successRate, dominantNext, lastUpdated: new Date() })
        .where(eq(patternsTable.pattern, seq));
    }
  }
}

// ─── POST /predict ────────────────────────────────────────────────────────

router.post("/predict", async (req, res) => {
  const { history } = req.body as { history: string[] };

  if (!Array.isArray(history)) {
    res.status(400).json({ error: "history must be an array" });
    return;
  }

  const validOutcomes = history.filter((x) => x === "D" || x === "T") as Outcome[];
  const patternMap = await loadPatternMap();
  const result = computePrediction(validOutcomes, patternMap);
  res.json(result);
});

// ─── GET /history ─────────────────────────────────────────────────────────

router.get("/history", async (_req, res) => {
  const rows = await db
    .select()
    .from(historyTable)
    .orderBy(desc(historyTable.id))
    .limit(200);

  res.json(
    rows.map((r) => ({
      id: r.id,
      result: r.result,
      predictedResult: r.predictedResult ?? null,
      wasCorrect: r.wasCorrect ?? null,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

// ─── POST /history ────────────────────────────────────────────────────────

router.post("/history", async (req, res) => {
  const { result, predictedResult, wasCorrect } = req.body as {
    result: string;
    predictedResult?: string | null;
    wasCorrect?: boolean | null;
  };

  if (result !== "D" && result !== "T") {
    res.status(400).json({ error: "result must be D or T" });
    return;
  }

  // Insert the result
  const [inserted] = await db
    .insert(historyTable)
    .values({ result, predictedResult: predictedResult ?? null, wasCorrect: wasCorrect ?? null })
    .returning();

  // Load current full history (all results in chronological order)
  const allHistory = await db
    .select({ result: historyTable.result })
    .from(historyTable)
    .orderBy(historyTable.id);

  const historyOutcomes = allHistory.map((h) => h.result as Outcome);

  // Live pattern learning: update pattern DB with this new result
  if (historyOutcomes.length >= 3) {
    // history before the new result = historyOutcomes.slice(0, -1)
    await updatePatterns(historyOutcomes.slice(0, -1), result as Outcome);
  }

  res.status(201).json({
    id: inserted.id,
    result: inserted.result,
    predictedResult: inserted.predictedResult ?? null,
    wasCorrect: inserted.wasCorrect ?? null,
    createdAt: inserted.createdAt.toISOString(),
  });
});

// ─── DELETE /history ──────────────────────────────────────────────────────

router.delete("/history", async (_req, res) => {
  await db.delete(historyTable);
  await db.delete(patternsTable);
  res.json({ success: true, message: "History and patterns cleared" });
});

// ─── GET /patterns ────────────────────────────────────────────────────────

router.get("/patterns", async (_req, res) => {
  const patterns = await db
    .select()
    .from(patternsTable)
    .orderBy(desc(patternsTable.totalSeen));

  res.json(
    patterns.map((p) => ({
      pattern: p.pattern,
      nextD: p.nextD,
      nextT: p.nextT,
      totalSeen: p.totalSeen,
      successRate: parseFloat(p.successRate.toFixed(3)),
      dominantNext: p.dominantNext,
      lastUpdated: p.lastUpdated.toISOString(),
    }))
  );
});

// ─── GET /stats ───────────────────────────────────────────────────────────

router.get("/stats", async (_req, res) => {
  const allHistory = await db
    .select()
    .from(historyTable)
    .orderBy(historyTable.id);

  const total = allHistory.length;
  const withPrediction = allHistory.filter((h) => h.predictedResult !== null);
  const correct = withPrediction.filter((h) => h.wasCorrect === true).length;
  const accuracy = withPrediction.length > 0
    ? parseFloat(((correct / withPrediction.length) * 100).toFixed(1))
    : 0;

  const dragonWins = allHistory.filter((h) => h.result === "D").length;
  const tigerWins = allHistory.filter((h) => h.result === "T").length;

  // Streak calc
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  if (allHistory.length > 0) {
    const last = allHistory[allHistory.length - 1].result;
    for (let i = allHistory.length - 1; i >= 0; i--) {
      if (allHistory[i].result === last) currentStreak++;
      else break;
    }
    let prev = allHistory[0].result;
    tempStreak = 1;
    for (let i = 1; i < allHistory.length; i++) {
      if (allHistory[i].result === prev) {
        tempStreak++;
        if (tempStreak > longestStreak) longestStreak = tempStreak;
      } else {
        prev = allHistory[i].result;
        tempStreak = 1;
      }
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak;
  }

  // Last 10 accuracy
  const last10 = withPrediction.slice(-10);
  const last10Correct = last10.filter((h) => h.wasCorrect === true).length;
  const last10Accuracy = last10.length > 0
    ? parseFloat(((last10Correct / last10.length) * 100).toFixed(1))
    : 0;

  const [{ count: patternCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patternsTable);

  res.json({
    totalPredictions: withPrediction.length,
    correctPredictions: correct,
    accuracy,
    dragonWins,
    tigerWins,
    dragonPercent: total > 0 ? parseFloat(((dragonWins / total) * 100).toFixed(1)) : 50,
    tigerPercent: total > 0 ? parseFloat(((tigerWins / total) * 100).toFixed(1)) : 50,
    currentStreak,
    longestStreak,
    last10Accuracy,
    patternCount,
  });
});

// ─── POST /backtest ───────────────────────────────────────────────────────

router.post("/backtest", async (req, res) => {
  const { sequence, windowSize = 5 } = req.body as {
    sequence: string[];
    windowSize?: number;
  };

  if (!Array.isArray(sequence) || sequence.length < 10) {
    res.status(400).json({ error: "sequence must have at least 10 results" });
    return;
  }

  const validSeq = sequence.filter((x) => x === "D" || x === "T") as Outcome[];
  const result = runBacktest(validSeq, windowSize);
  res.json(result);
});

export default router;
