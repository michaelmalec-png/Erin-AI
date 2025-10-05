import { storage } from "../storage";
import { 
  generateDirectExamQuestions,
  generateObjectionEvents,
  generateWitnessResponse, 
  evaluateObjection, 
  generateFeedback 
} from "./openai";
import { 
  type TranscriptEntry, 
  type ObjectionGrounds, 
  type ObjectionEvent,
  type PerformanceMetrics, 
  type FeedbackData 
} from "@shared/schema";
import { randomUUID } from "crypto";
import { scoreRun, generateHighlights } from "./scoringService";

export class TrialEngine {
  async initializeDirectExamination(sessionId: string): Promise<string[]> {
    const session = await storage.getTrialSession(sessionId);
    if (!session) throw new Error("Trial session not found");

    const witness = await storage.getWitnessByCase(session.caseType);
    if (!witness) throw new Error("Witness not found");

    const questions = await generateDirectExamQuestions(witness, session.caseType);
    const objectionEvents = await generateObjectionEvents(questions, session.difficulty);
    
    await storage.updateTrialSession(sessionId, {
      directExamQuestions: questions as any,
      objectionEvents: objectionEvents as any,
      currentQuestionIndex: '0'
    });

    return questions;
  }

  async advanceDirectExamination(sessionId: string): Promise<{
    prosecutorQuestion?: TranscriptEntry;
    witnessAnswer?: TranscriptEntry;
    isComplete: boolean;
  }> {
    const session = await storage.getTrialSession(sessionId);
    if (!session) throw new Error("Trial session not found");

    const witness = await storage.getWitnessByCase(session.caseType);
    if (!witness) throw new Error("Witness not found");

    let questions = Array.isArray(session.directExamQuestions) ? session.directExamQuestions as string[] : [];
    
    // If no questions generated yet, generate them now
    if (questions.length === 0) {
      console.log("No direct exam questions found, generating now...");
      questions = await generateDirectExamQuestions(witness, session.caseType);
      await storage.updateTrialSession(sessionId, {
        directExamQuestions: questions as any,
        currentQuestionIndex: '0'
      });
    }

    const currentIndex = parseInt(session.currentQuestionIndex || '0');

    if (currentIndex >= questions.length) {
      await storage.updateTrialSession(sessionId, { phase: 'cross' });
      return { isComplete: true };
    }

    const question = questions[currentIndex];
    
    const prosecutorQuestion: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'prosecutor',
      content: question,
      timestamp: new Date().toISOString(),
    };

    await storage.addTranscriptEntry(sessionId, prosecutorQuestion);

    const transcript = await storage.getTranscript(sessionId);
    const context = transcript.slice(-5).map(e => `${e.speaker}: ${e.content}`);
    const answer = await generateWitnessResponse(question, witness, context);

    const witnessAnswer: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'witness',
      content: answer,
      timestamp: new Date().toISOString(),
    };

    await storage.addTranscriptEntry(sessionId, witnessAnswer);

    await storage.updateTrialSession(sessionId, {
      currentQuestionIndex: (currentIndex + 1).toString()
    });

    return {
      prosecutorQuestion,
      witnessAnswer,
      isComplete: false
    };
  }

  async evaluateDirectObjection(sessionId: string, grounds: string, question: string, timeToObject?: number): Promise<{
    objectionEntry: TranscriptEntry;
    judgeRuling: TranscriptEntry;
  }> {
    const session = await storage.getTrialSession(sessionId);
    if (!session) throw new Error("Trial session not found");

    const objectionEntry: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'defense',
      content: `Objection, Your Honor. ${grounds}`,
      timestamp: new Date().toISOString(),
    };
    
    await storage.addTranscriptEntry(sessionId, objectionEntry);
    
    const ruling = await evaluateObjection(question, grounds);
    const judgeRuling: TranscriptEntry = {
      id: randomUUID(),
      speaker: 'judge',
      content: `${ruling.ruling.charAt(0).toUpperCase() + ruling.ruling.slice(1)}. ${ruling.reason}`,
      timestamp: new Date().toISOString(),
      ruling: ruling.ruling,
    };
    
    await storage.addTranscriptEntry(sessionId, judgeRuling);

    const objectionEvents = Array.isArray(session.objectionEvents) ? session.objectionEvents as ObjectionEvent[] : [];
    const eventIndex = objectionEvents.findIndex(e => e.question === question);
    
    if (eventIndex !== -1) {
      objectionEvents[eventIndex] = {
        ...objectionEvents[eventIndex],
        user_objected: true,
        user_chosen_ground: grounds.toLowerCase(),
        time_to_object_sec: timeToObject
      };
      
      await storage.updateTrialSession(sessionId, {
        objectionEvents: objectionEvents as any
      });
    }
    
    return { objectionEntry, judgeRuling };
  }

  async processDefenseQuestion(
    sessionId: string,
    question: string
  ): Promise<{ 
    questionEntry: TranscriptEntry; 
    witnessEntry: TranscriptEntry;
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
      witnessEntry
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
    const objectionEvents = Array.isArray(session.objectionEvents) ? session.objectionEvents as ObjectionEvent[] : [];
    const crossRubric = Array.isArray(session.crossRubric) ? session.crossRubric : [];
    const flowMetrics = session.flowMetrics || { tempo: 0.7, clarity: 0.8 };

    const scoredFeedback = scoreRun(objectionEvents, crossRubric, flowMetrics);
    
    const objScore = {
      tp: scoredFeedback.metrics?.tp || 0,
      fp: scoredFeedback.metrics?.fp || 0,
      fn: scoredFeedback.metrics?.fn || 0,
      precision: scoredFeedback.metrics?.precision || null,
      recall: scoredFeedback.metrics?.recall || null,
      f1: scoredFeedback.metrics?.f1 || null,
      avg_time_margin_sec: scoredFeedback.metrics?.avg_time_margin_sec || 0
    };

    const highlights = generateHighlights(objScore, objectionEvents);
    
    const aiAnalysis = await generateFeedback(transcript, scoredFeedback.metrics || {});
    
    const feedback: FeedbackData = {
      ...scoredFeedback,
      strengths: aiAnalysis.strengths,
      weaknesses: aiAnalysis.weaknesses,
      tips: aiAnalysis.tips,
      highlights: highlights,
      legacy_highlights: aiAnalysis.highlights,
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
