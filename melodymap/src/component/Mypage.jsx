import React, { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import "../css/mypage.css";
import SideBar from "./SideBar";
import PlaceImage from "./PlaceImage";
import { api, session, youtubeSearch } from "../api";

const Mypage = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [loggedOut, setLoggedOut] = useState(!session.userID);

  useEffect(() => {
    if (loggedOut) return;
    let alive = true;
    api("scanUsers")
      .then((d) => alive && setResults(d.results))
      .catch((e) => {
        if (!alive) return;
        if (e.status === 401) setLoggedOut(true);
        else setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [loggedOut]);

  if (loggedOut) return <Navigate to="/login" replace />;

  const current = results?.[currentPage - 1];

  return (
    <div className="containermy">
      <div className="wrappermy">
        <SideBar />
        <div className="contentmy">
          <div className="mypageM">
            <p className="mypageTitle">나의 결과</p>
          </div>

          <div className="mypageinfo">
            {error && <p>{error}</p>}
            {!results && !error && <p>불러오는 중...</p>}
            {results && results.length === 0 && (
              <p>
                아직 저장한 결과가 없어요.
                <br />
                테스트 후 '결과 저장하기'를 눌러 보세요.
              </p>
            )}
            {current && (
              <>
                <p className="recoM">추천받은 여행지</p>
                {current.places.map((poi, index) => (
                  <div
                    key={index}
                    className="poiItem"
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate(`/detail?choice=${current.choice}&i=${index}`)}
                  >
                    <PlaceImage place={poi} className="poiImage" />
                    <p className="poiText">
                      {poi.poi_region} : {poi.poi_name}
                    </p>
                  </div>
                ))}
                <p className="recoM">추천받은 음악</p>
                {current.music.map((music, index) => (
                  <div key={index} className="musicItem">
                    <a href={youtubeSearch(music)} target="_blank" rel="noopener noreferrer">
                      <img
                        className="musicImage"
                        src={music.music_image}
                        alt={`${music.music_title} 앨범 커버`}
                        loading="lazy"
                      />
                    </a>
                    <p className="musicText">
                      {music.music_singer} : {music.music_title}
                    </p>
                  </div>
                ))}
              </>
            )}
          </div>

          <div className="pagination">
            {(results || []).map((_, page) => (
              <button
                key={page + 1}
                onClick={() => setCurrentPage(page + 1)}
                disabled={currentPage === page + 1}
                className="BtnM"
              >
                {page + 1}
              </button>
            ))}
          </div>
        </div>

        <button onClick={() => navigate("/travelwrite")} className="writeM">
          여행후기 쓰기
        </button>
      </div>
    </div>
  );
};

export default Mypage;
