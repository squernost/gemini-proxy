export const config = { runtime: 'edge' };

export default async function handler(req) {
  // 1. Получаем тело запроса от твоего бота (формат OpenAI)
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const body = await req.json();
    const messages = body.messages  [];

    // Берем последнее сообщение от пользователя
    const lastMessage = messages[messages.length - 1]?.content  "";

    // Получаем API ключ (из заголовка Authorization или переменной Vercel)
    const authHeader = req.headers.get('authorization');
    let apiKey = process.env.GEMINI_API_KEY;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      apiKey = authHeader.replace('Bearer ', '');
    }

    // 2. Формируем запрос для нативного API Gemini
    const geminiUrl = https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey};

    const geminiBody = {
      contents: [{ parts: [{ text: lastMessage }] }]
    };

    // 3. Отправляем в Google
    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(JSON.stringify({ error: errorText }), { status: response.status });
    }

    const data = await response.json();

    // 4. Вытаскиваем текст ответа
    const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || "Ошибка генерации";

    // 5. Возвращаем ответ твоему боту в формате OpenAI (как он ждет)
    return new Response(JSON.stringify({
      choices: [{ message: { role: "assistant", content: textResponse } }]
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}

