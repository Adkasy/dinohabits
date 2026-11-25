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
            Gw tumbuh dari hal-hal kecil yang lo lakukan.
            <br />
            Nggak buru-buru. Kita jalanin bareng aja.
          </p>
          <div className="pet-page-badges">
            <span className="level-badge">
              <Zap size={14} />
              Level {pet.level}
            </span>
            <span>{xp.toLocaleString("id-ID")} total XP</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pet.current}%` }} />
          </div>
          <p className="muted">
            {pet.next} XP lagi ke level {pet.level + 1}
          </p>
        </div>
        <Dino xp={xp} celebrate={celebrate} />
      </section>
      <div className="section-heading growth-heading">
        <div>
          <h2>A little bigger, a little braver.</h2>
          <p className="muted">Satu perjalanan, empat tahap pertumbuhan.</p>
        </div>
        <Trophy size={23} className="muted" />
      </div>
      <div className="growth-stages">
        {[
          {
            name: "Little egg",
            level: 1,
            xp: 0,
            description: "Setiap perjalanan punya awal.",
          },
          {
            name: "Baby dino",
            level: 2,
            xp: 100,
            description: "Langkah kecil mulai terasa.",
          },
          {
            name: "Growing dino",
            level: 5,
            xp: 400,
            description: "Pelan-pelan jadi kebiasaan.",
          },
          {
            name: "Mighty dino",
            level: 10,
            xp: 900,
            description: "Lihat, lo sudah sejauh ini.",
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
          <p className="muted">Aksesori otomatis dipakai Dino saat levelnya tercapai.</p>
        </div>
        <div className={`accessory-item ${pet.level >= 3 ? "unlocked" : ""}`}>
          <span className="accessory-art">◢</span>
          <div>
            <h3>Adventure scarf</h3>
            <p>Level 3 · {pet.level >= 3 ? "Unlocked" : "Coming soon"}</p>
          </div>
          {pet.level >= 3 ? <Check size={18} /> : <span>200 XP</span>}
        </div>
        <div className={`accessory-item ${pet.level >= 7 ? "unlocked" : ""}`}>
          <span className="accessory-art cap-art">⌒</span>
          <div>
            <h3>Explorer cap</h3>
            <p>Level 7 · {pet.level >= 7 ? "Unlocked" : "Coming soon"}</p>
          </div>
          {pet.level >= 7 ? <Check size={18} /> : <span>600 XP</span>}
        </div>
      </section>
      <div className="gentle-note">
        <Leaf size={20} />
        <p>
          Kelewat sehari? Dino tetap di sini. Level dan XP lo nggak berkurang karena hari
          yang kosong.
        </p>
      </div>
    </>
  );
}
