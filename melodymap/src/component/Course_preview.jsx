import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../css/Test.css";
import SideBar from "./SideBar";
import { api } from "../api";

// 지역 코스 목록을 불러오는 훅. 목록·상세 화면이 함께 쓴다.
export function useCourses(region) {
  const [state, setState] = useState({ courses: null, error: "" });
  useEffect(() => {
    let alive = true;
    setState({ courses: null, error: "" });
    api("scanCourses", { Course_region: region })
      .then((d) => alive && setState({ courses: d[0].courses, error: "" }))
      .catch((e) => alive && setState({ courses: null, error: e.message }));
    return () => {
      alive = false;
    };
  }, [region]);
  return state;
}

const Coursepreview = () => {
  const navigate = useNavigate();
  const region = new URLSearchParams(useLocation().search).get("region") || "";
  const { courses, error } = useCourses(region);

  return (
    <div className="container">
      <div style={{ width: "360px" }} className="wrapper">
        <SideBar />
        <h1>{region}</h1>
        {error && <p>{error}</p>}
        {!courses && !error && <p>불러오는 중...</p>}
        {courses && <p>※클릭시 코스확인이 가능합니다.</p>}
        {courses?.map((course, index) => (
          <button
            key={index}
            className="coursebox"
            onClick={() => navigate(`/coursedetail?region=${encodeURIComponent(region)}&i=${index}`)}
          >
            <p>{course.courseName}</p>
            <p>{course.courseTime}</p>
            <p>{course.courseDistance}</p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Coursepreview;
