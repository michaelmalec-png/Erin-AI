import OpenAI from "openai";
import type { ObjectionEvent } from "@shared/schema";
import { randomUUID } from "crypto";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

// Fallback questions for each case type
const getFallbackQuestions = (caseType: string, witnessName: string): string[] => {
  const baseQuestions = {
    "Assault": [
      `Can you please state your name for the record?`,
      `What is your occupation, and where do you work?`,
      `Where were you on the evening of the alleged assault?`,
      `What did you witness that evening?`,
      `Can you describe the altercation you observed?`,
      `You saw the defendant strike the victim, didn't you?`, // Leading - objectionable
      `How far away were you when this occurred?`,
      `What was the lighting condition like at that time?`,
      `And you're absolutely certain it was the defendant who threw the punch, correct?`, // Leading - objectionable
      `Did you contact law enforcement after witnessing the incident?`
    ],
    "Theft": [
      `Please state your full name for the record.`,
      `What is your current occupation?`,
      `Where were you employed on the date of the alleged theft?`,
      `Did you observe anything unusual that day?`,
      `What specifically did you see the defendant doing?`,
      `The defendant took the merchandise without paying, didn't they?`, // Leading - objectionable
      `How long have you worked in retail security?`,
      `Can you describe your training in loss prevention?`,
      `You're positive the defendant intended to steal the items, right?`, // Leading - objectionable
      `What actions did you take after observing this behavior?`
    ],
    "Fraud": [
      `Please provide your name for the court record.`,
      `What is your professional background?`,
      `How are you acquainted with the defendant?`,
      `When did you first become aware of the alleged fraudulent activity?`,
      `Can you explain what documentation you reviewed?`,
      `The defendant knowingly falsified these documents, correct?`, // Leading - objectionable
      `What discrepancies did you identify in the financial records?`,
      `How many years of experience do you have in forensic accounting?`,
      `And there's no doubt the defendant committed fraud, is there?`, // Leading - objectionable
      `What steps did you take upon discovering these irregularities?`
    ],
    "Drug Possession": [
      `Can you state your name and badge number for the record?`,
      `How long have you been employed as a police officer?`,
      `Where were you on patrol the night of the arrest?`,
      `What prompted you to stop the defendant's vehicle?`,
      `Can you describe what you observed during the traffic stop?`,
      `You found drugs in the defendant's possession, didn't you?`, // Leading - objectionable
      `What specific procedures did you follow during the search?`,
      `What type of controlled substance was recovered?`,
      `The defendant clearly knew the drugs were in the vehicle, correct?`, // Leading - objectionable
      `What happened after you made the arrest?`
    ]
  };

  return baseQuestions[caseType as keyof typeof baseQuestions] || [
    `Can you please state your name for the record?`,
    `What is your occupation?`,
    `Where were you on the date in question?`,
    `What did you observe?`,
    `You witnessed the defendant commit this crime, didn't you?`, // Leading - objectionable
    `Can you describe what happened in detail?`,
    `How certain are you about what you saw?`,
    `The defendant is guilty, isn't that right?`, // Leading - objectionable
    `What did you do after witnessing this incident?`
  ];
};

export async function generateDirectExamQuestions(
  witness: any,
  caseType: string
): Promise<string[]> {
  const personality = Array.isArray(witness.personality) ? witness.personality.join(', ') : witness.personality;
  const facts = typeof witness.facts === 'object' ? JSON.stringify(witness.facts, null, 2) : witness.facts;
  
  const prompt = `You are a prosecutor conducting direct examination of ${witness.name}, ${witness.role}, in a ${caseType} case.

Witness Background: ${witness.background}
Case Background: ${witness.caseBackground}
Witness Statement: ${witness.witnessStatement}
Personality traits: ${personality}
Key facts: ${facts}

Generate 8-10 direct examination questions that:
1. Start with simple identification questions (name, occupation)
2. Establish the witness's presence and observations
3. Include 2-3 questions that are objectionable (leading questions, compound questions, or asking for conclusions)
4. Build a narrative that supports the prosecution's case
5. Are appropriate for direct examination

Return ONLY a JSON array of question strings, no other text:
["Question 1", "Question 2", ...]`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_completion_tokens: 800,
    });

    const content = response.choices[0].message.content || '{"questions": []}';
    const result = JSON.parse(content);
    const questions = result.questions || result;
    return Array.isArray(questions) && questions.length > 0 ? questions : getFallbackQuestions(caseType, witness.name);
  } catch (error) {
    console.error('OpenAI API error generating questions, using fallback:', error);
    return getFallbackQuestions(caseType, witness.name);
  }
}

// Generate fallback witness response based on question keywords
const generateFallbackWitnessResponse = (question: string, witness: any): string => {
  const lowerQuestion = question.toLowerCase();
  const witnessName = witness.name || "the witness";
  
  // Handle name/identification questions
  if (lowerQuestion.includes('name') && lowerQuestion.includes('record')) {
    return `My name is ${witnessName}.`;
  }
  if (lowerQuestion.includes('occupation') || lowerQuestion.includes('work')) {
    return witness.role || "I work as an eyewitness to the incident.";
  }
  
  // Handle location/presence questions
  if (lowerQuestion.includes('where were you') || lowerQuestion.includes('where you were')) {
    return "I was present at the scene at the time of the incident.";
  }
  
  // Handle observation questions
  if (lowerQuestion.includes('what did you') && (lowerQuestion.includes('see') || lowerQuestion.includes('observe') || lowerQuestion.includes('witness'))) {
    return "I observed the defendant engaging in the alleged conduct. I had a clear view of what transpired.";
  }
  
  // Handle description questions
  if (lowerQuestion.includes('describe') || lowerQuestion.includes('explain')) {
    return "Based on what I saw, the defendant's actions were clear and deliberate. I was close enough to observe the details of what happened.";
  }
  
  // Handle leading questions (objectionable) - witness should still answer if not objected to
  if (lowerQuestion.includes("didn't you") || lowerQuestion.includes("didn't they") || lowerQuestion.includes("correct?") || lowerQuestion.includes("right?")) {
    return "Yes, that's correct.";
  }
  
  // Handle distance questions
  if (lowerQuestion.includes('how far') || lowerQuestion.includes('distance')) {
    return "I was approximately 15 to 20 feet away, well within viewing distance.";
  }
  
  // Handle lighting/visibility questions
  if (lowerQuestion.includes('lighting') || lowerQuestion.includes('see')) {
    return "The lighting was adequate. I could see clearly what was happening.";
  }
  
  // Handle certainty questions
  if (lowerQuestion.includes('certain') || lowerQuestion.includes('sure') || lowerQuestion.includes('positive')) {
    return "Yes, I am absolutely certain about what I witnessed.";
  }
  
  // Handle aftermath questions
  if (lowerQuestion.includes('what did you do') || lowerQuestion.includes('what happened')) {
    return "I contacted the authorities immediately and provided them with a full account of what I observed.";
  }
  
  // Default response
  return "Yes, I can confirm what happened based on my direct observation of the events.";
};

export async function generateWitnessResponse(
  question: string,
  witness: any,
  context: string[]
): Promise<string> {
  const personality = Array.isArray(witness.personality) ? witness.personality.join(', ') : witness.personality;
  const facts = typeof witness.facts === 'object' ? JSON.stringify(witness.facts, null, 2) : witness.facts;
  
  const prompt = `You are ${witness.name}, ${witness.role}. ${witness.background}

Your personality traits: ${personality}
Key facts you know: ${facts}

Previous context from this examination:
${context.join('\n')}

The attorney just asked you: "${question}"

Respond as this witness would, staying in character. Keep responses natural and conversational, typically 1-3 sentences. If the question is objectionable or you're asked about something you wouldn't know, respond accordingly. Only provide information that this witness would realistically know based on their background and the facts provided.

Respond with just your answer as the witness, no additional formatting or labels.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: 200,
    });

    return response.choices[0].message.content?.trim() || generateFallbackWitnessResponse(question, witness);
  } catch (error) {
    console.error('OpenAI API error, using fallback response:', error);
    return generateFallbackWitnessResponse(question, witness);
  }
}

export async function evaluateObjection(
  question: string,
  objectionGrounds: string
): Promise<{ ruling: 'sustained' | 'overruled'; reason: string }> {
  const prompt = `As an experienced trial judge, evaluate this objection:

Question: "${question}"
Objection grounds: ${objectionGrounds}

Based on standard rules of evidence, should this objection be sustained or overruled? 

Respond in JSON format:
{
  "ruling": "sustained" or "overruled",
  "reason": "Brief explanation of the ruling"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_completion_tokens: 150,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"ruling": "overruled", "reason": "Unable to evaluate"}');
    return {
      ruling: result.ruling === 'sustained' ? 'sustained' : 'overruled',
      reason: result.reason || 'Standard evidentiary ruling'
    };
  } catch (error) {
    console.error('OpenAI API error:', error);
    return {
      ruling: 'overruled',
      reason: 'Unable to evaluate objection at this time'
    };
  }
}

export async function evaluateQuestionForObjection(
  question: string,
  difficulty: string
): Promise<{ is_objectionable: boolean; correct_grounds: string[]; ground_difficulty: number }> {
  const prompt = `As a legal expert, evaluate this prosecutor's question during direct examination:

Question: "${question}"

Determine:
1. Is this question objectionable under standard rules of evidence?
2. If objectionable, what are ALL valid grounds for objection? (e.g., leading, compound, hearsay, relevance, argumentative, assumes_facts, etc.)
3. Rate the difficulty of recognizing this objection (1.0 = easy/obvious, 1.5 = moderate, 2.0 = subtle/difficult)

Respond in JSON format:
{
  "is_objectionable": true or false,
  "correct_grounds": ["ground1", "ground2"],
  "ground_difficulty": 1.0 to 2.0
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_completion_tokens: 200,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return {
      is_objectionable: result.is_objectionable || false,
      correct_grounds: result.correct_grounds || [],
      ground_difficulty: result.ground_difficulty || 1.0
    };
  } catch (error) {
    console.error('OpenAI API error evaluating question:', error);
    const isLeading = question.toLowerCase().includes("didn't") || 
                     question.toLowerCase().includes("correct?") ||
                     question.toLowerCase().includes("right?");
    return {
      is_objectionable: isLeading,
      correct_grounds: isLeading ? ["leading"] : [],
      ground_difficulty: 1.0
    };
  }
}

export async function generateObjectionEvents(
  questions: string[],
  difficulty: string
): Promise<ObjectionEvent[]> {
  const difficultyTimeLimits: Record<string, number> = {
    'Easy': 10,
    'Moderate': 7,
    'Hard': 4
  };

  const timeLimit = difficultyTimeLimits[difficulty] || 10;
  const events: ObjectionEvent[] = [];

  for (const question of questions) {
    const evaluation = await evaluateQuestionForObjection(question, difficulty);
    
    events.push({
      question_id: randomUUID(),
      phase: 'direct',
      question,
      is_objectionable: evaluation.is_objectionable,
      correct_grounds: evaluation.correct_grounds,
      user_objected: false,
      time_limit_sec: timeLimit,
      ground_difficulty: evaluation.ground_difficulty,
      penalty_weight: 1.0
    });
  }

  return events;
}

export async function generateFeedback(
  transcript: any[],
  metrics: any
): Promise<{ strengths: string[]; weaknesses: string[]; tips: string[]; highlights: any[] }> {
  const transcriptText = transcript.map(entry => 
    `${entry.speaker.toUpperCase()}: ${entry.content}`
  ).join('\n');

  const prompt = `Analyze this cross-examination performance and provide detailed feedback:

Transcript:
${transcriptText}

Performance Metrics:
- Objections Caught: ${metrics.objectionsCaught}/${metrics.objectionsCaught + metrics.objectionsMissed}
- Sustained: ${metrics.sustained}
- Overruled: ${metrics.overruled}
- Total Questions: ${metrics.totalQuestions}

Provide feedback in JSON format:
{
  "strengths": ["List 2-3 specific strengths shown in the examination"],
  "weaknesses": ["List 1-2 areas for improvement"],
  "tips": ["List 2-3 specific coaching tips for future improvement"],
  "highlights": [
    {
      "transcriptId": "entry_id_if_applicable",
      "type": "strength" or "weakness",
      "reason": "Explanation of why this was good or needs improvement"
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_completion_tokens: 1000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return {
      strengths: result.strengths || [],
      weaknesses: result.weaknesses || [],
      tips: result.tips || [],
      highlights: result.highlights || []
    };
  } catch (error) {
    console.error('OpenAI API error:', error);
    return {
      strengths: ["You asked questions systematically"],
      weaknesses: ["Continue practicing your technique"],
      tips: ["Focus on one fact per question", "Listen carefully to responses"],
      highlights: []
    };
  }
}
