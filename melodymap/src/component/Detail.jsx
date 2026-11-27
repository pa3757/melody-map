import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../css/detail.css";
import SideBar from "./SideBar";
import MapView from "./MapView";
import PlaceImage from "./PlaceImage";
import LoadingModal from "./LoadingModal";
import { api, attachMusic, sleepOf, youtubeSearch } from "../api";

const Detail = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const choice = params.get("choice");
  const index = Number(params.get("i")) || 0;
  const [data, setData] = useState(location.state?.data || null);
  const [error, setError] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (data) return;
    if (!choice) {
      setError("여행지 정보를 찾을 수 없습니다.");
      return;
    }
    let alive = true;
    api("getChoice", { choice })
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [choice, data]);

  if (error) {
    return (
      <div className="containerD">
        <div className="wrapperD">
          <div className="allD">
            <SideBar />
            <p>{error}</p>
            <button className="Btn1" onClick={() => navigate("/")}>
              처음으로
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!data) return <LoadingModal isOpen />;

  const place = attachMusic(data.places, data.music)[index] || attachMusic(data.places, data.music)[0];
  const sleep = sleepOf(choice);

  const goSleep = () => {
    const region = encodeURIComponent(place.poi_region);
    const url = `https://www.yanolja.com/search/${region}/keyword-${sleep}?advert=KEYWORD&keyword=${region}&searchKeyword=${encodeURIComponent(place.poi_name)}&pathDivision=keyword-${sleep}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="containerD">
      <div className="wrapperD">
        <div className="allD">
          <SideBar />

          <div>
            <p className="travelD">{place.poi_name}</p>
            <p className="explainD">{place.poi_tag.join(", ")}</p>
            <PlaceImage place={place} className="imageD" />
            {place.img_credit && (
              <p className="img-credit">
                사진:{" "}
                <a href={place.img_credit} target="_blank" rel="noopener noreferrer">
                  위키미디어 공용
                </a>
              </p>
            )}
            <p className="explain2D">상세설명</p>
            <div className="lineD"></div>
            <p
              className={`explain3D ${isExpanded ? "expanded" : ""}`}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {place.poi_desc}
            </p>
          </div>

          <p className="recoD">추천음악</p>
          <p>※앨범커버를 클릭하여 Youtube로이동</p>
          <div className="lineD"></div>

          <div className="musicTableContainer">
            <table className="musicTD">
              <thead>
                <tr>
                  <th>번호</th>
                  <th>곡정보</th>
                  <th>가수</th>
                  <th>장르</th>
                </tr>
              </thead>
              <tbody>
                {place.music.map((music, i) => (
                  <tr key={i} className="musicRow">
                    <td>{i + 1}</td>
                    <td className="musicTitleCell">
                      <a href={youtubeSearch(music)} target="_blank" rel="noopener noreferrer">
                        <img
                          src={music.music_image}
                          alt={`${music.music_title} 앨범 커버`}
                          className="sing1D"
                          loading="lazy"
                        />
                      </a>
                      {music.music_title}
                    </td>
                    <td>{music.music_singer}</td>
                    <td>{music.music_genre}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <p className="mapD">지도</p>
            <div className="lineD"></div>
            <MapView place={place} />
          </div>

          <button className="Btn1" onClick={goSleep}>
            근처 숙소보기
          </button>
        </div>
      </div>
    </div>
  );
};

export default Detail;
