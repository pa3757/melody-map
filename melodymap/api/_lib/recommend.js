// 10문항 답(choice)으로 여행지 4곳과 음악 20곡을 고른다. 같은 답에는 항상 같은 결과가 나온다.
import { PLACES } from "./data/places.js";
import { MUSIC } from "./data/music.js";

const AXES = ["EI", "NS", "TF", "JP", "ZM", "OD", "AW", "LQ", "BX", "RG"];

export function isValidChoice(choice) {
  return (
    typeof choice === "string" &&
    choice.length === AXES.length &&
    [...choice].every((ch, i) => AXES[i].includes(ch))
  );
}

// 각 답이 어떤 여행 성향에 점수를 주는지
const PLACE_WEIGHT = {
  E: { lively: 1, city: 0.5 },
  I: { quiet: 1, rest: 0.5 },
  N: { romantic: 0.5, nature: 0.3 },
  S: { food: 0.3, active: 0.3 },
  T: { history: 0.8 },
  F: { romantic: 0.8 },
  J: { city: 0.2, history: 0.2 },
  P: { island: 0.3, nature: 0.2 },
  Z: { sea: 3, island: 0.7, active: 0.3, mountain: -1 },
  M: { mountain: 3, nature: 0.5, sea: -0.7, island: -0.5 },
  O: { nature: 1.5, rest: 0.3 },
  D: { food: 2.5, city: 0.3 },
  A: { active: 1.5, lively: 0.3 },
  W: { rest: 1.5, quiet: 0.3 },
  L: { lively: 1.5, city: 0.5 },
  Q: { quiet: 1.5 },
  B: { island: -1, city: 0.3 },
  X: { island: 0.8, sea: 0.2 },
};

const MOOD_FROM_ANSWER = {
  E: { energetic: 0.6 },
  I: { calm: 0.6 },
  F: { romantic: 0.8 },
  T: { retro: 0.3 },
  Z: { sea: 1 },
  M: { nature: 0.8, retro: 0.6 },
  O: { nature: 0.6, calm: 0.3 },
  D: { retro: 0.5, energetic: 0.3 },
  A: { energetic: 1 },
  W: { calm: 1 },
  L: { energetic: 1, city: 0.4 },
  Q: { calm: 1 },
  B: { drive: 0.8 },
  X: { night: 0.8 },
};

const MOOD_FROM_TRAIT = {
  sea: { sea: 1.5 },
  island: { sea: 0.8, calm: 0.3 },
  mountain: { nature: 1.2 },
  nature: { nature: 1 },
  rest: { calm: 1 },
  quiet: { calm: 1 },
  lively: { energetic: 1 },
  active: { energetic: 1, drive: 0.5 },
  romantic: { romantic: 1.2, night: 0.3 },
  city: { city: 1, night: 0.5 },
  food: { retro: 1, energetic: 0.4 },
  history: { retro: 0.8, calm: 0.4 },
};

// 문자열 → 0~1 사이의 고정된 값
function jitter(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function addInto(target, src, scale = 1) {
  for (const [k, v] of Object.entries(src || {})) target[k] = (target[k] || 0) + v * scale;
}

function placeScore(place, weight) {
  let sum = 0;
  for (const t of place.traits) sum += weight[t] || 0;
  return sum / Math.sqrt(place.traits.length);
}

const strip = ({ traits, moods, ...rest }) => rest;

export function recommend(choice) {
  const weight = {};
  for (const ch of choice) addInto(weight, PLACE_WEIGHT[ch]);

  const byRegion = {};
  for (const p of PLACES) {
    (byRegion[p.poi_region] ??= []).push({ p, s: placeScore(p, weight) });
  }
  let best = null;
  for (const [region, list] of Object.entries(byRegion)) {
    list.sort((a, b) => b.s - a.s);
    const top = list.slice(0, 3);
    const score = top.reduce((n, x) => n + x.s, 0) / top.length + jitter(choice + region) * 1.3;
    if (!best || score > best.score) best = { region, score, list };
  }
  const places = best.list.slice(0, 4).map((x) => x.p);

  const answerMood = {};
  for (const ch of choice) addInto(answerMood, MOOD_FROM_ANSWER[ch]);
  const used = new Set();
  const music = [];
  for (const place of places) {
    const mood = { ...answerMood };
    for (const t of place.traits) addInto(mood, MOOD_FROM_TRAIT[t]);
    const ranked = MUSIC.filter((m) => !used.has(m.music_title + m.music_singer))
      .map((m) => ({
        m,
        s:
          m.moods.reduce((n, x) => n + (mood[x] || 0), 0) / Math.sqrt(m.moods.length) +
          jitter(choice + place.poi_name + m.music_title) * 1.5,
      }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 5);
    for (const { m } of ranked) {
      used.add(m.music_title + m.music_singer);
      music.push(strip(m));
    }
  }
  return { region: best.region, places: places.map(strip), music };
}
