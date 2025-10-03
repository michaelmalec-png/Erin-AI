import { 
  type User, 
  type InsertUser, 
  type TrialSession, 
  type InsertTrialSession, 
  type Witness, 
  type InsertWitness,
  type TranscriptEntry,
  type FeedbackData
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Trial session methods
  createTrialSession(session: InsertTrialSession): Promise<TrialSession>;
  getTrialSession(id: string): Promise<TrialSession | undefined>;
  updateTrialSession(id: string, updates: Partial<TrialSession>): Promise<TrialSession | undefined>;
  
  // Witness methods
  getWitnessByCase(caseType: string): Promise<Witness | undefined>;
  getAllWitnesses(): Promise<Witness[]>;
  createWitness(witness: InsertWitness): Promise<Witness>;
  
  // Transcript methods
  addTranscriptEntry(sessionId: string, entry: TranscriptEntry): Promise<void>;
  getTranscript(sessionId: string): Promise<TranscriptEntry[]>;
  
  // Feedback methods
  saveFeedback(sessionId: string, feedback: FeedbackData): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private trialSessions: Map<string, TrialSession>;
  private witnesses: Map<string, Witness>;

  constructor() {
    this.users = new Map();
    this.trialSessions = new Map();
    this.witnesses = new Map();
    this.initializeWitnesses();
  }

  private initializeWitnesses() {
    // Initialize default witnesses for different case types
    const assaultWitness: Witness = {
      id: randomUUID(),
      name: "Sarah Mitchell",
      role: "Eyewitness to the incident",
      personality: ["confident", "slightly_evasive"],
      background: "I was walking home from work when I witnessed the altercation. I saw everything clearly from about 15 feet away.",
      facts: {
        timeLeft: "8:15 PM",
        location: "Main Street",
        distance: "approximately 15 feet",
        lighting: "street was well-lit",
        weather: "clear evening",
        visibility: "clear line of sight",
        certainty: "very certain about identification",
        previousStatement: "gave statement to police same night"
      },
      caseType: "Assault"
    };

    this.witnesses.set(assaultWitness.id, assaultWitness);
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Trial session methods
  async createTrialSession(session: InsertTrialSession): Promise<TrialSession> {
    const id = randomUUID();
    const now = new Date();
    const trialSession: TrialSession = {
      ...session,
      userId: session.userId || null,
      id,
      transcript: [],
      feedback: null,
      score: null,
      skillRating: null,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    this.trialSessions.set(id, trialSession);
    return trialSession;
  }

  async getTrialSession(id: string): Promise<TrialSession | undefined> {
    return this.trialSessions.get(id);
  }

  async updateTrialSession(id: string, updates: Partial<TrialSession>): Promise<TrialSession | undefined> {
    const session = this.trialSessions.get(id);
    if (!session) return undefined;

    const updatedSession = {
      ...session,
      ...updates,
      updatedAt: new Date(),
    };
    this.trialSessions.set(id, updatedSession);
    return updatedSession;
  }

  // Witness methods
  async getWitnessByCase(caseType: string): Promise<Witness | undefined> {
    return Array.from(this.witnesses.values()).find(
      witness => witness.caseType === caseType
    );
  }

  async getAllWitnesses(): Promise<Witness[]> {
    return Array.from(this.witnesses.values());
  }

  async createWitness(witness: InsertWitness): Promise<Witness> {
    const id = randomUUID();
    const newWitness: Witness = { 
      ...witness, 
      id,
      personality: witness.personality || [],
      facts: witness.facts || {}
    };
    this.witnesses.set(id, newWitness);
    return newWitness;
  }

  // Transcript methods
  async addTranscriptEntry(sessionId: string, entry: TranscriptEntry): Promise<void> {
    const session = this.trialSessions.get(sessionId);
    if (!session) return;

    const transcript = Array.isArray(session.transcript) ? session.transcript : [];
    transcript.push(entry);

    await this.updateTrialSession(sessionId, { transcript });
  }

  async getTranscript(sessionId: string): Promise<TranscriptEntry[]> {
    const session = this.trialSessions.get(sessionId);
    return Array.isArray(session?.transcript) ? session.transcript : [];
  }

  // Feedback methods
  async saveFeedback(sessionId: string, feedback: FeedbackData): Promise<void> {
    await this.updateTrialSession(sessionId, { 
      feedback,
      score: feedback.metrics.persuasiveness.toString(),
      skillRating: this.calculateSkillRating(feedback.metrics)
    });
  }

  private calculateSkillRating(metrics: { persuasiveness: number }): string {
    const score = metrics.persuasiveness;
    if (score >= 90) return "Expert";
    if (score >= 70) return "Skilled";
    return "Novice";
  }
}

export const storage = new MemStorage();
