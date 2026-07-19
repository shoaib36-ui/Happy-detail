/**
 * Dragon Tiger Prediction Engine
 * Multi-layer AI system:
 * 1. Pattern Database Layer  — tracks 2-5 card sequences + success rates
 * 2. Streak / Break Layer    — detects streaks and computes break probability
 * 3. Frequency Layer         — global D/T frequency bias
 * 4. Recency Layer           — weights recent results more
 * 5. Alternation Layer       — detects alternating patterns (D,T,D,T)
 * 6. Weighted Scoring        — combines all layers into final confidence
 */

import type { Pattern } from "@workspace/db";

export type Outcome = "D" | "T";

export interface Signal {
  name: string;
  value: string;
  weight: number;
  direction: "D" | "T" | "NEUTRAL";
}

export interface PatternSignal {
  pattern: string;
  prediction: Outcome;
  successRate: number;
  sampleSize: number;
  weight: number;
}

export interface StreakInfo {
  current: Outcome;
  length: number;
  breakProbability: number;
}

export interface PredictionResult {
  prediction: Outcome;
  confidence: number;
  confidenceLabel: string;
  signals: Signal[];
  topPatterns: PatternSignal[];
  streakInfo: StreakInfo;
  aiLayerScore: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function opposite(o: Outcome): Outcome {
  return o === "D" ? "T" : "D";
}

function clamp(v: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

// ─── Layer 1: Pattern Matching ───────────────────────────────────────────────

function patternLayer(
  history: Outcome[],
  patternMap: Map<string, Pattern>
): { score: number; topPatterns: PatternSignal[] } {
  if (history.length < 2) return { score: 0, topPatterns: [] };

  const signals: PatternSignal[] = [];

  // Try patterns of length 2, 3, 4, 5 — longer = higher weight
  const lengths = [2, 3, 4, 5];
  const lengthWeights: Record<number, number> = { 2: 0.5, 3: 0.7, 4: 0.85, 5: 1.0 };

  for (const len of lengths) {
    if (history.length < len) continue;
    const seq = history.slice(-len).join(",");
    const pat = patternMap.get(seq);
    if (!pat || pat.totalSeen < 3) continue;

    const rate = pat.successRate;
    const sampleWeight = Math.min(1, pat.totalSeen / 20); // max weight at 20+ samples
    const baseWeight = lengthWeights[len] * sampleWeight;

    signals.push({
      pattern: seq,
      prediction: pat.dominantNext as Outcome,
      successRate: rate,
      sampleSize: pat.totalSeen,
      weight: baseWeight,
    });
  }

  if (signals.length === 0) return { score: 0, topPatterns: [] };

  // Weighted vote
  let dScore = 0, tScore = 0, totalWeight = 0;
  for (const s of signals) {
    const w = s.weight * s.successRate;
    totalWeight += w;
    if (s.prediction === "D") dScore += w;
    else tScore += w;
  }

  const score = totalWeight > 0 ? (dScore - tScore) / totalWeight : 0;

  return {
    score: clamp(score, -1, 1),
    topPatterns: signals.sort((a, b) => b.weight * b.successRate - a.weight * a.successRate).slice(0, 3),
  };
}

// ─── Layer 2: Streak Analysis ─────────────────────────────────────────────

function streakLayer(history: Outcome[]): { score: number; streakInfo: StreakInfo } {
  if (history.length === 0) {
    return {
      score: 0,
      streakInfo: { current: "D", length: 0, breakProbability: 0.5 },
    };
  }

  const last = history[history.length - 1];
  let len = 1;
  for (let i = history.length - 2; i >= 0; i--) {
    if (history[i] === last) len++;
    else break;
  }

  // Streak break probability increases non-linearly
  // Empirically streaks >4 have higher reversal tendency in card games
  const breakProb = Math.min(0.95, 0.3 + (len - 1) * 0.13);

  // Score: positive = Dragon, negative = Tiger
  // If streak is long, predict break (opposite)
  const breakDir = opposite(last);
  const breakScore = breakProb - 0.5; // positive means "break is likely"

  // Direction of score: if break → opposite of current streak
  const score = breakDir === "D" ? breakScore : -breakScore;

  return {
    score: clamp(score, -1, 1),
    streakInfo: { current: last, length: len, breakProbability: breakProb },
  };
}

// ─── Layer 3: Global Frequency ────────────────────────────────────────────

function frequencyLayer(history: Outcome[]): number {
  if (history.length < 5) return 0;

  // Use last 30 results for recency
  const window = history.slice(-30);
  const dCount = window.filter((x) => x === "D").length;
  const tCount = window.length - dCount;

  // If Tiger is over-represented, predict Dragon (regression to mean)
  const bias = (tCount - dCount) / window.length; // positive = Tiger heavy → predict Dragon
  return clamp(bias * 0.6, -1, 1);
}

// ─── Layer 4: Recency Weighted Frequency ──────────────────────────────────

function recencyLayer(history: Outcome[]): number {
  if (history.length < 3) return 0;

  const window = history.slice(-10);
  let dScore = 0, tScore = 0, totalWeight = 0;

  for (let i = 0; i < window.length; i++) {
    const w = (i + 1) / window.length; // more recent = higher weight
    totalWeight += w;
    if (window[i] === "D") dScore += w;
    else tScore += w;
  }

  // Predict continuation of recent trend
  const score = (dScore - tScore) / totalWeight;
  return clamp(score * 0.4, -1, 1);
}

// ─── Layer 5: Alternation Detection ──────────────────────────────────────

function alternationLayer(history: Outcome[]): number {
  if (history.length < 4) return 0;

  const last4 = history.slice(-4);
  let alternating = true;
  for (let i = 1; i < last4.length; i++) {
    if (last4[i] === last4[i - 1]) { alternating = false; break; }
  }

  if (!alternating) return 0;

  // If alternating, predict opposite of last
  const nextExpected = opposite(last4[last4.length - 1]);
  return nextExpected === "D" ? 0.6 : -0.6;
}

// ─── Master Combine ───────────────────────────────────────────────────────

export function computePrediction(
  history: Outcome[],
  patternMap: Map<string, Pattern>
): PredictionResult {
  // Layer weights
  const W = {
    pattern: 0.40,
    streak: 0.20,
    frequency: 0.15,
    recency: 0.15,
    alternation: 0.10,
  };

  const { score: patternScore, topPatterns } = patternLayer(history, patternMap);
  const { score: streakScore, streakInfo } = streakLayer(history);
  const freqScore = frequencyLayer(history);
  const recencyScore = recencyLayer(history);
  const altScore = alternationLayer(history);

  // Combined weighted score: positive = Dragon, negative = Tiger
  const aiLayerScore =
    patternScore * W.pattern +
    streakScore * W.streak +
    freqScore * W.frequency +
    recencyScore * W.recency +
    altScore * W.alternation;

  const prediction: Outcome = aiLayerScore >= 0 ? "D" : "T";

  // ─── Confidence Calculation ─────────────────────────────────────────────
  // Base confidence from absolute score strength
  const rawConfidence = Math.abs(aiLayerScore);

  // Bonus for pattern agreement (all layers pointing same direction)
  const scores = [patternScore, streakScore, freqScore, recencyScore, altScore];
  const agreements = scores.filter((s) => s > 0).length;
  const disagreements = scores.filter((s) => s < 0).length;
  const consensusBonus = prediction === "D"
    ? (agreements - disagreements) * 0.04
    : (disagreements - agreements) * 0.04;

  // Pattern sample size bonus
  const patternBonus = topPatterns.length > 0
    ? Math.min(0.1, topPatterns[0].sampleSize / 200)
    : 0;

  const confidence = clamp(rawConfidence + Math.max(0, consensusBonus) + patternBonus, 0, 1);
  const confidencePct = Math.round(50 + confidence * 45); // maps 0-1 → 50-95

  const confidenceLabel =
    confidencePct >= 85 ? "Very High"
    : confidencePct >= 70 ? "High"
    : confidencePct >= 60 ? "Medium"
    : "Low";

  // ─── Signals for UI ─────────────────────────────────────────────────────
  const signals: Signal[] = [
    {
      name: "Pattern Database",
      value: topPatterns.length > 0
        ? `${topPatterns.length} match${topPatterns.length > 1 ? "es" : ""} found`
        : "No pattern found",
      weight: W.pattern,
      direction: patternScore > 0.05 ? "D" : patternScore < -0.05 ? "T" : "NEUTRAL",
    },
    {
      name: "Streak Analysis",
      value: streakInfo.length > 0
        ? `${streakInfo.current} streak ×${streakInfo.length} (${Math.round(streakInfo.breakProbability * 100)}% break)`
        : "No streak",
      weight: W.streak,
      direction: streakScore > 0.05 ? "D" : streakScore < -0.05 ? "T" : "NEUTRAL",
    },
    {
      name: "Frequency Bias",
      value: history.length >= 5
        ? `${history.slice(-30).filter((x) => x === "D").length}D / ${history.slice(-30).filter((x) => x === "T").length}T (last ${Math.min(30, history.length)})`
        : "Not enough data",
      weight: W.frequency,
      direction: freqScore > 0.05 ? "D" : freqScore < -0.05 ? "T" : "NEUTRAL",
    },
    {
      name: "Recency Trend",
      value: history.length >= 3
        ? `Last 10: ${history.slice(-10).filter((x) => x === "D").length}D-${history.slice(-10).filter((x) => x === "T").length}T`
        : "Not enough data",
      weight: W.recency,
      direction: recencyScore > 0.05 ? "D" : recencyScore < -0.05 ? "T" : "NEUTRAL",
    },
    {
      name: "Alternation Pattern",
      value: altScore !== 0 ? "Detected" : "Not detected",
      weight: W.alternation,
      direction: altScore > 0.05 ? "D" : altScore < -0.05 ? "T" : "NEUTRAL",
    },
  ];

  return {
    prediction,
    confidence: confidencePct,
    confidenceLabel,
    signals,
    topPatterns,
    streakInfo,
    aiLayerScore: parseFloat(aiLayerScore.toFixed(4)),
  };
}

// ─── Backtesting ──────────────────────────────────────────────────────────

export interface BacktestRound {
  round: number;
  history: string;
  predicted: Outcome;
  actual: Outcome;
  correct: boolean;
  confidence: number;
}

export interface BacktestResult {
  totalRounds: number;
  correct: number;
  accuracy: number;
  dragonAccuracy: number;
  tigerAccuracy: number;
  roundResults: BacktestRound[];
}

export function runBacktest(
  sequence: Outcome[],
  windowSize = 5
): BacktestResult {
  const rounds: BacktestRound[] = [];
  // Build pattern map from scratch as we go (live learning simulation)
  const dynamicPatternMap = new Map<string, Pattern>();

  let dragonCorrect = 0, dragonTotal = 0;
  let tigerCorrect = 0, tigerTotal = 0;

  for (let i = windowSize; i < sequence.length; i++) {
    const historySlice = sequence.slice(0, i);
    const actual = sequence[i];

    const result = computePrediction(historySlice, dynamicPatternMap);
    const correct = result.prediction === actual;

    if (actual === "D") {
      dragonTotal++;
      if (correct) dragonCorrect++;
    } else {
      tigerTotal++;
      if (correct) tigerCorrect++;
    }

    rounds.push({
      round: i - windowSize + 1,
      history: historySlice.slice(-windowSize).join(","),
      predicted: result.prediction,
      actual,
      correct,
      confidence: result.confidence,
    });

    // Live learning: update dynamic pattern map after each round
    updateDynamicPatterns(historySlice, actual, dynamicPatternMap);
  }

  const totalRounds = rounds.length;
  const correct = rounds.filter((r) => r.correct).length;

  return {
    totalRounds,
    correct,
    accuracy: totalRounds > 0 ? parseFloat(((correct / totalRounds) * 100).toFixed(1)) : 0,
    dragonAccuracy: dragonTotal > 0 ? parseFloat(((dragonCorrect / dragonTotal) * 100).toFixed(1)) : 0,
    tigerAccuracy: tigerTotal > 0 ? parseFloat(((tigerCorrect / tigerTotal) * 100).toFixed(1)) : 0,
    roundResults: rounds,
  };
}

function updateDynamicPatterns(
  history: Outcome[],
  actual: Outcome,
  patternMap: Map<string, Pattern>
) {
  for (let len = 2; len <= 5; len++) {
    if (history.length < len) continue;
    const seq = history.slice(-len).join(",");
    const existing = patternMap.get(seq);
    const nextD = (existing?.nextD ?? 0) + (actual === "D" ? 1 : 0);
    const nextT = (existing?.nextT ?? 0) + (actual === "T" ? 1 : 0);
    const totalSeen = nextD + nextT;
    const dominantNext: Outcome = nextD >= nextT ? "D" : "T";
    const successRate = Math.max(nextD, nextT) / totalSeen;

    patternMap.set(seq, {
      id: 0,
      pattern: seq,
      nextD,
      nextT,
      totalSeen,
      successRate,
      dominantNext,
      lastUpdated: new Date(),
    });
  }
}
