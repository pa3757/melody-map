import crypto from "node:crypto";
import { storeSecretSeed } from "./store.js";

const secret =
  process.env.SESSION_SECRET ||
  crypto.createHash("sha256").update("melodymap-session:" + storeSecretSeed).digest("hex");

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 32);
  return salt.toString("hex") + ":" + hash.toString("hex");
}

export function checkPassword(pw, stored) {
  const [saltHex, hashHex] = String(stored || "").split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(pw, Buffer.from(saltHex, "hex"), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

const sign = (data) => crypto.createHmac("sha256", secret).update(data).digest("base64url");

const WEEK = 7 * 24 * 60 * 60 * 1000;

export function issueToken(userID) {
  const data = Buffer.from(userID).toString("base64url") + "." + (Date.now() + WEEK);
  return data + "." + sign(data);
}

export function verifyToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const data = parts[0] + "." + parts[1];
  const a = Buffer.from(sign(data));
  const b = Buffer.from(parts[2]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(parts[1]) < Date.now()) return null;
  return Buffer.from(parts[0], "base64url").toString();
}
