import React from "react";
import { toast } from "react-toastify";
import UndoIcon from "@mui/icons-material/Undo";

/**
 * Shared Speaking Coach constants and audio/toast helpers, extracted from
 * `index.js` / `coursePanel.js` (which previously duplicated them).
 */

export const ACCENTS = [
  { id: "US", label: "American (US)", lang: "en-US" },
  { id: "UK", label: "British (UK)", lang: "en-GB" },
  { id: "AU", label: "Australian (AU)", lang: "en-AU" },
];
export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const TONES = [
  { id: "casual", label: "Casual" },
  { id: "formal", label: "Formal" },
  { id: "professional", label: "Professional" },
  { id: "humorous", label: "Humorous" },
  { id: "academic", label: "Academic" },
];
export const FALLBACK_TOPICS = ["Ordering Coffee", "Job Interview", "Airport Check-in"];
// History list is paginated client-side to keep the conversations column tidy.
export const CONVERSATIONS_PER_PAGE = 8;

// Tutor voices are loaded from the backend (ElevenLabs is the active provider;
// Gemini voices are legacy and only shown when an old conversation used one).
// This is just a safe fallback used before the API responds.
export const FALLBACK_VOICES = [{ id: "Kore", label: "Kore — Warm & clear" }];
export const DEFAULT_VOICE = "Kore";
// Short sample played when previewing a voice from the dropdown.
export const VOICE_DEMO_TEXT = "Hi! This is how I sound. Let's practice speaking together.";

export function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function sampleRateFromMime(mime) {
  const match = /rate=(\d+)/.exec(mime || "");
  return match ? parseInt(match[1], 10) : 24000;
}

// Gemini (legacy) TTS returns raw 16-bit PCM; detect it so we decode correctly.
export function isPcmMime(mime) {
  const m = (mime || "").toLowerCase();
  return m.includes("l16") || m.includes("pcm") || m.includes("rate=");
}

// Gemini TTS returns raw signed 16-bit little-endian PCM (mono).
export function pcm16ToAudioBuffer(bytes, ctx, sampleRate) {
  const usable = bytes.byteLength - (bytes.byteLength % 2);
  const int16 = new Int16Array(bytes.buffer, 0, usable / 2);
  const buffer = ctx.createBuffer(1, int16.length, sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < int16.length; i++) channel[i] = int16[i] / 32768;
  return buffer;
}

export function errorMessage(err, fallback) {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (err.errors) return typeof err.errors === "string" ? err.errors : fallback;
  return fallback;
}

// Success toast with an inline Undo action so the user can revert the last
// highlight / save in one tap. react-toastify passes { closeToast } to a
// content renderer.
export function undoToast(message, onUndo) {
  toast.success(
    ({ closeToast }) => (
      <div className="sc-toast">
        <span className="sc-toast__msg">{message}</span>
        <button
          type="button"
          className="sc-toast__undo"
          onClick={() => {
            onUndo();
            closeToast?.();
          }}
        >
          <UndoIcon fontSize="small" /> Undo
        </button>
      </div>
    ),
    { autoClose: 6000 }
  );
}

