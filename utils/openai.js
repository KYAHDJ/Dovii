export async function getAiReply(prompt) {
  const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_KEY;
  if (!OPENAI_API_KEY) throw new Error('Missing OpenAI API key');

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a friendly budgeting assistant.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.8,
      max_tokens: 200
    })
  });

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content ?? 'No response.';
  return reply.trim();
}
