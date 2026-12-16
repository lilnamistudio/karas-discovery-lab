import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AuthGate from "./lib/AuthGate";
import "./index.css";
import "./polish.css";
import "./lib/auth.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthGate><App /></AuthGate>
  </React.StrictMode>
);
