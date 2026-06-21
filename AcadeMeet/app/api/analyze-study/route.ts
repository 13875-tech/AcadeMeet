import { Groq } from 'groq-sdk';
import { NextResponse } from 'next/server';

// Groq is instantiated inside the handler to avoid build-time errors when the API key is missing.

export async function POST(req: Request) {
    try {
        if (!process.env.GROQ_API_KEY) {
            console.error('GROQ_API_KEY is not defined in environment variables');
            return NextResponse.json({ error: 'AI Service Configuration Error' }, { status: 500 });
        }

        const groq = new Groq({
            apiKey: process.env.GROQ_API_KEY,
        });

        const { logs } = await req.json();

        if (!logs || !Array.isArray(logs)) {
            return NextResponse.json({ error: 'Missing logs data' }, { status: 400 });
        }

        const prompt = `
      You are an AI Academic Coach. Analyze the following study logs for a student and provide exactly 3 actionable recommendations.
      
      Study Logs (last few sessions):
      ${JSON.stringify(logs, null, 2)}
      
      Data metrics context:
      - focus_level & stress_level: Scale of 1-5 (1=Lowest, 5=Highest).
      - study_environment: Location (Home, Library, etc.).
      - sleep_hours: Sleep before the study day.
      - hours: Study duration.
      
      For each recommendation, include:
      1. type: One of 'focus', 'stress', 'pattern', 'schedule', or 'environment'.
      2. recommendation: A clear, encouraging, and specific advice (max 150 characters). Consider how environment and sleep impact their focus.
      3. priority: 'low', 'medium', or 'high'.
      
      Return a JSON object with a "recommendations" key containing the array of objects.
      Example format:
      {
        "recommendations": [
          {"type": "focus", "recommendation": "Try the Pomodoro technique for your CS sessions to improve focus.", "priority": "high"},
          ...
        ]
      }
    `;

        console.log("Sending prompt to Groq...");
        const chatCompletion = await groq.chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: 'You are a professional academic advisor. Return only valid JSON in the specified format.',
                },
                {
                    role: 'user',
                    content: prompt,
                },
            ],
            model: 'llama-3.1-8b-instant',
            response_format: { type: 'json_object' },
        });

        const responseContent = chatCompletion.choices[0].message.content;
        console.log("Groq Raw Response:", responseContent);

        const recommendations = JSON.parse(responseContent || '{"recommendations": []}');
        const finalRecommendations = recommendations.recommendations || [];

        return NextResponse.json(finalRecommendations);
    } catch (error: any) {
        // Detailed server-side logging
        console.error('Groq API Error Detail:', {
            message: error.message,
            name: error.name,
            stack: error.stack,
            cause: error.cause,
            status: error.status,
            data: error.response?.data || error.data
        });

        // Return a cleaner error message to the client
        const errorMessage = error.message || 'AI Analysis failed';
        return NextResponse.json(
            {
                error: errorMessage,
                details: error.name,
                status: error.status
            },
            { status: error.status || 500 }
        );
    }
}
