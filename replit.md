# Erin AI - Legal Trial Simulation Platform

## Overview

Erin AI is a legal training simulation platform that allows users to practice courtroom skills through AI-powered trial scenarios. The application simulates witness examinations, objections, and judicial rulings to help legal professionals develop their litigation skills in a safe, educational environment.

The platform currently supports:
- Defense attorney role with four case types (Assault, Theft, Fraud, Drug Possession)
- Interactive direct examination with start/stop control (user can pause prosecutor to object)
- Witness cross-examination with AI-generated responses
- Real-time objection handling with judicial rulings
- Detailed case backgrounds and witness statements
- Performance feedback and skill assessment
- Full trial transcript recording and analysis
- PDF/Text export of feedback reports

## User Preferences

Preferred communication style: Simple, everyday language.

**Contact:** michaelmalec@rmconsultantgroup.com

**Development Approach:** Follow BMAD Method principles for planning and development.

**Email Notifications:** User requested email notification when work is complete. Email integration was dismissed - future implementation will require API credentials or alternative notification method.

## System Architecture

### Technology Stack

**Frontend Architecture**
- React 18 with TypeScript for type safety
- Wouter for client-side routing (lightweight alternative to React Router)
- TanStack Query (React Query) for server state management and caching
- Shadcn/ui component library built on Radix UI primitives
- Tailwind CSS for styling with CSS variables for theming
- Vite as the build tool and development server

**Backend Architecture**
- Express.js server with TypeScript
- RESTful API design pattern
- In-memory storage implementation (MemStorage class) for session data
- Drizzle ORM configured for PostgreSQL (schema defined but database not yet connected)
- Session-based architecture for trial progression

**AI Integration**
- OpenAI GPT-5 for witness response generation
- Structured prompts that maintain witness personality and factual consistency
- AI-driven objection evaluation and judicial ruling simulation
- Automated performance feedback generation

### Data Models

**Core Entities:**
- Users: Basic authentication (currently mock implementation)
- Trial Sessions: Stores jurisdiction, case type, role, difficulty, transcript, and feedback
- Witnesses: Pre-configured characters with personality traits, background, and fact bases
- Transcript Entries: Real-time recording of all courtroom dialogue with speaker roles
- Feedback Data: Performance metrics, strengths, weaknesses, and improvement tips

**Database Strategy:**
- Schema defined using Drizzle ORM with PostgreSQL dialect
- Currently using in-memory storage for rapid prototyping
- Migration path ready for PostgreSQL integration via DATABASE_URL environment variable
- JSONB fields for flexible transcript and feedback storage

### Application Flow

**Trial Simulation Workflow:**
1. Login → Scenario Setup → Direct Examination → Cross Examination → Feedback → End Screen
2. Pre-scripted direct examination with 5 prosecutor questions (1-2 objectionable)
3. User-driven cross-examination with AI-generated witness responses
4. AI prosecutor can object to defense questions based on legal grounds
5. Judge AI evaluates objections and provides rulings with explanations
6. Real-time transcript compilation for review and analysis

**State Management:**
- Client-side state managed through custom `useTrial` hook
- React Query handles server synchronization and caching
- Trial phase progression tracked in session status
- Transcript built incrementally through API interactions

### API Design

**Authentication Endpoints:**
- `POST /api/auth/login` - Mock authentication (accepts any credentials)

**Trial Management Endpoints:**
- `POST /api/trial/create` - Initialize new trial session with scenario parameters
- `GET /api/trial/:sessionId` - Retrieve session state and transcript
- `POST /api/trial/:sessionId/question` - Submit cross-examination question
- `POST /api/trial/:sessionId/objection` - Raise objection during examination
- `POST /api/trial/:sessionId/complete` - Finalize trial and generate feedback

**Response Patterns:**
- Consistent JSON responses with session updates
- Transcript entries include speaker role, content, timestamp, and objection metadata
- Error handling with appropriate HTTP status codes

### Component Architecture

**Page Components:**
- LoginPage: Mock authentication interface
- ScenarioSetupPage: Trial parameter configuration
- SimulationPage: Main courtroom interface with transcript and input
- FeedbackPage: Performance analysis and highlights
- EndScreenPage: Session summary with score and skill rating

**Shared Components:**
- TranscriptLine: Renders individual dialogue entries with role-based styling
- ObjectionModal: Modal interface for selecting objection grounds
- UI Components: Comprehensive Shadcn/ui library (buttons, cards, forms, dialogs, etc.)

**Styling Patterns:**
- Role-based color coding (prosecutor: blue, defense: green, witness: muted, judge: amber)
- Responsive design with mobile-first approach
- Consistent spacing and typography through Tailwind utilities
- CSS variable theming for easy color scheme customization

## External Dependencies

**Core Dependencies:**
- `@neondatabase/serverless` - Neon PostgreSQL serverless driver
- `drizzle-orm` & `drizzle-kit` - Type-safe ORM and migration toolkit
- `openai` - Official OpenAI API client for GPT integration
- `express` - Web server framework
- `wouter` - Lightweight routing for React
- `@tanstack/react-query` - Server state management
- `react-hook-form` & `@hookform/resolvers` - Form validation
- `zod` - Runtime type validation and schema validation
- `drizzle-zod` - Bridge between Drizzle schemas and Zod validation

**UI Framework:**
- `@radix-ui/*` packages - Headless UI primitives (26+ components)
- `tailwindcss` - Utility-first CSS framework
- `class-variance-authority` - Component variant management
- `lucide-react` - Icon library

**Development Tools:**
- `vite` - Build tool and dev server
- `typescript` - Type checking
- `tsx` - TypeScript execution for Node.js
- `esbuild` - Production bundler for server code
- `@replit/vite-plugin-*` - Replit-specific development enhancements

**Environment Variables Required:**
- `DATABASE_URL` - PostgreSQL connection string (for when database is activated)
- `OPENAI_API_KEY` or `OPENAI_API_KEY_ENV_VAR` - OpenAI API authentication
- `NODE_ENV` - Environment mode (development/production)

**Build & Deployment:**
- Development: `npm run dev` (runs Express + Vite in middleware mode)
- Production: `npm run build` (Vite build + esbuild server bundle)
- Database: `npm run db:push` (Drizzle schema sync when database is connected)