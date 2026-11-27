import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "../css/reviewdetail.css";
import SideBar from "./SideBar";
import Modal from "./Modal";
import { api, session } from "../api";
import { formatDate } from "./TravelBoard";

const ReviewDetail = () => {
  const { entryId } = useParams();
  const navigate = useNavigate();
  const [entry, setEntry] = useState(null);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);

  useEffect(() => {
    let alive = true;
    api("getComment", { id: entryId })
      .then((d) => alive && setEntry(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [entryId]);

  const remove = async () => {
    if (!window.confirm("이 후기를 삭제할까요?")) return;
    try {
      await api("deleteComment", { id: entryId });
      navigate("/travelboard");
    } catch (e) {
      setModal(e.message);
    }
  };

  return (
    <div className="containerRD">
      <div className="wrapperRD">
        <SideBar />
        <div className="contentRD">
          {error && <p>{error}</p>}
          {!entry && !error && <p>불러오는 중...</p>}
          {entry && (
            <>
              <div className="headerRD">
                <p className="titleRD">{entry.title}</p>
                <p className="nameRD">
                  작성자: {entry.author} · {formatDate(entry.date)}
                </p>
              </div>
              <div className="lineRD"></div>
              <div>
                {entry.imageUrls.map((url, index) => (
                  <a key={index} href={url} target="_blank" rel="noopener noreferrer">
                    <img
                      src={url}
                      alt={`후기 사진 ${index + 1}`}
                      style={{ height: "100px", width: "100px", margin: "10px", objectFit: "cover" }}
                    />
                  </a>
                ))}
              </div>
            </>
          )}
          <div className="reviewRD">
            {entry && <div className="review-text">{entry.content}</div>}
            <button onClick={() => navigate("/travelboard")} className="saveRD">
              목록보기
            </button>
            {entry && entry.author === session.userID && (
              <button onClick={remove} className="saveRD">
                삭제
              </button>
            )}
          </div>
        </div>
      </div>
      <Modal isOpen={!!modal} message={modal} onClose={() => setModal(null)} />
    </div>
  );
};

export default ReviewDetail;
