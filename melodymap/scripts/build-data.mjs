// 원본 목록(seed-*.mjs)에 사진·좌표·앨범 커버를 붙여 server/data/*.js 를 만든다.
//   node scripts/build-data.mjs places   → 위키백과에서 여행지 사진과 좌표
//   node scripts/build-data.mjs music    → iTunes 검색에서 앨범 커버
// 이미 받아 둔 결과는 scripts/.cache 에 저장해 두고 다시 받지 않는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLACES, REGION_CENTER, NEAR } from "./seed-places.mjs";
import { SONGS } from "./seed-music.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const cacheDir = path.join(here, ".cache");
const outDir = path.join(here, "..", "api", "_lib", "data");
fs.mkdirSync(cacheDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

const UA = "melodymap-data-builder/1.0 (personal project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const loadCache = (name) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(cacheDir, name), "utf8"));
  } catch {
    return {};
  }
};
const saveCache = (name, data) =>
  fs.writeFileSync(path.join(cacheDir, name), JSON.stringify(data, null, 1));
const writeModule = (file, name, data) =>
  fs.writeFileSync(
    path.join(outDir, file),
    `// scripts/build-data.mjs 가 만든 파일. 직접 고치지 말고 seed 파일을 고친 뒤 다시 생성한다.\nexport const ${name} = ${JSON.stringify(data, null, 1)};\n`
  );

async function getJSON(url) {
  for (let i = 0; i < 6; i++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return res.json();
    const wait = Number(res.headers.get("retry-after")) || 5 * (i + 1);
    await sleep((wait + 2) * 1000);
  }
  return null;
}

// 여러 문서를 한 번에 조회한다(요청 수를 줄여 위키백과 속도 제한을 피한다).
async function wikiBatch(titles, cache) {
  for (let i = 0; i < titles.length; i += 40) {
    const chunk = titles.slice(i, i + 40);
    const base =
      "https://ko.wikipedia.org/w/api.php?action=query&format=json&redirects=1" +
      "&prop=pageimages|coordinates&piprop=thumbnail|name&pithumbsize=800&pilimit=50&colimit=max&titles=" +
      encodeURIComponent(chunk.join("|"));
    const alias = {};
    const pages = {};
    let cont = "";
    for (let guard = 0; guard < 8; guard++) {
      const data = await getJSON(base + cont);
      if (!data) throw new Error("위키백과 조회 실패");
      for (const n of data.query?.normalized || []) alias[n.from] = n.to;
      for (const r of data.query?.redirects || []) alias[r.from] = r.to;
      for (const p of Object.values(data.query?.pages || {})) {
        if (p.missing !== undefined) continue;
        const prev = pages[p.title] || {};
        pages[p.title] = {
          title: p.title,
          img: p.thumbnail?.source?.split("?")[0] || prev.img || null,
          file: p.pageimage || prev.file || null,
          lat: p.coordinates?.[0]?.lat ?? prev.lat ?? null,
          lng: p.coordinates?.[0]?.lon ?? prev.lng ?? null,
        };
      }
      await sleep(2500);
      if (!data.continue) break;
      cont = "&" + new URLSearchParams(data.continue).toString();
    }
    for (const t of chunk) {
      let to = t;
      for (let k = 0; k < 3 && alias[to]; k++) to = alias[to];
      cache[t] = pages[to] || { missing: true };
    }
    saveCache("wiki.json", cache);
  }
}

// 위키백과에 좌표가 없는 곳은 OpenStreetMap 검색으로 좌표를 찾는다.
async function geocode(query) {
  const url =
    "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&accept-language=ko&q=" +
    encodeURIComponent(query);
  const data = await getJSON(url);
  await sleep(1200);
  return data?.[0] ? { lat: Number(data[0].lat), lng: Number(data[0].lon) } : { none: true };
}

const GENERIC = /(군|시|읍|면|동)( \(.+\))?$/;

async function buildPlaces() {
  const wiki = loadCache("wiki.json");
  const geo = loadCache("geo.json");
  let picks = {};
  try {
    picks = JSON.parse(fs.readFileSync(path.join(here, "image-picks.json"), "utf8"));
  } catch {}
  const need = [...new Set(PLACES.flatMap((p) => p.wiki))].filter((t) => !wiki[t]);
  if (need.length) await wikiBatch(need, wiki);

  const out = [];
  const missing = [];
  for (const p of PLACES) {
    const [clat, clng] = REGION_CENTER[p.region];
    const inRegion = (c) =>
      c && c.lat != null && Math.abs(c.lat - clat) < 0.45 && Math.abs(c.lng - clng) < 0.6;
    const hits = p.wiki.map((t) => wiki[t]).filter((h) => h && !h.missing);
    const specific = hits.filter((h) => !GENERIC.test(h.title));

    // 사진: 직접 고른 사진 > 위키백과 문서의 대표 사진
    let img = null;
    let file = null;
    if (p.name in picks) {
      if (picks[p.name]) ({ img, file } = picks[p.name]);
    } else {
      const h = specific.find((x) => x.img) || hits.find((x) => x.img);
      if (h) ({ img, file } = h);
    }

    // 좌표: 해당 장소 문서의 좌표 > OpenStreetMap 검색 > 지역 중심
    let pos = specific.find(inRegion);
    if (!pos) {
      const q = p.region + " " + p.name.replace(/ ?\(.*\)/, "");
      if (!geo[q]) {
        geo[q] = await geocode(q);
        saveCache("geo.json", geo);
      }
      if (inRegion(geo[q])) pos = geo[q];
      else {
        // 지역명을 빼고 한 번 더 찾는다.
        const q2 = p.name.replace(/ ?(.*)/, "");
        if (!geo[q2]) {
          geo[q2] = await geocode(q2);
          saveCache("geo.json", geo);
        }
        if (inRegion(geo[q2])) pos = geo[q2];
      }
    }
    if (!img) missing.push(p.name);
    out.push({
      poi_name: p.name,
      poi_region: p.region,
      poi_tag: p.kw,
      poi_desc: p.desc,
      img_rname: img,
      img_credit: file ? "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file) : null,
      lat: pos ? pos.lat : NEAR[p.name]?.[0] ?? clat,
      lng: pos ? pos.lng : NEAR[p.name]?.[1] ?? clng,
      approx: pos ? false : NEAR[p.name] ? "near" : "region",
      traits: p.t,
    });
    console.log((img ? "ok   " : "MISS ") + p.region + " " + p.name + (pos ? "" : NEAR[p.name] ? "  (근처)" : "  (지역 중심)"));
  }
  writeModule("places.js", "PLACES", out);
  console.log(out.length + "곳 중 사진 없음 " + missing.length + "곳, 좌표 근사 " + out.filter((x) => x.approx).length + "곳");
  console.log("사진 없음: " + missing.join(", "));
}

const BAD = /karaoke|instrumental|inst\.|mr\b|가라오케|반주|오르골|music box|lullaby|piano ver|cover/i;

async function itunes(term) {
  const url =
    "https://itunes.apple.com/search?country=us&lang=ko_kr&media=music&entity=song&limit=8&term=" +
    encodeURIComponent(term);
  const data = await getJSON(url);
  const list = (data?.results || []).filter(
    (x) => !BAD.test(x.trackName + " " + x.artistName + " " + x.collectionName + " " + x.primaryGenreName)
  );
  return list[0] || null;
}

async function buildMusic() {
  const cache = loadCache("music.json");
  const out = [];
  const missing = [];
  for (const s of SONGS) {
    const key = s.singer + " - " + s.title;
    let hit = cache[key];
    if (!hit) {
      const r = (await itunes(s.q || `${s.singer} ${s.title}`)) || (await itunes(s.title));
      hit = r
        ? { img: r.artworkUrl100.replace("100x100bb", "300x300bb"), track: r.trackName, artist: r.artistName }
        : { img: null };
      cache[key] = hit;
      saveCache("music.json", cache);
      await sleep(3300); // iTunes 검색은 분당 20회 정도로 제한된다.
    }
    if (!hit.img) missing.push(key);
    out.push({
      music_title: s.title,
      music_singer: s.singer,
      music_genre: s.genre,
      music_image: hit.img,
      moods: s.m,
    });
    console.log((hit.img ? "ok   " : "MISS ") + key + (hit.track ? `  ← ${hit.artist} / ${hit.track}` : ""));
  }
  writeModule("music.js", "MUSIC", out);
  console.log(`\n${out.length}곡 중 커버 없음 ${missing.length}곡: ${missing.join(" | ")}`);
}

const what = process.argv[2];
if (what === "places") await buildPlaces();
else if (what === "music") await buildMusic();
else console.log("usage: node scripts/build-data.mjs places|music");
