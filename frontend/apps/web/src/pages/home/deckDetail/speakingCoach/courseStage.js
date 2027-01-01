import React, { useState } from "react";
import { avatarStyle, initials } from "./speakerRoles";

/**
 * Illustrated course stage: layered character art + lesson progress bar.
 * Extracted verbatim from `coursePanel.js`.
 */

// Character art + backgrounds are mirrored to our own Cloudinary at crawl time
// and stored as URLs on the lesson. The "video" is reconstructed from these
// layered PNGs + the scene timing, not a real video file. For lessons crawled
// before mirroring we fall back to freeCodeCamp's CDN.
const FCC_IMG_BASE = "https://cdn.freecodecamp.org/curriculum/english/animation-assets/images";
const FIGURE_LAYERS = ["base", "brows-normal", "eyes-open", "mouth-smile", "glasses"];

function characterFolder(name) {
  return (name || "").trim().toLowerCase().replace(/\s+/g, "-");
}

export function backgroundUrl(background) {
  if (!background) return null;
  if (/^https?:\/\//.test(background)) return background; // mirrored URL
  return `${FCC_IMG_BASE}/backgrounds/${background}`; // legacy filename fallback
}

// One illustrated character: stacked image layers, dimmed when another speaker
// is active, emphasized when it's their turn. Falls back to an initial avatar.
export function StageFigure({ name, images, side, active, dim }) {
  const [baseFailed, setBaseFailed] = useState(false);
  const stored = images && Object.keys(images).length > 0;
  const layers = stored
    ? FIGURE_LAYERS.filter((layer) => images[layer]).map((layer) => ({ layer, src: images[layer] }))
    : FIGURE_LAYERS.map((layer) => ({
        layer,
        src: `${FCC_IMG_BASE}/characters/${characterFolder(name)}/${layer}.png`,
      }));
  const hasArt = layers.some((l) => l.layer === "base") && !baseFailed;
  return (
    <div className={`sc-course-figure side-${side} ${active ? "is-active" : ""} ${dim ? "is-dim" : ""}`}>
      <div className="sc-course-figure__layers">
        {hasArt ? (
          layers.map(({ layer, src }) => (
            <img
              key={layer}
              src={src}
              alt=""
              loading="lazy"
              onError={
                layer === "base"
                  ? () => setBaseFailed(true)
                  : (e) => {
                      e.currentTarget.style.display = "none";
                    }
              }
            />
          ))
        ) : (
          <span className="sc-course-figure__fallback" style={avatarStyle(name)}>
            {initials(name)}
          </span>
        )}
      </div>
      <span className="sc-course-figure__name">{name}</span>
    </div>
  );
}

export function ProgressBar({ passed, total }) {
  const pct = total ? Math.round((passed / total) * 100) : 0;
  return (
    <div className="sc-course-progress" aria-label={`${passed} of ${total} lessons passed`}>
      <div className="sc-course-progress__track">
        <div className="sc-course-progress__fill" style={{ width: `${pct}%` }} />
      </div>
      <span>
        {passed}/{total} passed
      </span>
    </div>
  );
}

