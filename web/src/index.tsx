// index.tsx - Entry point for the web component

import React from "react";
import ReactDOM from "react-dom/client";
import { DataGrid } from "./DataGrid";
import "./styles.css";

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(
  <React.StrictMode>
    <DataGrid />
  </React.StrictMode>
);
