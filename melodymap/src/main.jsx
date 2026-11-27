import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { TestProvider } from "./context/TestContext";
import "./index.css";
import "./css/extra.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <TestProvider>
    <App />
  </TestProvider>
);
