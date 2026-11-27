import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/login.css";
import SideBar from "./SideBar";
import Modal from "./Modal";
import { api, session } from "../api";

const Login = () => {
  const navigate = useNavigate();
  const [userID, setUserID] = useState("");
  const [userPW, setUserPW] = useState("");
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      session.save(await api("login", { UserID: userID, UserPW: userPW }));
      setModal({ message: "로그인 성공", ok: true });
      setTimeout(() => navigate("/"), 1000);
    } catch (err) {
      setModal({ message: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container5">
      <div className="wrapper5">
        <form className="content5" onSubmit={handleLogin}>
          <SideBar />
          <h1 className="login5">LOGIN</h1>
          <input
            className="input15"
            type="text"
            placeholder="ID를 입력해주세요"
            autoComplete="username"
            value={userID}
            onChange={(e) => setUserID(e.target.value)}
          />
          <br />
          <input
            className="input25"
            type="password"
            placeholder="PW를 입력해주세요"
            autoComplete="current-password"
            value={userPW}
            onChange={(e) => setUserPW(e.target.value)}
          />
          <div>
            <button type="button" className="button15" onClick={() => navigate("/join")}>
              회원가입
            </button>
            <button type="submit" className="button25" disabled={busy}>
              로그인
            </button>
          </div>
        </form>
      </div>
      <Modal
        isOpen={!!modal}
        message={modal?.message}
        onClose={() => {
          const ok = modal?.ok;
          setModal(null);
          if (ok) navigate("/");
        }}
      />
    </div>
  );
};

export default Login;
