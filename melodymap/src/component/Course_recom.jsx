import React from "react";
import { useNavigate } from "react-router-dom";
import "../css/Test.css";
import SideBar from "./SideBar";
import { REGIONS } from "../data/mbti";

const CourseRecom = () => {
  const navigate = useNavigate();
  return (
    <div className="container">
      <div className="wrapper">
        <SideBar />
        <div>
          <h1>여행지 선택</h1>
          <div className="region-grid">
            {REGIONS.map((region) => (
              <button
                key={region}
                className="region-btn"
                onClick={() => navigate(`/coursepreview?region=${encodeURIComponent(region)}`)}
              >
                {region}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseRecom;
