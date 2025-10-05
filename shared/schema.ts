import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  organization: text("organization"),
  barLicenseNumber: text("bar_license_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const trialSessions = pgTable("trial_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  jurisdiction: text("jurisdiction").notNull(),
  caseType: text("case_type").notNull(),
  role: text("role").notNull(),
  trialType: text("trial_type").notNull(),
  phase: text("phase").notNull(),
  difficulty: text("difficulty").notNull(),
  transcript: jsonb("transcript").notNull().default('[]'),
  directExamQuestions: jsonb("direct_exam_questions").default('[]'),
  currentQuestionIndex: text("current_question_index").default('0'),
  objectionEvents: jsonb("objection_events").default('[]'),
  crossRubric: jsonb("cross_rubric").default('[]'),
  flowMetrics: jsonb("flow_metrics"),
  feedback: jsonb("feedback"),
  score: text("score"),
  skillRating: text("skill_rating"),
  status: text("status").notNull().default('active'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const witnesses = pgTable("witnesses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  role: text("role").notNull(),
  personality: jsonb("personality").notNull().default('[]'),
  background: text("background").notNull(),
  caseBackground: text("case_background").notNull(),
  witnessStatement: text("witness_statement").notNull(),
  facts: jsonb("facts").notNull().default('{}'),
  caseType: text("case_type").notNull(),
});

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const registerUserSchema = insertUserSchema.extend({
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string().min(8),
  organization: z.string().optional(),
  barLicenseNumber: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const loginUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const insertTrialSessionSchema = createInsertSchema(trialSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  userId: true,
  transcript: true,
  feedback: true,
  score: true,
  skillRating: true,
  status: true,
});

export const insertWitnessSchema = createInsertSchema(witnesses).omit({
  id: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertTrialSession = z.infer<typeof insertTrialSessionSchema>;
export type TrialSession = typeof trialSessions.$inferSelect;
export type InsertWitness = z.infer<typeof insertWitnessSchema>;
export type Witness = typeof witnesses.$inferSelect;

// Trial-specific types
export type TranscriptEntry = {
  id: string;
  speaker: 'prosecutor' | 'defense' | 'witness' | 'judge';
  content: string;
  timestamp: string;
  objectionable?: boolean;
  objectionGrounds?: string;
  ruling?: 'sustained' | 'overruled';
};

export type ObjectionGrounds = 'hearsay' | 'leading' | 'relevance' | 'argumentative' | 'compound' | 
  'asked_and_answered' | 'lack_of_foundation' | 'best_evidence' | '403_prejudice' | 
  'waste_of_time' | 'badgering' | 'assumes_facts';

export type TrialPhase = 'direct' | 'cross';

export type WitnessPersonality = 'confident' | 'evasive' | 'emotional';

export type ObjectionEvent = {
  question_id: string;
  phase: 'direct' | 'cross';
  question: string;
  is_objectionable: boolean;
  correct_grounds: string[];
  user_objected: boolean;
  user_chosen_ground?: string;
  time_to_object_sec?: number;
  time_limit_sec: number;
  ground_difficulty: number;
  penalty_weight: number;
};

export type CrossRubricEntry = {
  structure: number;
  control: number;
  hygiene: number;
};

export type FlowMetrics = {
  tempo: number;
  clarity: number;
};

export type PerformanceMetrics = {
  objectionsCaught: number;
  objectionsMissed: number;
  sustained: number;
  overruled: number;
  persuasiveness: number;
  totalQuestions: number;
  tp?: number;
  fp?: number;
  fn?: number;
  precision?: number | null;
  recall?: number | null;
  f1?: number | null;
  avg_time_margin_sec?: number;
};

export type FeedbackData = {
  run_id?: string;
  totals?: {
    score_100: number;
    grade: string;
  };
  pillars?: {
    objections_60: number;
    cross_30: number;
    flow_10: number;
  };
  metrics?: PerformanceMetrics;
  highlights?: {
    wins: string[];
    fix_next: string[];
    drill: string;
  };
  strengths?: string[];
  weaknesses?: string[];
  tips?: string[];
  legacy_highlights?: Array<{
    transcriptId: string;
    type: 'strength' | 'weakness';
    reason: string;
  }>;
};
