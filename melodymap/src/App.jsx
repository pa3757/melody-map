import React from "react";
import { Routes, Route, BrowserRouter } from "react-router-dom";
import MainPage from "./component/MainPage";
import Test from "./component/Test";
import Result from "./component/Result";
import Login from "./component/Login";
import Join from "./component/Join";
import Detail from "./component/Detail";
import Statistics from "./component/Statistics";
import Mypage from "./component/Mypage";
import TravelBoard from "./component/TravelBoard";
import Travelwrite from "./component/Travelwrite";
import Reviewdetail from "./component/Reviewdetail";
import CourseRecom from "./component/Course_recom";
import Coursepreview from "./component/Course_preview";
import CourseDetail from "./component/Course_Detail";
import { QUESTIONS } from "./data/questions";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<MainPage />} />
      {QUESTIONS.map((_, i) => (
        <Route key={i} path={`/test${i + 1}`} element={<Test step={i + 1} />} />
      ))}
      <Route path="/result" element={<Result />} />
      <Route path="/resultshare" element={<Result shared />} />
      <Route path="/detail" element={<Detail />} />
      <Route path="/login" element={<Login />} />
      <Route path="/join" element={<Join />} />
      <Route path="/courserecom" element={<CourseRecom />} />
      <Route path="/coursepreview" element={<Coursepreview />} />
      <Route path="/coursedetail" element={<CourseDetail />} />
      <Route path="/statistics" element={<Statistics />} />
      <Route path="/mypage" element={<Mypage />} />
      <Route path="/travelboard" element={<TravelBoard />} />
      <Route path="/travelwrite" element={<Travelwrite />} />
      <Route path="/reviewdetail/:entryId" element={<Reviewdetail />} />
      <Route path="*" element={<MainPage />} />
    </Routes>
  </BrowserRouter>
);

export default App;
