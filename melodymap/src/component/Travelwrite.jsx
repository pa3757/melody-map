import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import "../css/travelwrite.css";
import SideBar from "./SideBar";
import Modal from "./Modal";
import { api, session } from "../api";

const MAX_IMAGES = 4;

// 사진을 긴 변 1000px 이하의 JPEG 로 줄여 data URL 로 만든다.
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL("image/jpeg", 0.8);
}

const Travelwrite = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null);
  const navigate = useNavigate();
  const author = session.userID;

  if (!author) return <Navigate to="/login" replace />;

  const handleImageChange = async (e) => {
    const files = Array.from(e.target.files).filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    try {
      const added = await Promise.all(files.map(shrink));
      const next = [...images, ...added];
      if (next.length > MAX_IMAGES) setModal({ message: `사진은 ${MAX_IMAGES}장까지 올릴 수 있어요` });
      setImages(next.slice(0, MAX_IMAGES));
    } catch {
      setModal({ message: "사진을 읽지 못했습니다" });
    }
  };

  const handleSave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await api("addComment", { title, content, images });
      setModal({ message: "후기 작성 완료", to: "/travelboard" });
    } catch (e) {
      setModal({ message: e.message, to: e.status === 401 ? "/login" : null });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="containerT">
      <div className="wrapperT">
        <div className="contentT">
          <SideBar />
          <div style={{ width: "330px" }} className="marginT">
            <p className="boardT" style={{ width: "330px" }}>
              여행 후기 작성
            </p>
          </div>
          <div>
            <div className="titleT">
              <p className="titlep">제목</p>
              <input
                type="text"
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="resultT">
              <p className="resultp">작성자 : </p>
              <p>{author}</p>
            </div>
            <div className="imageT">
              <p className="imagep">이미지</p>
              <input type="file" accept="image/*" multiple onChange={handleImageChange} />
            </div>
            <div className="previewT">
              {images.map((url, index) => (
                <img
                  key={index}
                  src={url}
                  alt={`첨부 사진 ${index + 1} (누르면 삭제)`}
                  title="누르면 삭제"
                  style={{ width: "100px", height: "100px", margin: "5px", objectFit: "cover", cursor: "pointer" }}
                  onClick={() => setImages(images.filter((_, i) => i !== index))}
                />
              ))}
            </div>
            <div className="contentT">
              <p>후기 내용</p>
              <textarea
                value={content}
                maxLength={5000}
                onChange={(e) => setContent(e.target.value)}
                style={{ width: "330px", height: "330px" }}
              />
            </div>
            <button onClick={handleSave} className="saveT" disabled={busy}>
              {busy ? "저장 중..." : "저장"}
            </button>
          </div>
        </div>
      </div>
      <Modal
        isOpen={!!modal}
        message={modal?.message}
        onClose={() => {
          const to = modal?.to;
          setModal(null);
          if (to) navigate(to);
        }}
      />
    </div>
  );
};

export default Travelwrite;
