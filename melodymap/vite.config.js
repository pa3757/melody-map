import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 로컬 개발·미리보기 서버에서 /api 요청을 Vercel 함수와 같은 핸들러로 처리한다.
function localApi() {
  const mount = (server, load) =>
    server.middlewares.use("/api", async (req, res) => {
      try {
        const url = new URL(req.url, "http://localhost");
        const chunks = [];
        for await (const c of req) chunks.push(c);
        let body = {};
        try {
          body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {};
        } catch {}
        const { handle } = await load();
        const auth = req.headers.authorization || "";
        const out = await handle({
          method: req.method,
          fn: url.searchParams.get("fn") || "",
          query: Object.fromEntries(url.searchParams),
          body,
          token: auth.startsWith("Bearer ") ? auth.slice(7) : "",
          ip: "local",
        });
        res.statusCode = out.status;
        for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
        res.end(out.body);
      } catch (e) {
        console.error(e);
        res.statusCode = 500;
        res.end(JSON.stringify({ error: String(e) }));
      }
    });
  return {
    name: "local-api",
    configureServer(server) {
      mount(server, () => server.ssrLoadModule("/api/_lib/handlers.js"));
    },
    configurePreviewServer(server) {
      // 설정 파일에 함께 번들되지 않도록 경로를 실행 시점에 만든다.
      const file = new URL("./api/_lib/handlers.js", import.meta.url).href;
      mount(server, () => import(/* @vite-ignore */ file));
    },
  };
}

export default defineConfig({
  plugins: [react(), localApi()],
  server: { port: 5173 },
});
