import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { trialEngine } from "./services/trialEngine";
import { insertTrialSessionSchema, registerUserSchema, loginUserSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";

const questionSchema = z.object({
  question: z.string().min(1),
});

const objectionSchema = z.object({
  grounds: z.enum(['hearsay', 'leading', 'relevance', 'argumentative', 'compound']),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validatedData = registerUserSchema.parse(req.body);
      
      // Check if email already exists
      const existingUserByEmail = await storage.getUserByEmail(validatedData.email);
      if (existingUserByEmail) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // Check if username already exists
      const existingUserByUsername = await storage.getUserByUsername(validatedData.username);
      if (existingUserByUsername) {
        return res.status(400).json({ message: "Username already taken" });
      }

      // Create user (password will be hashed in storage layer)
      const { confirmPassword, ...userData } = validatedData;
      const user = await storage.createUser(userData);
      
      // Return user without password
      const { password, ...userWithoutPassword } = user;
      res.json({ 
        user: userWithoutPassword, 
        message: "Account created successfully" 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginUserSchema.parse(req.body);
      
      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword, message: "Login successful" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data" });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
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
