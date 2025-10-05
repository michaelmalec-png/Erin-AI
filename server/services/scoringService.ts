import type { ObjectionEvent, CrossRubricEntry, FlowMetrics, FeedbackData } from "@shared/schema";

const CLOSE_COUSINS: Record<string, Set<string>> = {
  "leading": new Set(["compound", "asked_and_answered"]),
  "hearsay": new Set(["lack_of_foundation", "best_evidence"]),
  "relevance": new Set(["403_prejudice", "waste_of_time"]),
  "argumentative": new Set(["badgering", "assumes_facts"]),
  "compound": new Set(["leading"]),
  "lack_of_foundation": new Set(["hearsay"]),
};

function groundCredit(chosen: string, correctGrounds: string[]): number {
  if (correctGrounds.includes(chosen)) {
    return 1.0;
  }
  for (const ground of correctGrounds) {
    const cousins = CLOSE_COUSINS[ground];
    if (cousins && cousins.has(chosen)) {
      return 0.6;
    }
  }
  return 0.0;
}

interface ObjectionScore {
  points: number;
  tp: number;
  fp: number;
  fn: number;
  precision: number | null;
  recall: number | null;
  f1: number | null;
  avg_time_margin_sec: number;
}

function scoreObjections(scriptEvents: ObjectionEvent[]): ObjectionScore {
  let rawPoints = 0.0;
  let maxPoints = 0.0;
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let fpStreak = 0;
  let fpPenalty = 0.0;
  let totalTimeMargins = 0;
  let timeMarginCount = 0;

  const directEvents = scriptEvents.filter(e => e.phase === "direct");

  for (const event of directEvents) {
    const limit = event.time_limit_sec;
    const weight = event.penalty_weight;
    const difficulty = event.ground_difficulty;

    maxPoints += 1.0 * 1.0 * 1.0 * difficulty * weight;

    if (event.is_objectionable) {
      if (event.user_objected && (event.time_to_object_sec ?? Infinity) <= limit) {
        tp += 1;
        const timeMargin = Math.max(0.0, limit - (event.time_to_object_sec ?? 0));
        const timingFactor = 0.5 + 0.5 * Math.min(1.0, timeMargin / limit);
        const gCredit = groundCredit(event.user_chosen_ground || "", event.correct_grounds);
        rawPoints += 1.0 * gCredit * timingFactor * difficulty * weight;
        fpStreak = 0;

        totalTimeMargins += timeMargin;
        timeMarginCount += 1;
      } else {
        fn += 1;
        fpStreak = 0;
      }
    } else {
      if (event.user_objected) {
        fp += 1;
        fpStreak += 1;
        let rawPen = 0.4 * weight;
        if (fpStreak > 1) {
          rawPen += 0.2;
        }
        fpPenalty += rawPen;
      }
    }
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : null;
  const recall = tp + fn > 0 ? tp / (tp + fn) : null;
  const f1 = precision !== null && recall !== null && precision + recall > 0 
    ? (2 * precision * recall) / (precision + recall) 
    : null;

  rawPoints = Math.max(0.0, rawPoints - fpPenalty);
  const objections60 = maxPoints > 0 ? 60.0 * (rawPoints / maxPoints) : 0.0;
  const avgTimeMargin = timeMarginCount > 0 ? totalTimeMargins / timeMarginCount : 0;

  return {
    points: objections60,
    tp,
    fp,
    fn,
    precision,
    recall,
    f1,
    avg_time_margin_sec: avgTimeMargin
  };
}

function scoreCross(crossRubric: CrossRubricEntry[]): number {
  if (!crossRubric || crossRubric.length === 0) {
    return 0.0;
  }
  const perScores = crossRubric.map(r => 
    0.4 * r.structure + 0.4 * r.control + 0.2 * r.hygiene
  );
  return 30.0 * (perScores.reduce((a, b) => a + b, 0) / perScores.length);
}

function scoreFlow(flowMetrics: FlowMetrics): number {
  const tempo = Math.max(0.0, Math.min(1.0, flowMetrics.tempo));
  const clarity = Math.max(0.0, Math.min(1.0, flowMetrics.clarity));
  return 10.0 * (0.6 * tempo + 0.4 * clarity);
}

function finalGrade(total: number): string {
  if (total >= 85) return "Expert";
  if (total >= 70) return "Skilled";
  if (total >= 50) return "Developing";
  return "Novice";
}

export function scoreRun(
  scriptEvents: ObjectionEvent[],
  crossRubric: CrossRubricEntry[],
  flowMetrics: FlowMetrics
): FeedbackData {
  const objScore = scoreObjections(scriptEvents);
  const crossScore = scoreCross(crossRubric);
  const flowScore = scoreFlow(flowMetrics);

  const total = objScore.points + crossScore + flowScore;
  const grade = finalGrade(total);

  return {
    run_id: new Date().toISOString(),
    totals: {
      score_100: Math.round(total * 10) / 10,
      grade
    },
    pillars: {
      objections_60: Math.round(objScore.points * 10) / 10,
      cross_30: Math.round(crossScore * 10) / 10,
      flow_10: Math.round(flowScore * 10) / 10
    },
    metrics: {
      tp: objScore.tp,
      fp: objScore.fp,
      fn: objScore.fn,
      precision: objScore.precision,
      recall: objScore.recall,
      f1: objScore.f1,
      avg_time_margin_sec: objScore.avg_time_margin_sec,
      objectionsCaught: objScore.tp,
      objectionsMissed: objScore.fn,
      sustained: 0,
      overruled: 0,
      persuasiveness: Math.round(total),
      totalQuestions: scriptEvents.length
    }
  };
}

export function generateHighlights(
  objScore: ObjectionScore,
  scriptEvents: ObjectionEvent[]
): { wins: string[]; fix_next: string[]; drill: string } {
  const wins: string[] = [];
  const fixNext: string[] = [];

  if (objScore.tp > 0 && objScore.precision && objScore.precision > 0.8) {
    wins.push(`Strong objection accuracy with ${Math.round(objScore.precision * 100)}% precision`);
  }

  if (objScore.avg_time_margin_sec > 3) {
    wins.push(`Excellent timing - averaging ${objScore.avg_time_margin_sec.toFixed(1)}s margin before deadline`);
  }

  if (objScore.fn > 0) {
    fixNext.push(`Missed ${objScore.fn} objectionable question${objScore.fn > 1 ? 's' : ''}`);
  }

  if (objScore.fp > 1) {
    fixNext.push(`${objScore.fp} unnecessary objections on neutral questions`);
  }

  const hearsayEvents = scriptEvents.filter(e => 
    e.is_objectionable && e.correct_grounds.includes("hearsay")
  );
  const hearsayMissed = hearsayEvents.filter(e => !e.user_objected).length;

  let drill = "Review objection grounds and practice quick recognition";
  if (hearsayMissed > 0) {
    drill = "2-minute rapid-fire hearsay grounds recognition";
  } else if (objScore.fp > objScore.tp) {
    drill = "Practice distinguishing objectionable from permissible questions";
  } else if (objScore.avg_time_margin_sec < 1) {
    drill = "Speed drills - recognize and object within 2 seconds";
  }

  return { wins, fix_next: fixNext, drill };
}
