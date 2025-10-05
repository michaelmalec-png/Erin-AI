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
      caseBackground: "On the evening of March 15th at approximately 8:15 PM, an altercation occurred outside Murphy's Bar on Main Street in downtown. According to police reports, the defendant, Marcus Johnson, allegedly struck the victim, David Thompson, with his fist during a heated argument that escalated from a minor dispute over a parking space. The victim sustained a broken nose and lacerations requiring medical attention. Security camera footage from nearby businesses captured portions of the incident, though the angle and lighting conditions have raised questions about the clarity of the identification.\n\nThe confrontation began when Thompson accused Johnson of taking his parking spot. Witnesses reported hearing raised voices and seeing both men engaged in an aggressive verbal exchange for several minutes before physical contact occurred. The defendant claims he acted in self-defense after Thompson shoved him first, but the prosecution argues that Johnson threw the first punch and used excessive force. Thompson was transported to County General Hospital where he received treatment for facial injuries. Police arrested Johnson at the scene, and he has been charged with aggravated assault.",
      witnessStatement: "I was walking home from my shift at the coffee shop when I heard two men shouting near the bar. I stopped about fifteen feet away on the sidewalk because the argument sounded intense. The street was well-lit from the streetlamps and the bar's neon signs, so I could see both men clearly. I watched as the taller man in the dark jacket suddenly swung his fist and hit the other man in the face. The man who got hit stumbled backward and fell against a parked car, holding his face. I immediately called 911 because I could see he was bleeding.",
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
      directExamQuestions: [],
      currentQuestionIndex: '0',
      objectionEvents: [],
      crossRubric: [],
      flowMetrics: null,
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
    const score = feedback.totals?.score_100 || feedback.metrics?.persuasiveness || 0;
    const grade = feedback.totals?.grade || this.calculateSkillRating(score);
    
    await this.updateTrialSession(sessionId, { 
      feedback,
      score: score.toString(),
      skillRating: grade
    });
  }

  private calculateSkillRating(score: number): string {
    if (score >= 85) return "Expert";
    if (score >= 70) return "Skilled";
    if (score >= 50) return "Developing";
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
          caseBackground: "On the evening of March 15th at approximately 8:15 PM, an altercation occurred outside Murphy's Bar on Main Street in downtown. According to police reports, the defendant, Marcus Johnson, allegedly struck the victim, David Thompson, with his fist during a heated argument that escalated from a minor dispute over a parking space. The victim sustained a broken nose and lacerations requiring medical attention. Security camera footage from nearby businesses captured portions of the incident, though the angle and lighting conditions have raised questions about the clarity of the identification.\n\nThe confrontation began when Thompson accused Johnson of taking his parking spot. Witnesses reported hearing raised voices and seeing both men engaged in an aggressive verbal exchange for several minutes before physical contact occurred. The defendant claims he acted in self-defense after Thompson shoved him first, but the prosecution argues that Johnson threw the first punch and used excessive force. Thompson was transported to County General Hospital where he received treatment for facial injuries. Police arrested Johnson at the scene, and he has been charged with aggravated assault.",
          witnessStatement: "I was walking home from my shift at the coffee shop when I heard two men shouting near the bar. I stopped about fifteen feet away on the sidewalk because the argument sounded intense. The street was well-lit from the streetlamps and the bar's neon signs, so I could see both men clearly. I watched as the taller man in the dark jacket suddenly swung his fist and hit the other man in the face. The man who got hit stumbled backward and fell against a parked car, holding his face. I immediately called 911 because I could see he was bleeding.",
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
          caseBackground: "On October 15th at approximately 9:45 PM, Chen's Electronics on the corner of 5th and Market Street experienced a theft of high-value merchandise. Store owner Marcus Chen reported that an iPhone 15 Pro Max valued at $1,199 was stolen from the display case near the front of the store. Security camera footage captured a person matching the defendant's description, Jennifer Hayes, entering the store at 9:42 PM, browsing near the smartphone display, and leaving at 9:51 PM. Chen noticed the missing phone during his closing inventory check at 10:15 PM and immediately contacted police.\n\nThe defendant was apprehended two days later when she attempted to sell an iPhone matching the stolen device's serial number at a pawn shop. Hayes claims she purchased the phone from someone on the street and had no knowledge it was stolen. However, the prosecution has presented the security footage, timestamped inventory logs, and the recovered phone with matching serial numbers as evidence. The store had experienced three prior thefts in the past six months, prompting Chen to upgrade his security camera system just two weeks before this incident.",
          witnessStatement: "I was working alone that night because my assistant had called in sick. Around 9:45 PM, a woman came into the store and spent several minutes looking at our smartphone display. I greeted her and asked if she needed help, but she said she was just browsing. I went to help another customer at the register, and when I looked back, she was gone. When I did my closing inventory at 10:15, I discovered that the iPhone 15 Pro Max from the display case was missing. I immediately checked our security footage and saw the same woman who had been browsing earlier.",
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
          caseBackground: "Between January 2023 and June 2024, TechVenture Inc. lost approximately $2.4 million through a sophisticated embezzlement scheme allegedly orchestrated by Senior Accounting Manager Robert Mitchell. Dr. Patricia Rodriguez, the company's CFO, discovered the fraud during a routine quarterly audit when she noticed inconsistencies in vendor payment records. Further investigation revealed a pattern of falsified invoices from shell companies that Mitchell had created, with payments being wired to offshore bank accounts traced back to him. Mitchell had full system access and override authority for financial controls, which he exploited to approve fraudulent transactions without triggering standard review protocols.\n\nThe scheme involved creating fake vendor invoices for IT services and consulting fees that appeared legitimate on the surface. Mitchell would approve these invoices himself, bypassing the normal two-person verification process by using his override credentials. Email correspondence recovered from his work computer showed communication with the shell companies using his personal email account. Bank records demonstrate that funds wired to these companies were subsequently transferred to offshore accounts in Mitchell's name. The company has filed criminal charges and is pursuing both criminal prosecution and civil recovery of the embezzled funds.",
          witnessStatement: "During our routine quarterly audit in June 2024, I noticed several large payments to vendors I didn't recognize. When I asked Robert Mitchell about them, since he managed vendor relationships, he assured me they were legitimate IT consulting contracts. Something felt off, so I dug deeper and discovered these vendors had no physical addresses and their incorporation dates coincided with our first payments to them. I traced the payment patterns and found over $2.4 million had been paid to these shell companies over eighteen months. When I confronted the bank records and email evidence, it became clear that Robert had created an elaborate scheme using his system access to funnel company money into his own offshore accounts.",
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
          caseBackground: "In the early morning hours of September 8th at approximately 2:30 AM, Officer James Rodriguez conducted a routine traffic stop on Highway 101 after observing a vehicle with a broken tail light. The driver, identified as Michael Torres, was cooperative during the initial stop and provided his license and registration. Upon approaching the vehicle, Officer Rodriguez noticed the defendant appeared nervous and was sweating despite the cool night air. When asked about his travel plans, Torres gave inconsistent answers about where he was coming from and where he was headed. Officer Rodriguez requested permission to search the vehicle, and Torres consented.\n\nDuring the search, Officer Rodriguez discovered 127 grams of cocaine in the center console, packaged in individual bags consistent with distribution rather than personal use. Additionally, he found a digital scale with white powder residue and $3,400 in cash, primarily in small bills. Torres claimed he had borrowed the car from a friend and had no knowledge of the drugs. However, vehicle registration records show the car was registered to Torres, and the keys were on a keychain with his name. Torres had no prior criminal record. He has been charged with possession with intent to distribute a controlled substance.",
          witnessStatement: "I pulled the vehicle over at 2:30 AM for a broken tail light on the passenger side. When I approached the driver, he seemed extremely nervous and was sweating heavily. I asked him routine questions about where he was traveling, and his answers were inconsistent and evasive. Based on his behavior and my seven years of experience, I suspected there might be contraband in the vehicle. I asked for permission to search the car, and Mr. Torres consented. In the center console, I found bags of white powder that field tested positive for cocaine, along with a digital scale and a large amount of cash in small denominations.",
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
    const score = feedback.totals?.score_100 || feedback.metrics?.persuasiveness || 0;
    const grade = feedback.totals?.grade || this.calculateSkillRating(score);
    
    await this.updateTrialSession(sessionId, { 
      feedback,
      score: score.toString(),
      skillRating: grade
    });
  }

  private calculateSkillRating(score: number): string {
    if (score >= 85) return "Expert";
    if (score >= 70) return "Skilled";
    if (score >= 50) return "Developing";
    return "Novice";
  }
}

export const storage = new DbStorage();
