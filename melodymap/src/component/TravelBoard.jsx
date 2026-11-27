import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/travelboard.css";
import SideBar from "./SideBar";
import { api } from "../api";

const pageButton = {
  background: "none",
  border: "none",
  fontSize: "18px",
  cursor: "pointer",
  marginBottom: "10px",
  marginTop: "30px",
};

export const formatDate = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleDateString("ko-KR");
};

const TravelBoard = () => {
  const navigate = useNavigate();
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 7;

  useEffect(() => {
    let alive = true;
    api("scanComment")
      .then((d) => alive && setEntries(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const shortTitle = (title) => (title && title.length > 8 ? title.slice(0, 8) + "..." : title);
  const first = (currentPage - 1) * perPage;
  const current = (entries || []).slice(first, first + perPage);
  const pageCount = Math.ceil((entries?.length || 0) / perPage);

  return (
    <div className="container9">
      <div className="wrapper9">
        <SideBar />
        <div className="content9">
          <div>
            <p className="board9">여행 후기 게시판</p>
          </div>
          <div>
            <table className="table9">
              <thead>
                <tr>
                  <th>번호</th>
                  <th>여행후기</th>
                  <th>작성자</th>
                  <th>작성일시</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: "14px" }}>
                {current.map((entry, index) => (
                  <tr
                    key={entry.id}
                    onClick={() => navigate(`/reviewdetail/${entry.id}`)}
                    style={{ cursor: "pointer" }}
                  >
                    <td>{entries.length - first - index}</td>
                    <td>{shortTitle(entry.title)}</td>
                    <td>{entry.author}</td>
                    <td>{formatDate(entry.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {error && <p>{error}</p>}
            {!entries && !error && <p>불러오는 중...</p>}
            {entries && entries.length === 0 && <p>아직 후기가 없어요. 첫 후기를 남겨 보세요!</p>}
            <div className="pagination">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setCurrentPage(n)}
                  className={n === currentPage ? "active" : ""}
                  style={{ ...pageButton, fontWeight: n === currentPage ? "bold" : "normal" }}
                >
                  {n}
                </button>
              ))}
            </div>
            <button onClick={() => navigate("/travelwrite")} className="write9">
              글쓰기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TravelBoard;
