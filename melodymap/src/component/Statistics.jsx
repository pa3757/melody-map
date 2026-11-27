import React, { useEffect, useState } from "react";
import "../css/statistics.css";
import MBTIBarChart from "./Barchart";
import SideBar from "./SideBar";
import { api } from "../api";
import { MBTI_TYPES } from "../data/mbti";

const Statistics = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api("stats")
      .then((d) => alive && setStats(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const rows = (stats || []).map((s) => ({
    type: MBTI_TYPES[s.type].text.replace(" 여행가", ""),
    count: s.count,
  }));
  const total = rows.reduce((n, r) => n + r.count, 0);

  return (
    <div className="containerS">
      <div className="wrapperS">
        <div className="contentS">
          <SideBar />
          <div className="rankS">
            <p style={{ fontFamily: "WavvePADO-Regular", fontSize: "30px" }}>전체 유형 통계</p>
            {error && <p>{error}</p>}
            {!stats && !error && <p>불러오는 중...</p>}
            {stats && <p>지금까지 {total}명이 테스트했어요</p>}
            {stats && (
              <>
                <div className="firstS">
                  <MBTIBarChart mbtiData={rows.slice(0, 8)} className="barchart" />
                </div>
                <div className="secondS">
                  <MBTIBarChart mbtiData={rows.slice(8)} className="barchart" />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Statistics;
