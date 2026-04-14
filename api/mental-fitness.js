// api/mental-fitness.js
import OpenAI from 'openai';

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { userInput, systemPrompt } = req.body;

    if (!userInput || !systemPrompt) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Initialize OpenAI with your API key from environment variable
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // or 'gpt-4' for better quality
      messages: [
        {
          role: 'user',
          content: systemPrompt,
        },
      ],
      max_tokens: 150,
      temperature: 0.7,
    });

    // Return the response
    res.status(200).json({
      response: completion.choices[0].message.content,
    });
  } catch (error) {
    console.error('OpenAI API Error:', error);
    res.status(500).json({ 
      error: 'Failed to process request',
      details: error.message 
    });
  }
}