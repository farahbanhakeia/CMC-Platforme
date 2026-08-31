import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "./index.css";
import "./cmc-connect-theme.css";

import DepartementProvider from "./context/DepartementProvider";
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <DepartementProvider>
      <App />
    </DepartementProvider>
  </React.StrictMode>
);