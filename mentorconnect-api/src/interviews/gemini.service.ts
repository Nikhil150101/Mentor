import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GeminiService {
  private apiKey: string;
  private apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY', '');
  }

  async generateQuestions(category: string, difficulty: string, count = 10): Promise<{ order: number; question: string; type: string }[]> {
    if (!this.apiKey) {
      return this.getMockQuestions(category, difficulty, count);
    }
    const prompt = `You are a technical interviewer. Generate exactly ${count} interview questions for category "${category}" at "${difficulty}" level.

Rules:
- Mix conceptual and practical/coding questions
- For coding questions, specify expected input/output
- Return ONLY a valid JSON array, no other text

Format:
[
  { "order": 1, "question": "...", "type": "conceptual" },
  { "order": 2, "question": "...", "type": "coding" }
]`;

    const response = await this.callGemini(prompt);
    if (!response) return this.getMockQuestions(category, difficulty, count);
    try {
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
      return JSON.parse(response);
    } catch {
      return this.getMockQuestions(category, difficulty, count);
    }
  }

  async evaluateAnswer(question: string, answer: string, category: string): Promise<{
    score: number;
    feedback: string;
    correctAnswer: string;
  }> {
    if (!this.apiKey) {
      return this.getMockEvaluation(question, answer);
    }
    const prompt = `Evaluate this interview answer.
Category: ${category}
Question: ${question}
Candidate Answer: ${answer}

Return ONLY valid JSON:
{
  "score": <0-10>,
  "feedback": "<2-3 sentences of feedback>",
  "correctAnswer": "<ideal answer summary in 1-2 sentences>"
}`;

    const response = await this.callGemini(prompt);
    if (!response) return this.getMockEvaluation(question, answer);
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
      return JSON.parse(response);
    } catch {
      return this.getMockEvaluation(question, answer);
    }
  }

  private getMockQuestions(category: string, difficulty: string, count: number) {
    const questions = [
      { q: `What are the core principles of ${category}?`, t: 'conceptual' },
      { q: `Can you explain a complex problem you solved using ${category}?`, t: 'scenario' },
      { q: `Write a snippet demonstrating a common pattern in ${category}.`, t: 'coding' },
      { q: `How do you handle performance optimization when working with ${category}?`, t: 'conceptual' },
      { q: `Describe the difference between two common architectures in ${category}.`, t: 'conceptual' },
      { q: `Implement a function that reverses an input and handles edge cases.`, t: 'coding' },
      { q: `What happens behind the scenes during the lifecycle of a ${category} application?`, t: 'conceptual' },
      { q: `How would you debug a memory leak or crash in a production environment?`, t: 'scenario' },
      { q: `Explain the security best practices you follow in ${category} development.`, t: 'conceptual' },
      { q: `Design a scalable architecture utilizing ${category} at the core.`, t: 'system_design' },
    ];
    return Array.from({ length: count }, (_, i) => ({
      order: i + 1,
      question: questions[i % questions.length].q,
      type: questions[i % questions.length].t,
    }));
  }

  private getMockEvaluation(question: string, answer: string) {
    const wordCount = answer.trim().split(/\s+/).length;
    let score = 5;
    let feedback = "Your answer touches on standard principles but lacks depth. Providing more specific technical examples would improve it.";
    if (wordCount > 30) {
      score = 8;
      feedback = "Good detailed response. You clearly explained the concepts and provided sufficient technical context. Solid understanding.";
    } else if (wordCount < 10) {
      score = 3;
      feedback = "Answer is too brief. You need to elaborate significantly more on the underlying concepts and principles.";
    }
    return {
      score,
      feedback,
      correctAnswer: "A comprehensive answer details the fundamental mechanics, addresses edge cases, and provides real-world context."
    };
  }

  private async callGemini(prompt: string): Promise<string> {
    if (!this.apiKey) {
      console.warn('GEMINI_API_KEY is not set. Using fallback.');
      return '';
    }

    try {
      const res = await fetch(`${this.apiUrl}?key=${this.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
        }),
      });

      if (!res.ok) {
        console.warn(`Gemini API error: ${res.status} ${res.statusText}`);
        return '';
      }

      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } catch (e) {
      console.error('Failed to call Gemini API:', e);
      return '';
    }
  }
}
