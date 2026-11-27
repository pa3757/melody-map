// 위키백과 대표 사진이 없거나 부적절한 여행지에 대해 위키미디어 공용에서 후보 사진을 찾는다.
//   node scripts/find-images.mjs          → scripts/.cache/candidates.json 생성
// 고른 결과는 scripts/image-picks.json 에 { "여행지명": 후보번호 } 로 적는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const cacheFile = path.join(here, ".cache", "candidates.json");
const UA = "melodymap-data-builder/1.0 (personal project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const QUERIES = {
  "가우도": ["Gaudo Gangjin", "가우도"],
  "백련사": ["Baengnyeonsa Gangjin", "강진 백련사"],
  "마량항": ["Maryang port Gangjin", "마량항"],
  "강진만 생태공원": ["Gangjin Bay reed", "강진만"],
  "팔영산": ["Paryeongsan", "팔영산"],
  "남열해돋이해수욕장": ["Namyeol beach Goheung", "고흥 남열"],
  "광양 매화마을": ["Gwangyang Maehwa village", "광양 매화마을"],
  "백운산": ["Baegunsan Gwangyang", "광양 백운산"],
  "배알도 섬 정원": ["Baealdo", "배알도"],
  "광양불고기 특화거리": ["Gwangyang bulgogi", "광양불고기"],
  "구례 산수유마을": ["Gurye sansuyu", "구례 산수유"],
  "빛가람 호수공원": ["Bitgaram lake park Naju", "빛가람 호수공원"],
  "국립나주박물관": ["Naju National Museum", "국립나주박물관"],
  "메타세쿼이아 가로수길": ["Damyang Metasequoia road", "담양 메타세쿼이아"],
  "관방제림": ["Gwanbangjerim", "관방제림"],
  "평화광장과 춤추는 바다분수": ["Mokpo Peace Plaza fountain", "목포 평화광장"],
  "회산백련지": ["Hoesan white lotus Muan", "회산백련지"],
  "무안황토갯벌랜드": ["Muan tidal flat", "무안 갯벌"],
  "톱머리해수욕장": ["Topmeori beach Muan", "톱머리"],
  "율포해수욕장": ["Yulpo beach Boseong", "율포해수욕장"],
  "벌교 꼬막거리": ["Beolgyo cockle", "벌교 꼬막"],
  "제암산자연휴양림": ["Jeamsan", "제암산"],
  "대원사": ["Daewonsa Boseong", "보성 대원사"],
  "순천 드라마촬영장": ["Suncheon drama film set", "순천 드라마촬영장"],
  "퍼플섬 (반월·박지도)": ["Purple island Sinan", "Banwol Bakji purple bridge", "퍼플섬"],
  "비금도 하트해변": ["Bigeumdo", "비금도 하누넘"],
  "낭만포차거리": ["Yeosu night sea", "여수 낭만포차"],
  "금오도 비렁길": ["Geumodo Yeosu", "금오도 비렁길"],
  "백수해안도로": ["Baeksu coastal road Yeonggwang", "백수해안도로"],
  "불갑사": ["Bulgapsa", "불갑사"],
  "법성포 굴비거리": ["Yeonggwang gulbi", "영광 굴비"],
  "가마미해수욕장": ["Gamami beach", "가마미해수욕장"],
  "왕인박사유적지": ["Wangin shrine Yeongam", "왕인박사유적지"],
  "청산도": ["Cheongsando", "청산도"],
  "완도타워": ["Wando Tower", "완도타워"],
  "정남진 편백숲 우드랜드": ["Jangheung cypress forest", "장흥 우드랜드"],
  "천관산": ["Cheongwansan", "천관산"],
  "정남진 장흥토요시장": ["Jangheung samhap", "장흥 토요시장"],
  "정남진 전망대": ["Jeongnamjin observatory", "정남진 전망대"],
  "세방낙조": ["Sebang sunset Jindo", "세방낙조"],
  "신비의 바닷길": ["Jindo sea parting", "진도 신비의 바닷길"],
  "관매도": ["Gwanmaedo", "관매도"],
  "화개장터": ["Hwagae market", "화개장터"],
  "최참판댁": ["Choi Champan house Hadong", "최참판댁"],
  "삼성궁": ["Samseonggung", "삼성궁"],
  "용천사": ["Yongcheonsa Hampyeong", "함평 용천사"],
  "돌머리해수욕장": ["Dolmeori beach Hampyeong", "돌머리해수욕장"],
  "함평자연생태공원": ["Hampyeong ecological park", "함평자연생태공원"],
  "두륜산 케이블카": ["Duryunsan", "두륜산"],
  "우수영 관광지": ["Uldolmok", "우수영 명량"],
  "화순 고인돌 유적": ["Hwasun dolmen", "화순 고인돌"],
  "만연산 치유의 숲": ["Manyeonsa Hwasun", "만연사"],
  "세량지": ["Seryangji", "세량지"],
  "독천 낙지거리": ["Galnaktang", "nakji bokkeum", "연포탕"],
  "무안 낙지골목": ["Sannakji", "세발낙지"],
  "나주곰탕 거리": ["Naju gomtang", "나주곰탕"],
  "영산포 홍어거리": ["Hongeo samhap", "홍어삼합"],
  "담양 떡갈비·국수거리": ["Tteokgalbi", "떡갈비"],
  "순천 웃장 국밥거리": ["Dwaeji gukbap", "돼지국밥"],
  "완도 전복거리": ["Korean abalone dish jeonbok", "전복구이"],
  "함평 한우비빔밥거리": ["Yukhoe bibimbap", "육회비빔밥"],
  "하동 송림과 재첩거리": ["Hadong Songnim", "하동 송림"],
};

async function search(q) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search" +
    "&gsrnamespace=6&gsrlimit=6&gsrsearch=" +
    encodeURIComponent("filetype:bitmap " + q) +
    "&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=800";
  for (let i = 0; i < 6; i++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) {
      const data = await res.json();
      return Object.values(data.query?.pages || {})
        .sort((a, b) => a.index - b.index)
        .map((p) => ({ file: p.title.replace(/^File:/, ""), info: p.imageinfo?.[0] }))
        .filter((x) => x.info && x.info.mime === "image/jpeg" && x.info.width >= 600)
        .map((x) => ({ file: x.file, img: x.info.thumburl, w: x.info.width, h: x.info.height }));
    }
    await sleep(((Number(res.headers.get("retry-after")) || 10) + 2) * 1000);
  }
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let cache = {};
  try {
    cache = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
  } catch {}
  for (const [name, qs] of Object.entries(QUERIES)) {
    if (cache[name]?.length) continue;
    const seen = new Set();
    const list = [];
    for (const q of qs) {
      for (const c of await search(q)) {
        if (!seen.has(c.file) && list.length < 6) {
          seen.add(c.file);
          list.push(c);
        }
      }
      await sleep(2500);
      if (list.length >= 6) break;
    }
    cache[name] = list;
    fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 1));
    console.log(name, list.length);
  }
}
