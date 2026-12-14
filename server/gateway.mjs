// 只绑定本机，由外层 HTTPS 代理负责证书。上游地址和凭据均取自服务端环境。
import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
const { ALLOW_ORIGINS, UPSTREAM_URL, UPSTREAM_KEY, MODEL, CLIENT_TOKEN } = process.env;
const origins = ALLOW_ORIGINS?.split(',').map((v) => v.trim());
if (
  !origins?.length ||
  !MODEL ||
  !UPSTREAM_KEY ||
  !(CLIENT_TOKEN?.length >= 24) ||
  new URL(UPSTREAM_URL).protocol !== 'https:'
)
  throw Error('请检查网关环境变量，令牌须至少 24 字符。');
let budget = 15,
  until = 0,
  active = 0;
const expected = Buffer.from('Bearer ' + CLIENT_TOKEN);
createServer(async (req, res) => {
  const end = (status, msg = '') => {
    res.writeHead(status);
    res.end(msg);
  };
  if (req.url !== '/v1/chat/completions') return end(404);
  const origin = req.headers.origin;
  if (!origin || !origins.includes(origin) || origin === 'null') return end(403);
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'OPTIONS') return end(204);
  if (req.method !== 'POST') return end(405);
  const auth = Buffer.from(req.headers.authorization || '');
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) return end(401);
  if (Date.now() > until) {
    until = Date.now() + 60000;
    budget = 15;
  }
  if (budget <= 0 || active >= 2) return end(429);
  budget--;
  active++;
  try {
    let bytes = 0,
      buf = [];
    for await (const part of req) {
      bytes += part.length;
      if (bytes > 24000) return end(413);
      buf.push(part);
    }
    const { messages, model } = JSON.parse(Buffer.concat(buf).toString());
    if (
      model !== MODEL ||
      !Array.isArray(messages) ||
      !messages.length ||
      messages.length > 8 ||
      messages.some(
        (m) =>
          !m ||
          !['user', 'system', 'assistant'].includes(m.role) ||
          typeof m.content !== 'string' ||
          m.content.length > 2500,
      )
    )
      return end(400);
    const r = await fetch(UPSTREAM_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(22000),
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + UPSTREAM_KEY },
      body: JSON.stringify({
        model: MODEL,
        messages: messages.map(({ role, content }) => ({ role, content })),
        stream: false,
        max_tokens: 400,
      }),
    });
    if (!r.ok) return end(r.status);
    const content = (await r.json()).choices?.[0]?.message?.content;
    if (typeof content !== 'string') return end(502);
    end(200, JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }));
  } catch (e) {
    end(e instanceof SyntaxError ? 400 : 502);
  } finally {
    active--;
  }
}).listen(Number(process.env.PORT || 8787), '127.0.0.1');
