// 서버 호출과 로그인 세션 보관
export const session = {
  get userID() {
    return sessionStorage.getItem("userID");
  },
  get token() {
    return sessionStorage.getItem("token");
  },
  save({ UserID, token }) {
    sessionStorage.setItem("userID", UserID);
    sessionStorage.setItem("token", token);
  },
  clear() {
    sessionStorage.removeItem("userID");
    sessionStorage.removeItem("token");
  },
};

export async function api(fn, body = {}) {
  const headers = { "Content-Type": "application/json" };
  if (session.token) headers.Authorization = "Bearer " + session.token;
  const res = await fetch("/api?fn=" + encodeURIComponent(fn), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && fn !== "login") session.clear();
    const err = new Error(data?.error || "요청을 처리하지 못했습니다.");
    err.status = res.status;
    throw err;
  }
  return data;
}

// 여행지마다 음악 5곡씩 나눠 붙인다.
export function attachMusic(places, music) {
  return places.map((place, i) => ({ ...place, music: music.slice(i * 5, i * 5 + 5) }));
}

export const sleepOf = (choice) => (choice?.[9] === "G" ? "hotel" : "motel");

export const youtubeSearch = (m) =>
  "https://www.youtube.com/results?search_query=" +
  encodeURIComponent(`${m.music_singer} ${m.music_title}`);
