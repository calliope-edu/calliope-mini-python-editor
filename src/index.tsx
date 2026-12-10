/**
 * (c) 2021, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import React from "react";
import ReactDOM from "react-dom";
import { loadConnectionWidget } from "./device/connection-widget";
import { logBuildInfoWhenEmbedded } from "./build-info";
import reportWebVitals from "./reportWebVitals";

logBuildInfoWhenEmbedded();

// On its own address the editor connects the mini through the Calliope
// connection widget; App picks its device when it loads, so the widget's
// script comes first (it is not loaded inside Campus).
loadConnectionWidget()
  .then(() => import("./App"))
  .then(({ default: App }) => {
    ReactDOM.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
      document.getElementById("root")
    );
  });

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
