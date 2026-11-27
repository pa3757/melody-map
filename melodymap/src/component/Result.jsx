import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../css/result.css";
import { useTest } from "../context/TestContext";
import SideBar from "./SideBar";
import Modal from "./Modal";
import LoadingModal from "./LoadingModal";
import PlaceImage from "./PlaceImage";
import { api, attachMusic, session } from "../api";
import { MBTI_TYPES } from "../data/mbti";

const SHARE_TITLE = "당신의 취향대로 떠나는 특별한 여행지 추천";

const saveButtonStyle = {
  backgroundColor: "rgb(212, 241, 253)",
  width: "220px",
  height: "50px",
  fontSize: "24px",
  borderRadius: "10px",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  margin: "40px auto",
};

// shared: 공유 링크(/resultshare)로 들어온 화면
const Result = ({ shared = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const test = useTest();
  const choice = new URLSearchParams(location.search).get("choice") || test.choice;
  const [data, setData] = useState(location.state?.data || null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [modal, setModal] = useState(null); // { message, to }

  useEffect(() => {
    if (data || !choice) return;
    let alive = true;
    api("getChoice", { choice })
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [choice, data]);

  if (!choice || error) {
    return (
      <div className="containerR">
        <div className="wrapperR">
          <SideBar />
          <div className="contentR">
            <p>{error || "아직 테스트 결과가 없어요."}</p>
            <button className="reco2R" onClick={() => navigate("/")}>
              테스트 하러 가기
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!data) return <LoadingModal isOpen />;

  const type = MBTI_TYPES[choice.slice(0, 4)];
  const places = attachMusic(data.places, data.music);
  const shareUrl = `${window.location.origin}/resultshare?choice=${choice}`;
  const enc = encodeURIComponent;

  const openDetail = (index) =>
    navigate(`/detail?choice=${choice}&i=${index}`, { state: { data } });

  const saveResult = async () => {
    if (!session.userID) {
      setModal({ message: "로그인이 필요합니다", to: "/login" });
      return;
    }
    try {
      await api("updateUserData", { choice });
      navigate("/mypage");
    } catch (e) {
      setModal({ message: e.message, to: e.status === 401 ? "/login" : null });
    }
  };

  const copyLink = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: SHARE_TITLE, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setModal({ message: "링크를 복사했어요" });
    } catch (e) {
      if (e.name !== "AbortError") setModal({ message: shareUrl });
    }
  };

  const shareLinks = [
    { label: "페이스북", img: "/image/facebook.png", url: `https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl)}` },
    { label: "네이버", img: "/image/naver.png", url: `https://share.naver.com/web/shareView?url=${enc(shareUrl)}&title=${enc(SHARE_TITLE)}` },
    { label: "X", text: "X", url: `https://twitter.com/intent/tweet?text=${enc(SHARE_TITLE)}&url=${enc(shareUrl)}` },
    { label: "텔레그램", text: "TG", url: `https://t.me/share/url?url=${enc(shareUrl)}&text=${enc(SHARE_TITLE)}` },
  ];

  return (
    <div className="containerR">
      <div className="wrapperR">
        <SideBar />
        <div className="contentR">
          <h1 className="d1R">
            {shared ? "친구는" : "당신은"}
            <br />
            <span className="recoR" style={{ color: type.color }}>
              {type.text}
            </span>
          </h1>
          <div className="tag-title">
            <p>{type.tags}</p>
            <p>{type.description}</p>
            <span className="travelD">추천지역 : {data.region}</span>
            <br />
            <br />
            <b>※사진을 클릭하면 세부정보와</b>
            <br />
            <b>&nbsp;&nbsp;&nbsp;음악추천을 받을 수 있어요!</b>
            <br />
            <br />
          </div>
          {places.slice(0, showAll ? places.length : 1).map((place, index) => (
            <div className="image-wrapperR" key={place.poi_name}>
              <div className="center1R">
                <button onClick={() => openDetail(index)} className="musicR">
                  <PlaceImage place={place} className="imageR" />
                </button>
                <div className="explain0R">
                  <p className="explain1R">{place.poi_tag.slice(0, 5).join(", ")}</p>
                  <p className="explain2R">{place.poi_name}</p>
                </div>
              </div>
            </div>
          ))}
          <button className="reco2R" onClick={() => setShowAll(!showAll)}>
            {showAll ? "숨기기" : "+ 더보기"}
          </button>
          <div>
            <p className="otherR">다른 여행가 통계</p>
            <button onClick={() => navigate("/statistics")} className="otherResult">
              보러가기
            </button>
            {shared ? (
              <button onClick={() => { test.resetChoice(); navigate("/"); }} style={saveButtonStyle}>
                나도 테스트하기
              </button>
            ) : (
              <button onClick={saveResult} style={saveButtonStyle}>
                결과 저장하기
              </button>
            )}
            <div className="share-row">
              <button className="share-btn share-copy" onClick={copyLink}>
                링크 공유
              </button>
              {shareLinks.map((s) => (
                <a
                  key={s.label}
                  className="share-btn"
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.label}로 공유`}
                >
                  {s.img ? <img src={s.img} alt="" /> : s.text}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Modal
        isOpen={!!modal}
        message={modal?.message}
        onClose={() => {
          const to = modal?.to;
          setModal(null);
          if (to) navigate(to);
        }}
      />
    </div>
  );
};

export default Result;
