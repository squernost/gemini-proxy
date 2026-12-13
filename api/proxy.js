export const config = { runtime: 'edge' };

export default async function handler(req) {
  const url = new URL(req.url);
  // Перенаправляем на официальный Gemini API, сохраняя путь и query-параметры
  const targetUrl = https://generativelanguage.googleapis.com${url.pathname}${url.search};

  const response = await fetch(targetUrl, {
    method: req.method,
    headers: {
      ...req.headers,
      'x-goog-api-key': process.env.GEMINI_API_KEY, // Ключ, который ты добавил в Vercel
      'host': 'generativelanguage.googleapis.com',
    },
    body: req.method === 'GET' || req.method === 'HEAD' ? null : req.body,
  });

  return new Response(response.body, {
    status: response.status,
    headers: response.headers,
  });
}
