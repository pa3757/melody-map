import React from "react";
import { useLocation } from "react-router-dom";
import "../css/Test.css";
import SideBar from "./SideBar";
import { useCourses } from "./Course_preview";

const CourseDetail = () => {
  const params = new URLSearchParams(useLocation().search);
  const region = params.get("region") || "";
  const { courses, error } = useCourses(region);
  const course = courses?.[Number(params.get("i")) || 0];

  return (
    <div className="container">
      <div className="wrapper">
        <SideBar />
        {error && <h1>{error}</h1>}
        {!courses && !error && <p>불러오는 중...</p>}
        {course && (
          <div className="course-detail">
            <h1>{course.courseName}</h1>
            <p>소요시간 : {course.courseTime}</p>
            <p>총 거리 : {course.courseDistance}</p>
            <p className="course-info">{course.courseInfo}</p>
            {course.courseDesc.map((desc, index) => (
              <div key={index} className="course-stop">
                <h3>
                  {index + 1}. {desc.coursePoi}
                </h3>
                <p>{desc.courseOutline}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseDetail;
