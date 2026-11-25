import { petProgress } from "../domain";
import { useId } from "react";

export function Dino({
  xp,
  celebrate = false,
  compact = false,
}: {
  xp: number;
  celebrate?: boolean;
  compact?: boolean;
}) {
  const { stage, level } = petProgress(xp);
  const uid = useId();
  return (
    <div
      className={`dino-scene ${celebrate ? "celebrating" : ""} ${compact ? "compact" : ""}`}
    >
      <svg
        viewBox="0 0 420 285"
        role="img"
        aria-label={`${stage === 0 ? "Dino mengintip dari telur" : "Dino hijau yang sedang tumbuh"}, level ${level}`}
      >
        <defs>
          <linearGradient id={`body-${uid}`} x1="0" y1="0" x2=".8" y2="1">
            <stop stopColor="var(--dino-light)" />
            <stop offset="1" stopColor="var(--dino-body)" />
          </linearGradient>
          <pattern
            id={`dots-${uid}`}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1" fill="var(--scene-dot)" />
          </pattern>
        </defs>
        <circle cx="220" cy="133" r="111" fill="var(--scene-circle)" />
        <circle cx="220" cy="133" r="111" fill={`url(#dots-${uid})`} />
        <ellipse cx="220" cy="250" rx="110" ry="13" fill="var(--scene-shadow)" />
        <g fill="none" stroke="var(--scene-line)" strokeWidth="2" strokeLinecap="round">
          <path d="M62 249h38m230 0h28M87 237v12m-7-18 7 7 8-15M337 233v16m-8-9 8 4 8-15" />
          <path d="m105 69 5-8 5 8-5 8Z" fill="var(--accent)" stroke="none" />
          <path d="m326 101 4-7 4 7-4 7Z" fill="var(--scene-line)" stroke="none" />
          <path d="M308 52v12m-6-6h12M81 157v9m-5-4h10" />
        </g>
        <g className="dino-character">
          {stage > 0 && (
            <>
              <path
                d="M164 203c-28 5-43-12-49-39 28 20 38 5 55 0Z"
                fill="var(--dino-body)"
                stroke="var(--dino-outline)"
                strokeWidth="3"
              />
              <path
                d="m163 142-12-7 13-12m9-8-6-14 17 1m8-8 1-15 14 9"
                fill="var(--dino-spike)"
                stroke="var(--dino-outline)"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M168 132c-12 19-22 41-18 68 3 17 13 28 24 31v14h29v-21h31v21h28v-20c16-9 19-26 12-44l-19-39Z"
                fill={`url(#body-${uid})`}
                stroke="var(--dino-outline)"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <ellipse cx="220" cy="193" rx="28" ry="32" fill="var(--dino-belly)" />
              <path
                d="m242 172 15 13 13-2M176 245h27m32 0h26"
                fill="none"
                stroke="var(--dino-outline)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M181 189h-9m13 11h-8m-2-24h-6"
                stroke="var(--dino-spike)"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          )}
          <g
            transform={
              stage === 0
                ? "translate(0 40)"
                : stage === 3
                  ? "translate(-8 -8) scale(1.04)"
                  : ""
            }
          >
            <path
              d="M171 145v-39c0-31 18-49 48-49 26 0 43 13 46 35h15c17 0 27 11 27 27v22c0 16-12 25-29 25h-66c-26 0-41-8-41-21Z"
              fill={`url(#body-${uid})`}
              stroke="var(--dino-outline)"
              strokeWidth="3"
            />
            <path
              d="M277 129h8"
              stroke="var(--dino-outline)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <ellipse
              className="dino-eye"
              cx="245"
              cy="102"
              rx="6"
              ry="8"
              fill="var(--dino-outline)"
            />
            <circle cx="247" cy="99" r="2" fill="#fff" />
            <circle cx="273" cy="109" r="2.5" fill="var(--dino-outline)" />
            <ellipse cx="242" cy="126" rx="10" ry="6" fill="var(--dino-cheek)" />
            <path
              d="M269 144q8 8 16 0"
              fill="none"
              stroke="var(--dino-outline)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path d="m177 84 10-14 8 12" fill="var(--dino-spike)" />
            {level >= 7 && (
              <g fill="var(--accessory)">
                <path
                  d="M184 77c3-30 66-30 71 0Z"
                  stroke="var(--dino-outline)"
                  strokeWidth="3"
                />
                <path
                  d="M177 77h92"
                  stroke="var(--dino-outline)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>
          {stage === 0 && (
            <g stroke="var(--dino-outline)" strokeWidth="3" strokeLinejoin="round">
              <path
                d="m158 174 19 16 17-21 21 20 17-20 20 17 19-16 17 13c12 42-1 65-62 65-52 0-76-20-68-74Z"
                fill="var(--egg)"
              />
              <path d="m182 211 10-5 6 12-10 5Z" fill="var(--egg-spot)" stroke="none" />
              <ellipse
                cx="248"
                cy="224"
                rx="10"
                ry="7"
                fill="var(--egg-spot)"
                stroke="none"
              />
            </g>
          )}
          {level >= 3 && stage > 0 && (
            <g fill="var(--accessory)" stroke="var(--dino-outline)" strokeWidth="2.5">
              <path d="m180 158 66 8-12 14-56-10Z" />
              <path d="m194 172 10 26 16-20Z" />
            </g>
          )}
        </g>
        <g className="celebration-sparks" fill="var(--accent)">
          <path d="m100 110 6-12 6 12-6 12Zm230 55 7-13 7 13-7 13Z" />
          <circle cx="142" cy="50" r="5" />
          <circle cx="314" cy="198" r="4" />
        </g>
      </svg>
    </div>
  );
}
