// Vercel 서버리스 함수 진입점. 모든 요청은 /api?fn=이름 으로 들어온다.
import { handle } from "./_lib/handlers.js";

export default async function handler(req, res) {
  const auth = req.headers.authorization || "";
  const out = await handle({
    method: req.method,
    fn: String(req.query.fn || ""),
    query: req.query,
    body: req.body,
    token: auth.startsWith("Bearer ") ? auth.slice(7) : "",
    ip: String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim(),
  });
  res.status(out.status);
  for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
  res.send(out.body);
}
