# Erin AI Prototype Flow – Master Chart

This file was converted into a Replit‑friendly Markdown format from the uploaded PDF.  
You can paste this directly into Replit as a `.md` file, or import it into Python as structured data.

---

## Login Screen
- **Username & Password**: Simple fields with login button (Must‑Have)  
  - No real authentication needed; any input proceeds  
- **Error Handling**: Message if blank fields submitted (Nice‑to‑Have)  
- **Branding**: Erin AI logo + tagline (Must‑Have)

---

## Scenario Setup Screen
- **Jurisdiction Dropdown**: Select jurisdiction (default: Federal, USA) (Must‑Have)  
  - Other jurisdictions visible as placeholders  
- **Case Type**: Choose crime type (default: Assault) (Must‑Have)  
  - Others can be grayed out  
- **Role Selection**: Prosecutor / Defense toggle (default: Defense) (Must‑Have)  
  - Show both roles but lock to Defense in prototype  
- **Trial Type**: Bench or Jury (default: Jury) (Must‑Have)  
- **Trial Phase Dropdown**: Opening, Closing, Witness Examination, Evidentiary Hearing, Full Trial (default: Witness Examination) (Must‑Have)  
  - Prototype locked to Witness Examination  
- **Difficulty Level**: Easy / Moderate / Hard (default: Moderate) (Must‑Have)  
- **Continue Button**: “Start Trial” → begins simulation (Must‑Have)  

---

## Core Simulation Screen
- **Scenario Generation**: LLM presents case intro + witness background (Must‑Have)  
  - Predictable, scripted with light variability  
- **Witness Profile**: Facts + persona style (confident, evasive, emotional) (Must‑Have)  
  - JSON fact base, persona for flavor  
- **Direct Examination**: Prosecutor asks 5 scripted questions (Must‑Have)  
  - 1–2 objectionable for defense to object  
- **Defense Objections**: Defense can object during direct (Must‑Have)  
  - Judge rules sustained/overruled  
- **Cross‑Examination**: Defense asks 5+ questions (Must‑Have)  
  - 1–2 objectionable for prosecutor to object  
- **Prosecutor Objections**: AI prosecutor objects to defense questions (Must‑Have)  
- **Objection Rules**: Hearsay, relevance, argumentative, compound, leading (Must‑Have)  
  - Judge rulings scripted for predictability  
- **Transcript Display**: Real‑time transcript with roles labeled (Must‑Have)  
- **Variability**: Slight paraphrasing of witness answers (Nice‑to‑Have)  
  - Must not add facts or go off‑script  

---

## Feedback & Scoring Screen (Hybrid Model)
- **Transcript Highlights**: Green = strengths, Red = weaknesses (Must‑Have)  
- **Sidebar Metrics**: Counts (objections caught/missed, sustained/overruled, persuasiveness score) (Must‑Have)  
- **Narrative Coaching**: Strengths, Weaknesses, 2–3 coaching tips (Must‑Have)  
- **Visual Impact**: Red/green highlights + numeric stats (Must‑Have)  
- **Export Option**: Save feedback as PDF/text (Nice‑to‑Have)  

---

## End / Wrap‑Up Screen
- **Session Summary**: Recap (jurisdiction, role, trial type, phase) (Must‑Have)  
- **Overall Score**: Combined rating (stars or skill label) (Must‑Have)  
  - Simple: Novice → Skilled → Expert  
- **Branding**: Erin AI logo + tagline (Must‑Have)  
- **Call‑to‑Action**: “Return to Start” or “Exit” (Must‑Have)  
- **Share/Export**: Placeholder to export/share results (Nice‑to‑Have)  

---
