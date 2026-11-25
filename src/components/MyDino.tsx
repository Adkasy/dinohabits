import { Check, Leaf, Trophy, Zap } from "lucide-react";
import { petProgress } from "../domain";
import { Dino } from "./Dino";

export function MyDino({ xp, celebrate }: { xp: number; celebrate: boolean }) {
  const pet = petProgress(xp);
  return (
    <>
      <section className="card companion-card">
        <div className="companion-intro">
          <span className="eyebrow">YOUR LITTLE GROWTH BUDDY</span>
          <h2>
            Hey, I’m Dino<span className="accent-text">.</span>
          </h2>
          <p>
            I grow each time you reach a habit target.
            <br />
            We can take it one day at a time.
          </p>
          <div className="pet-page-badges">
            <span className="level-badge">
              <Zap size={14} />
              Level {pet.level}
            </span>
            <span>{xp.toLocaleString("en-GB")} total XP</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pet.current}%` }} />
          </div>
          <p className="muted">
            {pet.next} XP to level {pet.level + 1}
          </p>
        </div>
        <Dino xp={xp} celebrate={celebrate} />
      </section>
      <div className="section-heading growth-heading">
        <div>
          <h2>A little bigger, a little braver.</h2>
          <p className="muted">Four stages of growth.</p>
        </div>
        <Trophy size={23} className="muted" />
      </div>
      <div className="growth-stages">
        {[
          {
            name: "Little egg",
            level: 1,
            xp: 0,
            description: "Where it all begins.",
          },
          {
            name: "Baby dino",
            level: 2,
            xp: 100,
            description: "Dino has hatched.",
          },
          {
            name: "Growing dino",
            level: 5,
            xp: 400,
            description: "Dino is getting bigger.",
          },
          {
            name: "Mighty dino",
            level: 10,
            xp: 900,
            description: "Dino is fully grown.",
          },
        ].map((s, i) => (
          <div
            className={`card growth-stage ${pet.stage === i ? "current-stage" : ""} ${pet.level < s.level ? "locked-stage" : ""}`}
            key={s.name}
          >
            <div className="stage-top">
              <span>LEVEL {s.level}</span>
              {pet.stage === i ? (
                <span className="current-pill">Now</span>
              ) : pet.level >= s.level ? (
                <Check size={16} />
              ) : (
                <span>{s.xp} XP</span>
              )}
            </div>
            <Dino xp={s.xp} compact />
            <h3>{s.name}</h3>
            <p>{s.description}</p>
          </div>
        ))}
      </div>
      <section className="card accessories">
        <div>
          <span className="eyebrow">LITTLE THINGS TO LOOK FORWARD TO</span>
          <h2>Dress for the journey.</h2>
          <p className="muted">Dino wears each accessory as soon as you unlock it.</p>
        </div>
        <div className={`accessory-item ${pet.level >= 3 ? "unlocked" : ""}`}>
          <span className="accessory-art" aria-hidden="true">
            <svg
              width="27"
              height="27"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M3.2 6.5c3.7 2.3 8.1 3 12.4 1.6l2 2.5c-1.7 4.1-4.7 7.6-8.4 9.3C5.4 15.9 3.5 11.3 3.2 6.5Z"
                fill="currentColor"
                fillOpacity=".18"
              />
              <path d="M4.1 10.8c3.4 2.1 7.7 2.6 11.4 1.2" />
              <path
                d="M15.6 8.1c.6-1.1 2.2-1.4 3.2-.6s1.1 2.3.2 3.2c-.5.6-1.3.8-2 .6"
                fill="currentColor"
                fillOpacity=".18"
              />
              <path d="M19.3 7.9c.8-1.1 1.8-1.9 3-2.2-.1 1.8-.9 3.6-2.6 4.4m-.8.8c1.5.3 2.7 1.4 3.2 2.9-1.8.1-3.2-.3-4.3-1.2" />
            </svg>
          </span>
          <div>
            <h3>Adventure scarf</h3>
            <p>Level 3 · {pet.level >= 3 ? "Unlocked" : "Coming soon"}</p>
          </div>
          {pet.level >= 3 ? <Check size={18} /> : <span>200 XP</span>}
        </div>
        <div className={`accessory-item ${pet.level >= 7 ? "unlocked" : ""}`}>
          <span className="accessory-art" aria-hidden="true">
            <svg
              width="27"
              height="27"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M3 14.4v-1.8a7.4 7.4 0 0 1 14.8 0v1l-7.6 3.3c-2.7.2-5.2-.7-7.2-2.5Z"
                fill="currentColor"
                fillOpacity=".18"
              />
              <path
                d="m17.8 13.6 4.1 1.4c.8.3.8 1.3 0 1.7l-4 1.8c-1.5.7-3.2.8-4.7.1l-3-1.7"
                fill="currentColor"
                fillOpacity=".26"
              />
              <path d="M10.4 5.2v-1m.3 1.1c2.3 1.6 3.6 4 3.8 6.8M3 12.1c2 1.3 4.4 1.9 6.9 1.7" />
            </svg>
          </span>
          <div>
            <h3>Explorer cap</h3>
            <p>Level 7 · {pet.level >= 7 ? "Unlocked" : "Coming soon"}</p>
          </div>
          {pet.level >= 7 ? <Check size={18} /> : <span>600 XP</span>}
        </div>
      </section>
      <div className="gentle-note">
        <Leaf size={20} />
        <p>Missed a day? Your level and XP carry over.</p>
      </div>
    </>
  );
}
