import React, { createContext, useContext, useState } from "react";

const TestContext = createContext();

export const useTest = () => useContext(TestContext);

export const TestProvider = ({ children }) => {
  const [choice, setChoice] = useState(() => sessionStorage.getItem("choice") || "");

  // step 번째(1부터) 문항의 답을 기록한다. 뒤로 가서 다시 골라도 그 자리만 바뀐다.
  const setAnswer = (step, code) => {
    const next = choice.slice(0, step - 1) + code;
    sessionStorage.setItem("choice", next);
    setChoice(next);
    return next;
  };

  const resetChoice = () => {
    setChoice("");
    sessionStorage.removeItem("choice");
  };

  return (
    <TestContext.Provider value={{ choice, setAnswer, resetChoice }}>
      {children}
    </TestContext.Provider>
  );
};
