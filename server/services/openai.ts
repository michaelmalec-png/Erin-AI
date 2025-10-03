import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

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

    return response.choices[0].message.content?.trim() || "I'm not sure I understand the question.";
  } catch (error) {
    console.error('OpenAI API error:', error);
    return "I'm sorry, I need a moment to think about that.";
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
