// API 본체. 실행 환경(Vercel 함수, 로컬 Vite 서버)과 무관하게 handle() 하나로 처리한다.
import crypto from "node:crypto";
import { getStore, StoreUnavailable } from "./store.js";
import { hashPassword, checkPassword, issueToken, verifyToken } from "./auth.js";
import { recommend, isValidChoice } from "./recommend.js";
import { COURSES } from "./data/courses.js";

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const bad = (msg) => new HttpError(400, msg);

const MBTI = [
  "INTP", "INTJ", "INFP", "INFJ", "ISTP", "ISTJ", "ISFP", "ISFJ",
  "ESTP", "ESTJ", "ESFP", "ESFJ", "ENTP", "ENTJ", "ENFP", "ENFJ",
];

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function limit(ctx, name, max, seconds) {
  const store = await getStore();
  const n = await store.incrEx(`rate:${name}:${ctx.ip}`, seconds);
  if (n > max) throw new HttpError(429, "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.");
}

function requireUser(ctx) {
  const userID = verifyToken(ctx.token);
  if (!userID) throw new HttpError(401, "로그인이 필요합니다.");
  return userID;
}

const userKey = (id) => "user:" + id.toLowerCase();

const IMAGE_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

const fns = {
  // 취향 테스트 결과
  async getChoice({ body }) {
    if (!isValidChoice(body.choice)) throw bad("테스트 결과 값이 올바르지 않습니다.");
    const result = recommend(body.choice);
    let count = null;
    if (body.count) {
      try {
        const store = await getStore();
        count = await store.hincrby("counts", body.choice.slice(0, 4), 1);
      } catch (e) {
        if (!(e instanceof StoreUnavailable)) console.error("count failed", e);
      }
    }
    return { result_choice: body.choice, count, ...result };
  },

  async stats() {
    let counts = {};
    try {
      counts = await (await getStore()).hgetall("counts");
    } catch (e) {
      if (!(e instanceof StoreUnavailable)) throw e;
    }
    return MBTI.map((type) => ({ type, count: Number(counts[type] || 0) }));
  },

  // 코스
  async scanCourses({ body }) {
    const region = str(body.Course_region, 10);
    const courses = COURSES[region];
    if (!courses) throw new HttpError(404, "해당 지역의 코스가 없습니다.");
    return [{ courseRegion: region, courses }];
  },

  // 회원
  async join(ctx) {
    const { body } = ctx;
    await limit(ctx, "join", 10, 3600);
    const id = str(body.UserID, 20);
    const pw = typeof body.UserPW === "string" ? body.UserPW : "";
    const name = str(body.Name, 20);
    if (!/^[A-Za-z0-9_가-힣]{2,20}$/.test(id))
      throw bad("아이디는 2~20자의 한글, 영문, 숫자로 입력해 주세요.");
    if (pw.length < 6 || pw.length > 72) throw bad("비밀번호는 6자 이상으로 입력해 주세요.");
    if (!name) throw bad("이름을 입력해 주세요.");
    const birthday = str(body.Birthday, 8);
    if (birthday && !/^\d{8}$/.test(birthday)) throw bad("생년월일은 숫자 8자리로 입력해 주세요.");
    const gender = ["male", "female"].includes(body.Gender) ? body.Gender : "";
    const store = await getStore();
    const created = await store.setNX(userKey(id), {
      UserID: id,
      pw: hashPassword(pw),
      Name: name,
      Birthday: birthday,
      Gender: gender,
      results: [],
      joined: new Date().toISOString(),
    });
    if (!created) throw new HttpError(409, "이미 사용 중인 아이디입니다.");
    return { ok: true, UserID: id, Name: name, token: issueToken(id) };
  },

  async login(ctx) {
    const { body } = ctx;
    await limit(ctx, "login", 20, 600);
    const id = str(body.UserID, 20);
    const pw = typeof body.UserPW === "string" ? body.UserPW : "";
    const user = id ? await (await getStore()).get(userKey(id)) : null;
    if (!user || !checkPassword(pw, user.pw))
      throw new HttpError(401, "아이디 또는 비밀번호가 올바르지 않습니다.");
    return { UserID: user.UserID, Name: user.Name, token: issueToken(user.UserID) };
  },

  async updateUserData(ctx) {
    const userID = requireUser(ctx);
    if (!isValidChoice(ctx.body.choice)) throw bad("테스트 결과 값이 올바르지 않습니다.");
    const store = await getStore();
    const user = await store.get(userKey(userID));
    if (!user) throw new HttpError(404, "사용자를 찾을 수 없습니다.");
    const results = (user.results || []).filter((r) => r.choice !== ctx.body.choice);
    results.push({ choice: ctx.body.choice, date: new Date().toISOString() });
    user.results = results.slice(-30);
    await store.set(userKey(userID), user);
    return { ok: true };
  },

  async scanUsers(ctx) {
    const userID = requireUser(ctx);
    const user = await (await getStore()).get(userKey(userID));
    if (!user) throw new HttpError(404, "사용자를 찾을 수 없습니다.");
    return {
      UserID: user.UserID,
      Name: user.Name,
      results: (user.results || [])
        .filter((r) => isValidChoice(r.choice))
        .reverse()
        .map((r) => ({ choice: r.choice, date: r.date, ...recommend(r.choice) })),
    };
  },

  // 여행 후기
  async scanComment() {
    const store = await getStore();
    const ids = await store.zrevrange("reviews", 0, 199);
    const rows = await Promise.all(ids.map((id) => store.get("review:" + id)));
    return rows
      .filter(Boolean)
      .map(({ id, title, author, date }) => ({ id, title, author, date }));
  },

  async getComment({ body }) {
    const id = str(body.id, 40);
    const review = id ? await (await getStore()).get("review:" + id) : null;
    if (!review) throw new HttpError(404, "해당 후기를 찾을 수 없습니다.");
    const { images, ...rest } = review;
    return { ...rest, imageUrls: (images || []).map((i) => `/api?fn=image&id=${i}`) };
  },

  async addComment(ctx) {
    const author = requireUser(ctx);
    await limit(ctx, "review", 20, 3600);
    const title = str(ctx.body.title, 60);
    const content = str(ctx.body.content, 5000);
    if (!title) throw bad("제목을 입력해 주세요.");
    if (!content) throw bad("후기 내용을 입력해 주세요.");
    const raw = Array.isArray(ctx.body.images) ? ctx.body.images.slice(0, 4) : [];
    const store = await getStore();
    const images = [];
    for (const dataUrl of raw) {
      const m = typeof dataUrl === "string" && dataUrl.match(IMAGE_RE);
      if (!m) throw bad("이미지 형식이 올바르지 않습니다.");
      if (m[2].length > 700_000) throw bad("이미지가 너무 큽니다.");
      const imgId = crypto.randomUUID();
      await store.set("img:" + imgId, { type: m[1], data: m[2] });
      images.push(imgId);
    }
    const id = crypto.randomUUID();
    const now = Date.now();
    await store.set("review:" + id, {
      id,
      title,
      author,
      content,
      images,
      date: new Date(now).toISOString(),
    });
    await store.zadd("reviews", now, id);
    return { ok: true, id };
  },

  async deleteComment(ctx) {
    const userID = requireUser(ctx);
    const id = str(ctx.body.id, 40);
    const store = await getStore();
    const review = id ? await store.get("review:" + id) : null;
    if (!review) throw new HttpError(404, "해당 후기를 찾을 수 없습니다.");
    if (review.author !== userID) throw new HttpError(403, "작성자만 삭제할 수 있습니다.");
    await store.zrem("reviews", id);
    await store.del("review:" + id, ...(review.images || []).map((i) => "img:" + i));
    return { ok: true };
  },
};

async function image(query) {
  const id = str(query.id, 40);
  const img = /^[0-9a-f-]{36}$/.test(id) ? await (await getStore()).get("img:" + id) : null;
  if (!img) return { status: 404, headers: { "Content-Type": "text/plain" }, body: "not found" };
  return {
    status: 200,
    headers: {
      "Content-Type": img.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
    body: Buffer.from(img.data, "base64"),
  };
}

const json = (status, data) => ({
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  body: JSON.stringify(data),
});

// ctx: { method, fn, query, body, token, ip }
export async function handle(ctx) {
  try {
    if (ctx.method === "GET" && ctx.fn === "image") return await image(ctx.query || {});
    if (ctx.method !== "POST") return json(405, { error: "POST 요청만 지원합니다." });
    const fn = Object.hasOwn(fns, ctx.fn) ? fns[ctx.fn] : null;
    if (!fn) return json(404, { error: "알 수 없는 요청입니다." });
    const body = ctx.body && typeof ctx.body === "object" ? ctx.body : {};
    return json(200, await fn({ ...ctx, body }));
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    if (e instanceof StoreUnavailable) return json(503, { error: e.message });
    console.error(e);
    return json(500, { error: "서버 오류가 발생했습니다." });
  }
}
