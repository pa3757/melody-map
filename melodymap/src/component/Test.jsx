import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useTest } from "../context/TestContext";
import TestProgress from "./TestProgress";
import SideBar from "./SideBar";
import LoadingModal from "./LoadingModal";
import Modal from "./Modal";
import { QUESTIONS } from "../data/questions";
import { api } from "../api";
import "../css/Test.css";

const lines = (arr) =>
  arr.map((line, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </React.Fragment>
  ));

const Test = ({ step }) => {
  const navigate = useNavigate();
  const { choice, setAnswer } = useTest();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const total = QUESTIONS.length;
  const question = QUESTIONS[step - 1];

  // 앞 문항을 건너뛰고 들어온 경우 처음으로 돌려보낸다.
  if (choice.length < step - 1) return <Navigate to="/" replace />;

  const handleClick = async (code) => {
    const next = setAnswer(step, code);
    if (step < total) {
      navigate(`/test${step + 1}`);
      return;
    }
    setIsLoading(true);
    try {
      const data = await api("getChoice", { choice: next, count: true });
      navigate(`/result?choice=${next}`, { state: { data } });
    } catch (e) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="wrapper">
        <SideBar />
        <TestProgress currentStep={step} totalSteps={total} />
        <h1 className="question">Q {String(step).padStart(2, "0")}.</h1>
        <div className="content">{lines(question.text)}</div>
        <div className="info">
          {question.options.map((opt, i) => (
            <button
              key={opt.code}
              onClick={() => handleClick(opt.code)}
              className={i === 0 ? "que1" : "que2"}
              disabled={isLoading}
            >
              {lines(opt.text)}
            </button>
          ))}
        </div>
      </div>
      <LoadingModal isOpen={isLoading} />
      <Modal isOpen={!!error} message={error} onClose={() => setError("")} />
    </div>
  );
};

export default Test;
