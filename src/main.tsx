import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

/**
 * Safari shipped rounded canvas paths later than Chromium. The world renderer
 * uses them for archways and suspended decks, so provide a conservative
 * fallback instead of failing an entire frame on an older phone.
 */
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    this: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radii?: number | number[]
  ) {
    const list = Array.isArray(radii) ? radii : [radii ?? 0];
    const max = Math.min(Math.abs(width), Math.abs(height)) / 2;
    const tl = Math.min(max, list[0] ?? 0);
    const tr = Math.min(max, list[1] ?? list[0] ?? 0);
    const br = Math.min(max, list[2] ?? list[0] ?? 0);
    const bl = Math.min(max, list[3] ?? list[1] ?? list[0] ?? 0);
    this.moveTo(x + tl, y);
    this.lineTo(x + width - tr, y);
    this.quadraticCurveTo(x + width, y, x + width, y + tr);
    this.lineTo(x + width, y + height - br);
    this.quadraticCurveTo(x + width, y + height, x + width - br, y + height);
    this.lineTo(x + bl, y + height);
    this.quadraticCurveTo(x, y + height, x, y + height - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
  } as typeof CanvasRenderingContext2D.prototype.roundRect;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

/**
 * The installed browser edition caches its shell and every environment plate
 * so a device can play the entire journey with no network after first launch.
 */
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline installation is an enhancement; the game remains playable.
    });
  });
}
