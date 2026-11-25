import { useId } from "react";
import baby from "../assets/dino/baby.webp";
import babyScarf from "../assets/dino/baby-scarf.webp";
import egg from "../assets/dino/egg.webp";
import growing from "../assets/dino/growing.webp";
import growingCap from "../assets/dino/growing-cap.webp";
import mighty from "../assets/dino/mighty.webp";
import { petProgress } from "../domain";

type DinoSprite = {
  src: string;
  width: number;
  height: number;
  displayHeight: number;
  eye: { x: number; y: number; width: number; height: number; lid: string };
};

const stageSprites: readonly DinoSprite[] = [
  {
    src: egg,
    width: 284,
    height: 381,
    displayHeight: 175,
    eye: { x: 144, y: 78, width: 51, height: 47, lid: "#acb324" },
  },
  {
    src: baby,
    width: 320,
    height: 339,
    displayHeight: 180,
    eye: { x: 202, y: 44, width: 54, height: 51, lid: "#adb625" },
  },
  {
    src: growing,
    width: 337,
    height: 431,
    displayHeight: 202,
    eye: { x: 236, y: 35, width: 46, height: 43, lid: "#aeb622" },
  },
  {
    src: mighty,
    width: 531,
    height: 540,
    displayHeight: 218,
    eye: { x: 390, y: 72, width: 36, height: 33, lid: "#b4c52c" },
  },
];
const scarfSprite: DinoSprite = {
  ...stageSprites[1],
  src: babyScarf,
  width: 315,
  eye: { x: 201, y: 44, width: 54, height: 51, lid: "#adb625" },
};
const capSprite: DinoSprite = {
  ...stageSprites[2],
  src: growingCap,
  width: 338,
  height: 448,
  displayHeight: 208,
  eye: { x: 237, y: 55, width: 46, height: 40, lid: "#acb523" },
};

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
  const sprite =
    stage === 1 && level >= 3
      ? scarfSprite
      : stage === 2 && level >= 7
        ? capSprite
        : stageSprites[stage];
  const { eye } = sprite;
  const scale = sprite.displayHeight / sprite.height;
  const spriteX = 220 - (sprite.width * scale) / 2;
  const spriteY = 250 - sprite.displayHeight;

  return (
    <div
      className={`dino-scene ${celebrate ? "celebrating" : ""} ${compact ? "compact" : ""}`}
    >
      <svg
        viewBox="0 0 420 285"
        role="img"
        aria-label={`${stage === 0 ? "Dino peeking out of an egg" : "A growing green dinosaur"}, level ${level}`}
      >
        <defs>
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
          <g transform={`translate(${spriteX} ${spriteY}) scale(${scale})`}>
            <image href={sprite.src} width={sprite.width} height={sprite.height} />
            {!compact && (
              <g
                transform={`translate(${eye.x} ${eye.y}) scale(${eye.width / 54} ${eye.height / 50})`}
                aria-hidden="true"
              >
                <g className="dino-blink">
                  <path
                    d="M0 26C0 10 12 0 26 0S50 10 53 26L54 38C45 52 18 55 6 42C2 38 0 32 0 26Z"
                    fill={eye.lid}
                  />
                  <path
                    d="M7 25Q24 38 45 23"
                    fill="none"
                    stroke="#3f4819"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            )}
          </g>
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
