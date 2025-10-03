import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { trialEngine } from "./services/trialEngine";
import { insertTrialSessionSchema } from "@shared/schema";
import { z } from "zod";

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const questionSchema = z.object({
  question: z.string().min(1),
});

const objectionSchema = z.object({
  grounds: z.enum(['hearsay', 'leading', 'relevance', 'argumentative', 'compound']),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      
      // Simple mock authentication - any username/password works
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }

      // In a real app, you'd verify credentials and create a session
      const user = { id: "mock-user-id", username };
      res.json({ user, message: "Login successful" });
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  // Trial session routes
  app.post("/api/trial/create", async (req, res) => {
    try {
      console.log("Received trial creation request:", req.body);
      const sessionData = insertTrialSessionSchema.parse(req.body);

      console.log("Validated session data:", sessionData);
      const session = await storage.createTrialSession(sessionData);
      console.log("Created session:", session.id);
      
      // Initialize direct examination
      const directTranscript = await trialEngine.initializeDirectExamination(session.id);
      console.log("Initialized direct examination");
      
      res.json({ 
        session,
        message: "Trial session created successfully" 
      });
    } catch (error) {
      console.error("Trial creation error:", error);
      res.status(400).json({ message: "Failed to create trial session", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get("/api/trial/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const session = await storage.getTrialSession(sessionId);
      
      if (!session) {
        return res.status(404).json({ message: "Trial session not found" });
      }

      const transcript = await storage.getTranscript(sessionId);
      const witness = await storage.getWitnessByCase(session.caseType);

      res.json({ session, transcript, witness });
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve trial session" });
    }
  });

  app.get("/api/trial/:sessionId/transcript", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const transcript = await storage.getTranscript(sessionId);
      res.json({ transcript });
    } catch (error) {
      res.status(500).json({ message: "Failed to retrieve transcript" });
    }
  });

  // Question handling
  app.post("/api/trial/:sessionId/question", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { question } = questionSchema.parse(req.body);

      const result = await trialEngine.processDefenseQuestion(sessionId, question);
      
      res.json({ 
        success: true, 
        entries: [
          result.questionEntry,
          ...(result.prosecutorObjection ? [result.prosecutorObjection] : []),
          ...(result.judgeRuling ? [result.judgeRuling] : []),
          result.witnessEntry
        ].filter(Boolean)
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to process question" });
    }
  });

  // Objection handling
  app.post("/api/trial/:sessionId/objection", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { grounds } = objectionSchema.parse(req.body);

      const result = await trialEngine.raiseObjection(sessionId, grounds);
      
      res.json({ 
        success: true, 
        entries: [result.objectionEntry, result.judgeRuling]
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to process objection" });
    }
  });

  // Feedback generation
  app.post("/api/trial/:sessionId/complete", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const feedback = await trialEngine.generateSessionFeedback(sessionId);
      await storage.updateTrialSession(sessionId, { status: 'completed' });
      
      res.json({ success: true, feedback });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate feedback" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
