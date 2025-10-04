import { 
  type User, 
  type InsertUser, 
  type TrialSession, 
  type InsertTrialSession, 
  type Witness, 
  type InsertWitness,
  type TranscriptEntry,
  type FeedbackData,
  users,
  trialSessions,
  witnesses
} from "@shared/schema";
import { randomUUID } from "crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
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

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const user: User = { 
      ...insertUser, 
      id,
      password: hashedPassword,
      organization: insertUser.organization || null,
      barLicenseNumber: insertUser.barLicenseNumber || null,
      createdAt: new Date(),
    };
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

export class DbStorage implements IStorage {
  private initialized: Promise<void>;

  constructor() {
    this.initialized = this.initializeWitnesses();
  }

  private async initializeWitnesses(): Promise<void> {
    try {
      const allWitnesses = await db.select().from(witnesses);
      
      const witnessData = [
        {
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
        },
        {
          name: "Marcus Chen",
          role: "Store owner and alleged victim",
          personality: ["nervous", "detail_oriented"],
          background: "I've owned Chen's Electronics for 12 years. I was working the closing shift when the theft occurred.",
          facts: {
            itemStolen: "iPhone 15 Pro Max valued at $1,199",
            timeOfIncident: "approximately 9:45 PM on October 15th",
            securityFootage: "captured defendant entering store",
            witnessedDirectly: "saw defendant near display case",
            priorThefts: "had 3 thefts in past 6 months",
            identificationMethod: "reviewed security footage",
            reportedWhen: "called police immediately",
            storeLocation: "corner of 5th and Market Street"
          },
          caseType: "Theft"
        },
        {
          name: "Dr. Patricia Rodriguez",
          role: "Chief Financial Officer and alleged victim",
          personality: ["professional", "analytical"],
          background: "I served as CFO at TechVenture Inc. for 8 years before discovering the financial irregularities.",
          facts: {
            amountEmbezzled: "$2.4 million over 18-month period",
            discoveryMethod: "routine quarterly audit",
            falsifiedDocuments: "invoices from shell companies",
            timeframe: "January 2023 through June 2024",
            defendantPosition: "Senior Accounting Manager with full system access",
            bankAccounts: "traced to offshore accounts in defendant's name",
            documentationEvidence: "email correspondence and wire transfers",
            internalControls: "defendant had override authority"
          },
          caseType: "Fraud"
        },
        {
          name: "Officer James Rodriguez",
          role: "Arresting police officer",
          personality: ["by_the_book", "observant"],
          background: "I've been a patrol officer for 7 years. I conducted a routine traffic stop that led to the arrest.",
          facts: {
            stopReason: "broken tail light on vehicle",
            stopTime: "2:30 AM on Highway 101",
            searchConsent: "defendant consented to vehicle search",
            itemsFound: "127 grams of cocaine in center console",
            packagingDescription: "in individual bags suggesting distribution",
            additionalItems: "digital scale and $3,400 in small bills",
            defendantStatement: "claimed he didn't know drugs were there",
            vehicleOwnership: "registered to defendant",
            priorRecord: "defendant had no prior arrests"
          },
          caseType: "Drug Possession"
        }
      ];

      for (const witness of witnessData) {
        const exists = allWitnesses.find(w => w.caseType === witness.caseType);
        if (!exists) {
          await db.insert(witnesses).values(witness);
        }
      }
    } catch (error) {
      console.error("Failed to initialize witnesses:", error);
      throw error;
    }
  }

  private async ensureInitialized(): Promise<void> {
    await this.initialized;
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const result = await db.insert(users).values({
      ...insertUser,
      password: hashedPassword,
    }).returning();
    return result[0];
  }

  // Trial session methods
  async createTrialSession(session: InsertTrialSession): Promise<TrialSession> {
    const result = await db.insert(trialSessions).values({
      ...session,
      userId: session.userId || null,
    }).returning();
    return result[0];
  }

  async getTrialSession(id: string): Promise<TrialSession | undefined> {
    const result = await db.select().from(trialSessions).where(eq(trialSessions.id, id));
    return result[0];
  }

  async updateTrialSession(id: string, updates: Partial<TrialSession>): Promise<TrialSession | undefined> {
    const result = await db.update(trialSessions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(trialSessions.id, id))
      .returning();
    return result[0];
  }

  // Witness methods
  async getWitnessByCase(caseType: string): Promise<Witness | undefined> {
    await this.ensureInitialized();
    const result = await db.select().from(witnesses).where(eq(witnesses.caseType, caseType));
    return result[0];
  }

  async getAllWitnesses(): Promise<Witness[]> {
    await this.ensureInitialized();
    return await db.select().from(witnesses);
  }

  async createWitness(witness: InsertWitness): Promise<Witness> {
    await this.ensureInitialized();
    const result = await db.insert(witnesses).values({
      ...witness,
      personality: witness.personality || [],
      facts: witness.facts || {}
    }).returning();
    return result[0];
  }

  // Transcript methods
  async addTranscriptEntry(sessionId: string, entry: TranscriptEntry): Promise<void> {
    const session = await this.getTrialSession(sessionId);
    if (!session) return;

    const transcript = Array.isArray(session.transcript) ? session.transcript as TranscriptEntry[] : [];
    transcript.push(entry);

    await this.updateTrialSession(sessionId, { transcript });
  }

  async getTranscript(sessionId: string): Promise<TranscriptEntry[]> {
    const session = await this.getTrialSession(sessionId);
    return Array.isArray(session?.transcript) ? session.transcript as TranscriptEntry[] : [];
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

export const storage = new DbStorage();
