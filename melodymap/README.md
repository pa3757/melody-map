# Melody Map (2026 재구성판)

10개의 취향 질문으로 전남 여행지와 음악을 추천하는 서비스입니다.
원래는 React(CRA) + Spring Boot(Lambda) + DynamoDB + S3 구조였지만 AWS 리소스가 내려가 있어,
같은 화면과 기능을 유지하면서 Vercel 한 곳에서 돌아가도록 다시 구성했습니다.

배포 주소: https://melodymap-nine.vercel.app

## 구조

| 영역 | 기술 | 위치 |
| --- | --- | --- |
| 화면 | React 18, React Router, Chart.js, Vite | `src/` |
| API | Vercel 서버리스 함수 1개 (`/api?fn=이름`) | `api/index.js`, `api/_lib/` |
| 저장소 | Upstash Redis (회원, 저장한 결과, 후기, 후기 사진, 유형 통계) | `api/_lib/store.js` |
| 추천 데이터 | 저장소에 포함된 정적 데이터 (여행지, 음악, 코스) | `api/_lib/data/` |

원본과 달라진 점

- 추천 데이터: 원본 DynamoDB 데이터가 남아 있지 않아 여행지 106곳, 음악 126곡, 코스 42개를 새로 작성했습니다.
  여행지 사진은 위키백과·위키미디어 공용, 앨범 커버는 iTunes 검색 결과의 주소를 씁니다.
- 추천 방식: 미리 계산한 1,024개 결과 대신, 답변마다 여행 성향 점수를 매겨 지역과 여행지, 음악을 고릅니다(`api/_lib/recommend.js`). 같은 답에는 항상 같은 결과가 나옵니다.
- 회원: 비밀번호는 scrypt 해시로 저장하고, 로그인하면 서명된 토큰을 발급해 저장·후기 작성 때 확인합니다.
- 후기 사진: 브라우저에서 1000px 이하로 줄여 저장소에 넣고 `/api?fn=image` 로 내려줍니다(S3 키가 필요 없습니다).
- 지도: 카카오 지도 대신 키가 필요 없는 OpenStreetMap 을 넣고, 카카오맵·네이버 지도 검색 링크를 함께 둡니다.
- 공유: 카카오톡 전용 공유 대신 기기 공유 창(또는 링크 복사)과 페이스북·네이버·X·텔레그램 링크를 씁니다.
- 통계: 고정된 숫자 대신 실제 테스트 횟수를 유형별로 집계합니다.

## 로컬 실행

```bash
npm install
npm run dev
```

저장소 환경 변수가 없으면 `.data/store.json` 파일을 저장소로 씁니다. 따로 준비할 것은 없습니다.

## 배포

```bash
vercel deploy --prod
```

회원·후기·통계 기능은 Upstash Redis 가 프로젝트에 연결되어 있어야 동작합니다.
연결하면 `KV_REST_API_URL`, `KV_REST_API_TOKEN` 환경 변수가 자동으로 들어옵니다.

```bash
vercel integration add upstash/upstash-kv
```

## 추천 데이터 고치기

- 여행지: `scripts/seed-places.mjs` 를 고친 뒤 `npm run data:places`
- 음악: `scripts/seed-music.mjs` 를 고친 뒤 `npm run data:music`
- 코스: `api/_lib/data/courses.js` 를 직접 수정
- 사진을 직접 지정하려면 `scripts/image-picks.json` 에 `{ "여행지명": { "img": 주소, "file": 공용 파일명 } }` 을 적습니다.
