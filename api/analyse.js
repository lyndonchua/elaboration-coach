export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const aiModel = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';
    if (!apiKey) {
      return res.status(500).json({ error: 'Missing OPENROUTER_API_KEY in Vercel Environment Variables' });
    }

    const { title, conceptFocus, question, modelAnswer, studentAnswer } = req.body || {};
    if (!title || !question || !modelAnswer || !studentAnswer) {
      return res.status(400).json({ error: 'Missing title, question, modelAnswer or studentAnswer' });
    }

    const prompt = `You are a Singapore A Level H2 Economics teacher. Analyse the student's elaboration of economics concepts against the teacher model answer.

Focus on:
- concept accuracy
- depth of elaboration
- cause-effect chain
- use of economic terminology
- missing links
- whether the student needs help for each concept

Return ONLY valid JSON. Do not include markdown.

Required JSON structure:
{
  "overallScore": number from 0 to 100,
  "summaryFeedback": "short teacher-facing summary",
  "studentFriendlyFeedback": "direct feedback for student",
  "improvedAnswer": "improved version of the student's answer",
  "commonMistakes": ["mistake 1"],
  "concepts": [
    {
      "name": "concept name",
      "score": number from 0 to 4,
      "status": "Needs help" or "Partial" or "Mostly sound" or "Strong",
      "comment": "specific concept feedback",
      "evidence": "short quote or paraphrase from student answer"
    }
  ]
}

Scoring guide for concepts:
0 = missing
1 = very weak
2 = partial
3 = mostly sound
4 = strong

LESSON TITLE:
${title}

CONCEPT FOCUS:
${conceptFocus || ''}

QUESTION STUDENTS SAW:
${question}

TEACHER MODEL ANSWER:
${modelAnswer}

STUDENT ANSWER:
${studentAnswer}`;

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': req.headers.origin || 'https://vercel.app',
        'X-Title': 'Economic Concept Elaboration App'
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2
      })
    });

    const raw = await response.text();
    if (!response.ok) {
      return res.status(response.status).send(raw);
    }

    const data = JSON.parse(raw);
    let content = data.choices?.[0]?.message?.content || '{}';
    content = content.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(content);
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Analysis failed' });
  }
}
