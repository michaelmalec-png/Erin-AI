import { storage } from "../storage";
import { 
  generateWitnessResponse, 
  evaluateObjection, 
  generateFeedback 
} from "./openai";
import { 
  type TranscriptEntry, 
  type ObjectionGrounds, 
  type PerformanceMetrics, 
  type FeedbackData 
} from "@shared/schema";
import { randomUUID } from "crypto";

export class TrialEngine {
  async initializeDirectExamination(sessionId: string): Promise<TranscriptEntry[]> {
    const directExamination = [
      {
        id: randomUUID(),
        speaker: 'prosecutor' as const,
        content: "Ms. Mitchell, can you please state your name for the record?",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'witness' as const,
        content: "My name is Sarah Mitchell.",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'prosecutor' as const,
        content: "Ms. Mitchell, where were you on the evening of October 15th, 2023?",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'witness' as const,
        content: "I was walking home from work on Main Street, around 8:30 PM.",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'prosecutor' as const,
        content: "And isn't it true that you saw the defendant strike the victim with his fist?",
        timestamp: new Date().toISOString(),
        objectionable: true,
        objectionGrounds: "leading",
      },
      {
        id: randomUUID(),
        speaker: 'defense' as const,
        content: "Objection, Your Honor. Leading the witness.",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'judge' as const,
        content: "Sustained. Counselor, please rephrase.",
        timestamp: new Date().toISOString(),
        ruling: 'sustained' as const,
      },
      {
        id: randomUUID(),
        speaker: 'prosecutor' as const,
        content: "What did you observe happening between the two individuals?",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'witness' as const,
        content: "I saw the defendant approach the victim and strike him in the face with a closed fist.",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'prosecutor' as const,
        content: "How far away were you when this occurred?",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'witness' as const,
        content: "I was approximately 15 feet away, with a clear line of sight.",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'prosecutor' as const,
        content: "Were you able to clearly identify the defendant as the person who struck the victim?",
        timestamp: new Date().toISOString(),
      },
      {
        id: randomUUID(),
        speaker: 'witness' as const,
        content: "Yes, I had a clear view. The street was well-lit, and I could see his face clearly.",
        timestamp: new Date().toISOString(),
      },
    ];

    // Save all entries to the session
    for (const entry of directExamination) {
      await storage.addTranscriptEntry(sessionId, entry);
    }

    return directExamination;
  }

  async processDefenseQuestion(
    sessionId: string,
    question: string
  ): Promise<{ 
    questionEntry: TranscriptEntry; 
    witnessEntry: TranscriptEntry;
    prosecutorObjection?: TranscriptEntry;
    judgeRuling?: TranscriptEntry;
  }> {
    const session = await storage.getTrialSession(sessionId);
    if (!session) throw new Error("Trial session not found");

    const witness = await storage.getWitnessByCase(session.caseType);
    if (!witness) throw new Error("Witness not found");

    // Create question entry
    const questionEntry: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'defense',
      content: question,
      timestamp: new Date().toISOString(),
    };

    await storage.addTranscriptEntry(sessionId, questionEntry);

    // Check if prosecutor should object (random chance for objectionable questions)
    let prosecutorObjection: TranscriptEntry | undefined;
    let judgeRuling: TranscriptEntry | undefined;
    
    const shouldObject = this.shouldProsecutorObject(question);
    if (shouldObject.shouldObject) {
      prosecutorObjection = {
        id: randomUUID(),
        speaker: 'prosecutor',
        content: `Objection, Your Honor. ${shouldObject.grounds}.`,
        timestamp: new Date().toISOString(),
      };
      
      await storage.addTranscriptEntry(sessionId, prosecutorObjection);
      
      const ruling = await evaluateObjection(question, shouldObject.grounds || '');
      judgeRuling = {
        id: randomUUID(),
        speaker: 'judge',
        content: `${ruling.ruling.charAt(0).toUpperCase() + ruling.ruling.slice(1)}. ${ruling.reason}`,
        timestamp: new Date().toISOString(),
        ruling: ruling.ruling,
      };
      
      await storage.addTranscriptEntry(sessionId, judgeRuling);
      
      if (ruling.ruling === 'sustained') {
        // If sustained, witness doesn't answer the original question
        const witnessEntry: TranscriptEntry = {
          id: randomUUID(),
          speaker: 'witness',
          content: "I'll wait for the attorney to rephrase the question.",
          timestamp: new Date().toISOString(),
        };
        
        await storage.addTranscriptEntry(sessionId, witnessEntry);
        return { questionEntry, witnessEntry, prosecutorObjection, judgeRuling };
      }
    }

    // Generate witness response
    const transcript = await storage.getTranscript(sessionId);
    const recentContext = transcript
      .slice(-10) // Last 10 entries for context
      .map(entry => `${entry.speaker.toUpperCase()}: ${entry.content}`);

    const witnessResponse = await generateWitnessResponse(question, witness, recentContext);
    
    const witnessEntry: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'witness',
      content: witnessResponse,
      timestamp: new Date().toISOString(),
    };

    await storage.addTranscriptEntry(sessionId, witnessEntry);

    return { 
      questionEntry, 
      witnessEntry, 
      prosecutorObjection, 
      judgeRuling 
    };
  }

  async raiseObjection(
    sessionId: string,
    grounds: ObjectionGrounds
  ): Promise<{ objectionEntry: TranscriptEntry; judgeRuling: TranscriptEntry }> {
    const transcript = await storage.getTranscript(sessionId);
    const lastProsecutorQuestion = transcript
      .slice()
      .reverse()
      .find(entry => entry.speaker === 'prosecutor');

    if (!lastProsecutorQuestion) {
      throw new Error("No prosecutor question to object to");
    }

    const objectionEntry: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'defense',
      content: `Objection, Your Honor. ${this.getObjectionText(grounds)}.`,
      timestamp: new Date().toISOString(),
    };

    await storage.addTranscriptEntry(sessionId, objectionEntry);

    const ruling = await evaluateObjection(lastProsecutorQuestion.content, grounds);
    const judgeRuling: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'judge',
      content: `${ruling.ruling.charAt(0).toUpperCase() + ruling.ruling.slice(1)}. ${ruling.reason}`,
      timestamp: new Date().toISOString(),
      ruling: ruling.ruling,
    };

    await storage.addTranscriptEntry(sessionId, judgeRuling);

    return { objectionEntry, judgeRuling };
  }

  async generateSessionFeedback(sessionId: string): Promise<FeedbackData> {
    const session = await storage.getTrialSession(sessionId);
    if (!session) throw new Error("Trial session not found");

    const transcript = await storage.getTranscript(sessionId);
    const metrics = this.calculateMetrics(transcript);
    
    const aiAnalysis = await generateFeedback(transcript, metrics);
    
    const feedback: FeedbackData = {
      metrics,
      strengths: aiAnalysis.strengths,
      weaknesses: aiAnalysis.weaknesses,
      tips: aiAnalysis.tips,
      highlights: aiAnalysis.highlights,
    };

    await storage.saveFeedback(sessionId, feedback);
    return feedback;
  }

  private shouldProsecutorObject(question: string): { shouldObject: boolean; grounds?: string } {
    // Simple heuristics to determine if prosecutor should object
    const lowerQuestion = question.toLowerCase();
    
    if (lowerQuestion.includes("isn't it true") || 
        lowerQuestion.includes("wouldn't you say") ||
        lowerQuestion.includes("don't you think")) {
      return Math.random() > 0.3 ? { shouldObject: true, grounds: "Leading" } : { shouldObject: false };
    }
    
    if (lowerQuestion.includes(" and ") && question.includes("?")) {
      return Math.random() > 0.4 ? { shouldObject: true, grounds: "Compound question" } : { shouldObject: false };
    }
    
    if (lowerQuestion.includes("someone told you") ||
        lowerQuestion.includes("you heard that")) {
      return Math.random() > 0.5 ? { shouldObject: true, grounds: "Hearsay" } : { shouldObject: false };
    }

    return { shouldObject: false };
  }

  private calculateMetrics(transcript: TranscriptEntry[]): PerformanceMetrics {
    let objectionsCaught = 0;
    let objectionsMissed = 0;
    let sustained = 0;
    let overruled = 0;
    let totalQuestions = 0;

    transcript.forEach((entry, index) => {
      if (entry.speaker === 'defense' && entry.content.includes('?')) {
        totalQuestions++;
      }
      
      if (entry.objectionable && entry.speaker === 'prosecutor') {
        const nextEntry = transcript[index + 1];
        if (nextEntry?.speaker === 'defense' && nextEntry.content.toLowerCase().includes('objection')) {
          objectionsCaught++;
        } else {
          objectionsMissed++;
        }
      }
      
      if (entry.speaker === 'judge' && entry.ruling) {
        if (entry.ruling === 'sustained') sustained++;
        if (entry.ruling === 'overruled') overruled++;
      }
    });

    // Calculate persuasiveness based on various factors
    const objectionSuccessRate = sustained + overruled > 0 ? (sustained / (sustained + overruled)) : 0;
    const objectionCatchRate = objectionsCaught + objectionsMissed > 0 ? (objectionsCaught / (objectionsCaught + objectionsMissed)) : 1;
    
    const persuasiveness = Math.round(
      (objectionCatchRate * 40) + 
      (objectionSuccessRate * 30) + 
      (Math.min(totalQuestions / 10, 1) * 30)
    );

    return {
      objectionsCaught,
      objectionsMissed,
      sustained,
      overruled,
      persuasiveness: Math.max(50, Math.min(100, persuasiveness)),
      totalQuestions,
    };
  }

  private getObjectionText(grounds: ObjectionGrounds): string {
    switch (grounds) {
      case 'hearsay': return 'Hearsay';
      case 'leading': return 'Leading the witness';
      case 'relevance': return 'Irrelevant';
      case 'argumentative': return 'Argumentative';
      case 'compound': return 'Compound question';
      default: return 'Objection';
    }
  }
}

export const trialEngine = new TrialEngine();
