import React, { useState } from "react";
import "../css/sidebar.css";
import { useNavigate } from "react-router-dom";
import { useTest } from "../context/TestContext";
import Modal from "./Modal";
import { session } from "../api";

const SideBar = () => {
  const navigate = useNavigate();
  const { resetChoice } = useTest();
  const [modalMessage, setModalMessage] = useState("");
  const loggedIn = !!session.userID;

  const goReview = () => {
    if (loggedIn) {
      navigate("/travelboard");
    } else {
      setModalMessage("로그인이 필요합니다");
      setTimeout(() => navigate("/login"), 1000);
    }
  };

  const handleLogout = () => {
    session.clear();
    resetChoice();
    setModalMessage("로그아웃 되었습니다");
    setTimeout(() => navigate("/"), 1000);
  };

  return (
    <div className="sidebar">
      <button type="button" onClick={() => navigate("/")}>Home</button>
      {loggedIn ? (
        <>
          <button type="button" onClick={handleLogout}>Logout</button>
          <button type="button" onClick={() => navigate("/mypage")}>My</button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => navigate("/login")}>Login</button>
          <button type="button" onClick={() => navigate("/join")}>Join</button>
        </>
      )}
      <button type="button" onClick={goReview}>Review</button>
      <button type="button" onClick={() => navigate(-1)}>Back</button>
      <Modal isOpen={!!modalMessage} message={modalMessage} onClose={() => setModalMessage("")} />
    </div>
  );
};

export default SideBar;
