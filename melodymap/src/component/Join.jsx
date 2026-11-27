import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/join.css";
import SideBar from "./SideBar";
import Modal from "./Modal";
import { api, session } from "../api";

const Join = () => {
  const navigate = useNavigate();
  const [userID, setUserID] = useState("");
  const [userPW, setPassword] = useState("");
  const [name, setName] = useState("");
  const [birthday, setBirth] = useState("");
  const [gender, setGender] = useState("");
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null);

  const handleJoin = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await api("join", {
        UserID: userID,
        UserPW: userPW,
        Name: name,
        Birthday: birthday,
        Gender: gender,
      });
      session.save(res);
      setModal({ message: "회원가입 성공", ok: true });
      setTimeout(() => navigate("/"), 1000);
    } catch (err) {
      setModal({ message: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container6">
      <div className="wrapper6">
        <form className="content6" onSubmit={handleJoin}>
          <SideBar />
          <h1 className="member6">회원가입</h1>
          <div className="center6">
            <div className="inputContainer6">
              <label htmlFor="idInput" className="labelText6">
                아이디
              </label>
              <input
                id="idInput"
                className="input16"
                type="text"
                placeholder="ID를 입력해주세요"
                autoComplete="username"
                value={userID}
                onChange={(e) => setUserID(e.target.value)}
              />
            </div>

            <div className="inputContainer6">
              <label htmlFor="passwordInput" className="labelText6">
                비밀번호
              </label>
              <input
                id="passwordInput"
                className="input16"
                type="password"
                placeholder="PW를 입력해주세요 (6자 이상)"
                autoComplete="new-password"
                value={userPW}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="inputContainer6">
              <label htmlFor="nameInput" className="labelText6">
                이름
              </label>
              <input
                id="nameInput"
                className="input16"
                type="text"
                placeholder="이름을 입력해주세요"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="inputContainer6">
              <label htmlFor="birthInput" className="labelText6">
                생년월일
              </label>
              <input
                id="birthInput"
                className="input16"
                type="text"
                inputMode="numeric"
                maxLength={8}
                placeholder="생년월일 8글자 입력 (Ex-19960528)"
                value={birthday}
                onChange={(e) => setBirth(e.target.value.replace(/\D/g, ""))}
              />
            </div>

            <div className="inputContainer6" style={{ display: "flex", alignItems: "center" }}>
              <span className="labelText6" style={{ marginRight: "10px" }}>
                성별 선택
              </span>
              <div>
                <label htmlFor="male">
                  <input
                    type="radio"
                    id="male"
                    name="gender"
                    value="male"
                    checked={gender === "male"}
                    onChange={(e) => setGender(e.target.value)}
                  />
                  남성
                </label>
                <label htmlFor="female">
                  <input
                    type="radio"
                    id="female"
                    name="gender"
                    value="female"
                    checked={gender === "female"}
                    onChange={(e) => setGender(e.target.value)}
                  />
                  여성
                </label>
              </div>
            </div>
          </div>

          <div>
            <button type="submit" className="button16" disabled={busy}>
              회원가입
            </button>
            <button type="button" className="button26" onClick={() => navigate(-1)}>
              취소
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

export default Join;
