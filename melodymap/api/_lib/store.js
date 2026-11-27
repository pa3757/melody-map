// 저장소 계층. 배포 환경에서는 Upstash Redis(REST)를, 로컬 개발에서는 JSON 파일을 쓴다.
import fs from "node:fs";
import path from "node:path";

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const storeSecretSeed = token || "local-dev-only";

let cached;

async function redisStore() {
  const { Redis } = await import("@upstash/redis");
  const r = new Redis({ url, token });
  return {
    kind: "redis",
    get: (k) => r.get(k),
    set: (k, v) => r.set(k, v),
    setNX: async (k, v) => (await r.set(k, v, { nx: true })) === "OK",
    del: (...k) => r.del(...k),
    hincrby: (k, f, n) => r.hincrby(k, f, n),
    hgetall: async (k) => (await r.hgetall(k)) || {},
    zadd: (k, score, member) => r.zadd(k, { score, member }),
    zrevrange: (k, start, stop) => r.zrange(k, start, stop, { rev: true }),
    zrem: (k, member) => r.zrem(k, member),
    incrEx: async (k, ttl) => {
      const n = await r.incr(k);
      if (n === 1) await r.expire(k, ttl);
      return n;
    },
  };
}

function fileStore() {
  const file = path.join(process.cwd(), ".data", "store.json");
  let db = { kv: {}, hash: {}, zset: {}, exp: {} };
  try {
    db = { ...db, ...JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch {}
  const save = () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(db));
  };
  const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  return {
    kind: "file",
    get: async (k) => clone(db.kv[k]),
    set: async (k, v) => {
      db.kv[k] = clone(v);
      save();
    },
    setNX: async (k, v) => {
      if (k in db.kv) return false;
      db.kv[k] = clone(v);
      save();
      return true;
    },
    del: async (...keys) => {
      for (const k of keys) delete db.kv[k];
      save();
    },
    hincrby: async (k, f, n) => {
      db.hash[k] ??= {};
      db.hash[k][f] = (db.hash[k][f] || 0) + n;
      save();
      return db.hash[k][f];
    },
    hgetall: async (k) => clone(db.hash[k] || {}),
    zadd: async (k, score, member) => {
      db.zset[k] ??= {};
      db.zset[k][member] = score;
      save();
    },
    zrevrange: async (k, start, stop) => {
      const all = Object.entries(db.zset[k] || {})
        .sort((a, b) => b[1] - a[1])
        .map((e) => e[0]);
      return all.slice(start, stop < 0 ? undefined : stop + 1);
    },
    zrem: async (k, member) => {
      if (db.zset[k]) delete db.zset[k][member];
      save();
    },
    incrEx: async (k, ttl) => {
      const now = Date.now();
      if (!db.exp[k] || db.exp[k].until < now) db.exp[k] = { n: 0, until: now + ttl * 1000 };
      db.exp[k].n += 1;
      save();
      return db.exp[k].n;
    },
  };
}

export class StoreUnavailable extends Error {}

export async function getStore() {
  if (cached) return cached;
  if (url && token) cached = await redisStore();
  else if (!process.env.VERCEL) cached = fileStore();
  else throw new StoreUnavailable("저장소가 아직 연결되지 않았습니다.");
  return cached;
}
