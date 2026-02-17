import { useState, useEffect, useCallback } from "react";

const PETS = {
  creature: {
    name: "Biteling",
    emoji: "🐣",
    stages: ["🥚", "🐣", "🐥", "🦆", "🦅", "🐉"],
    stageNames: ["Egg", "Hatchling", "Chick", "Fledgling", "Eagle", "Dragon"],
    color: "#f97316",
    accent: "#fbbf24",
  },
  plant: {
    name: "Code Bloom",
    emoji: "🌱",
    stages: ["🌰", "🌱", "🌿", "🌳", "🌸", "🌺"],
    stageNames: ["Seed", "Sprout", "Sapling", "Tree", "Blossom", "Radiant"],
    color: "#22c55e",
    accent: "#86efac",
  },
  robot: {
    name: "Buggy",
    emoji: "🤖",
    stages: ["🔩", "⚙️", "🔧", "🖥️", "🤖", "🚀"],
    stageNames: ["Parts", "Gear", "Prototype", "System", "Bot", "Rocket"],
    color: "#6366f1",
    accent: "#a5b4fc",
  },
  cosmic: {
    name: "Nebuloid",
    emoji: "✨",
    stages: ["💫", "✨", "⭐", "🌟", "💥", "🌌"],
    stageNames: ["Dust", "Spark", "Star", "Nova", "Supernova", "Galaxy"],
    color: "#a855f7",
    accent: "#e879f9",
  },
};

const HABITS = [
  { key: "commits", label: "Git Commits", icon: "⬆️", max: 5, unit: "today", xp: 20 },
  { key: "hours", label: "Hours Coded", icon: "⏱️", max: 8, unit: "hrs", xp: 15 },
  { key: "problems", label: "Problems Solved", icon: "🧩", max: 5, unit: "solved", xp: 25 },
  { key: "languages", label: "New Concepts", icon: "📚", max: 3, unit: "learned", xp: 30 },
];

const LEVEL_THRESHOLDS = [0, 50, 120, 220, 350, 500];

function getLevel(xp) {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i;
  }
  return 0;
}

function getXPToNext(xp) {
  const level = getLevel(xp);
  if (level >= LEVEL_THRESHOLDS.length - 1) return 100;
  const next = LEVEL_THRESHOLDS[level + 1];
  const curr = LEVEL_THRESHOLDS[level];
  return { needed: next - curr, progress: xp - curr };
}

const MOODS = [
  { min: 0, emoji: "😴", label: "Dormant", msg: "Log some coding to wake me up!" },
  { min: 20, emoji: "😐", label: "Bored", msg: "I need more coding sessions..." },
  { min: 50, emoji: "🙂", label: "Happy", msg: "Keep it up! I'm growing!" },
  { min: 100, emoji: "😄", label: "Excited", msg: "You're on fire today! 🔥" },
  { min: 150, emoji: "🤩", label: "Thriving", msg: "Maximum productivity unlocked!" },
];

function getMood(dailyXP) {
  for (let i = MOODS.length - 1; i >= 0; i--) {
    if (dailyXP >= MOODS[i].min) return MOODS[i];
  }
  return MOODS[0];
}

const today = new Date().toDateString();

const loadState = () => {
  try {
    const raw = localStorage.getItem("coding-pet-v2");
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
};

const saveState = (state) => {
  try {
    localStorage.setItem("coding-pet-v2", JSON.stringify(state));
  } catch {}
};

export default function CodingPet() {
  const saved = loadState();
  const [petType, setPetType] = useState(saved?.petType || "creature");
  const [xp, setXP] = useState(saved?.xp || 0);
  const [habits, setHabits] = useState(saved?.habits || { commits: 0, hours: 0, problems: 0, languages: 0 });
  const [log, setLog] = useState(saved?.log || []);
  const [lastDate, setLastDate] = useState(saved?.lastDate || today);
  const [dailyXP, setDailyXP] = useState(saved?.dailyXP || 0);
  const [streak, setStreak] = useState(saved?.streak || 0);
  const [tab, setTab] = useState("pet");
  const [animPet, setAnimPet] = useState(false);
  const [feedAnim, setFeedAnim] = useState(null);
  const [petChosen, setPetChosen] = useState(saved?.petChosen || false);

  const pet = PETS[petType];
  const level = getLevel(xp);
  const { needed, progress } = getXPToNext(xp);
  const mood = getMood(dailyXP);

  useEffect(() => {
    // Reset daily habits if new day
    if (lastDate !== today) {
      const hadActivity = Object.values(habits).some(v => v > 0);
      setStreak(prev => hadActivity ? prev + 1 : 0);
      setHabits({ commits: 0, hours: 0, problems: 0, languages: 0 });
      setDailyXP(0);
      setLastDate(today);
    }
  }, []);

  useEffect(() => {
    saveState({ petType, xp, habits, log, lastDate, dailyXP, streak, petChosen });
  }, [petType, xp, habits, log, lastDate, dailyXP, streak, petChosen]);

  const handleHabit = (key, amount, habitXP) => {
    const h = HABITS.find(h => h.key === key);
    const newVal = Math.min((habits[key] || 0) + amount, h.max);
    const gained = (newVal - (habits[key] || 0)) * habitXP;
    if (gained <= 0) return;

    setHabits(prev => ({ ...prev, [key]: newVal }));
    setXP(prev => prev + gained);
    setDailyXP(prev => prev + gained);
    setLog(prev => [
      { text: `+${gained} XP from ${h.label}`, time: new Date().toLocaleTimeString(), emoji: h.icon },
      ...prev.slice(0, 19)
    ]);

    setFeedAnim(key);
    setAnimPet(true);
    setTimeout(() => { setFeedAnim(null); setAnimPet(false); }, 700);
  };

  const reset = () => {
    if (!window.confirm("Reset your pet? This can't be undone.")) return;
    setXP(0); setHabits({ commits: 0, hours: 0, problems: 0, languages: 0 });
    setLog([]); setDailyXP(0); setStreak(0); setPetChosen(false);
    saveState(null);
  };

  if (!petChosen) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0f0f1a 0%, #1a0a2e 50%, #0a1628 100%)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        fontFamily: "'Courier New', monospace", color: "#e2e8f0", padding: "2rem"
      }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>✨</div>
          <h1 style={{ fontSize: "2rem", fontWeight: 900, letterSpacing: "0.15em", margin: 0, 
            background: "linear-gradient(90deg, #a855f7, #6366f1, #22d3ee)", WebkitBackgroundClip: "text", 
            WebkitTextFillColor: "transparent" }}>
            CODE PET
          </h1>
          <p style={{ color: "#94a3b8", marginTop: "0.5rem", fontSize: "0.85rem", letterSpacing: "0.1em" }}>
            CHOOSE YOUR COMPANION
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", maxWidth: "420px", width: "100%" }}>
          {Object.entries(PETS).map(([key, p]) => (
            <button key={key} onClick={() => { setPetType(key); setPetChosen(true); }}
              style={{
                background: "rgba(255,255,255,0.04)", border: `2px solid ${p.color}33`,
                borderRadius: "16px", padding: "1.5rem 1rem", cursor: "pointer",
                color: "#e2e8f0", transition: "all 0.2s", display: "flex", flexDirection: "column",
                alignItems: "center", gap: "0.5rem",
              }}
              onMouseEnter={e => { e.target.style.background = `${p.color}22`; e.target.style.borderColor = p.color; }}
              onMouseLeave={e => { e.target.style.background = "rgba(255,255,255,0.04)"; e.target.style.borderColor = `${p.color}33`; }}
            >
              <span style={{ fontSize: "2.5rem" }}>{p.stages[0]}</span>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.1em", color: p.accent }}>
                {p.name.toUpperCase()}
              </span>
              <span style={{ fontSize: "0.65rem", color: "#64748b" }}>
                {p.stageNames[0]} → {p.stageNames[5]}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0f0f1a 0%, #1a0a2e 50%, #0a1628 100%)",
      fontFamily: "'Courier New', monospace", color: "#e2e8f0",
      display: "flex", flexDirection: "column", alignItems: "center",
    }}>
      {/* Header */}
      <div style={{
        width: "100%", maxWidth: "480px", padding: "1.2rem 1.5rem 0",
        display: "flex", justifyContent: "space-between", alignItems: "center"
      }}>
        <div>
          <span style={{
            fontSize: "1rem", fontWeight: 900, letterSpacing: "0.2em",
            background: `linear-gradient(90deg, ${pet.color}, ${pet.accent})`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
          }}>CODE PET</span>
          {streak > 0 && (
            <span style={{
              marginLeft: "0.6rem", fontSize: "0.65rem", background: "#f97316",
              color: "white", padding: "2px 7px", borderRadius: "99px", letterSpacing: "0.05em"
            }}>🔥 {streak}d streak</span>
          )}
        </div>
        <button onClick={reset} style={{
          background: "none", border: "1px solid #ffffff22", color: "#64748b",
          fontSize: "0.6rem", padding: "4px 10px", borderRadius: "6px", cursor: "pointer",
          letterSpacing: "0.1em"
        }}>RESET</button>
      </div>

      {/* Tabs */}
      <div style={{
        width: "100%", maxWidth: "480px", padding: "0.8rem 1.5rem 0",
        display: "flex", gap: "0.5rem"
      }}>
        {["pet", "train", "log"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, padding: "0.4rem", fontSize: "0.65rem", fontFamily: "'Courier New', monospace",
            letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer",
            background: tab === t ? pet.color : "rgba(255,255,255,0.04)",
            color: tab === t ? "white" : "#64748b",
            border: "none", borderRadius: "8px", fontWeight: tab === t ? 700 : 400,
            transition: "all 0.2s"
          }}>{t}</button>
        ))}
      </div>

      <div style={{ width: "100%", maxWidth: "480px", padding: "1rem 1.5rem 2rem" }}>

        {/* PET TAB */}
        {tab === "pet" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* Pet display */}
            <div style={{
              background: "rgba(255,255,255,0.03)", border: `1px solid ${pet.color}33`,
              borderRadius: "20px", padding: "2rem", textAlign: "center", position: "relative", overflow: "hidden"
            }}>
              {/* Glow bg */}
              <div style={{
                position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
                width: "180px", height: "180px", borderRadius: "50%",
                background: `radial-gradient(circle, ${pet.color}22 0%, transparent 70%)`,
                pointerEvents: "none"
              }} />

              <div style={{
                fontSize: "5rem", lineHeight: 1, marginBottom: "0.5rem",
                display: "inline-block",
                transition: "transform 0.1s",
                transform: animPet ? "scale(1.25) rotate(-5deg)" : "scale(1) rotate(0deg)"
              }}>
                {pet.stages[level]}
              </div>

              <div style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.2rem", letterSpacing: "0.1em" }}>
                {pet.name}
              </div>
              <div style={{ fontSize: "0.7rem", color: pet.accent, letterSpacing: "0.15em", marginBottom: "1rem" }}>
                {pet.stageNames[level].toUpperCase()} · LEVEL {level}
              </div>

              {/* Mood */}
              <div style={{
                display: "inline-flex", alignItems: "center", gap: "0.4rem",
                background: "rgba(255,255,255,0.06)", borderRadius: "99px", padding: "4px 14px",
                fontSize: "0.75rem", color: "#cbd5e1", marginBottom: "1.2rem"
              }}>
                <span>{mood.emoji}</span>
                <span>{mood.label}</span>
                <span style={{ color: "#475569" }}>·</span>
                <span style={{ color: "#94a3b8", fontSize: "0.65rem" }}>{mood.msg}</span>
              </div>

              {/* XP Bar */}
              <div style={{ textAlign: "left" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                  <span style={{ fontSize: "0.65rem", color: "#64748b", letterSpacing: "0.1em" }}>XP TO NEXT LEVEL</span>
                  <span style={{ fontSize: "0.65rem", color: pet.accent }}>{progress} / {needed}</span>
                </div>
                <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: "99px", height: "8px" }}>
                  <div style={{
                    width: `${Math.min(100, (progress / needed) * 100)}%`,
                    height: "100%", borderRadius: "99px",
                    background: `linear-gradient(90deg, ${pet.color}, ${pet.accent})`,
                    transition: "width 0.5s ease"
                  }} />
                </div>
              </div>
            </div>

            {/* Stage roadmap */}
            <div style={{
              background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "16px", padding: "1rem"
            }}>
              <div style={{ fontSize: "0.6rem", color: "#475569", letterSpacing: "0.15em", marginBottom: "0.8rem" }}>
                EVOLUTION PATH
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                {pet.stages.map((stage, i) => (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                    <div style={{
                      fontSize: "1.4rem", opacity: i > level ? 0.3 : 1,
                      filter: i === level ? `drop-shadow(0 0 6px ${pet.color})` : "none",
                      transition: "all 0.3s"
                    }}>
                      {stage}
                    </div>
                    {i < pet.stages.length - 1 && (
                      <div style={{
                        width: "16px", height: "2px",
                        background: i < level ? pet.color : "rgba(255,255,255,0.1)",
                        position: "absolute", marginLeft: "28px"
                      }} />
                    )}
                    <div style={{
                      fontSize: "0.5rem", color: i === level ? pet.accent : "#334155",
                      letterSpacing: "0.05em"
                    }}>
                      {LEVEL_THRESHOLDS[i]}xp
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily stats */}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem"
            }}>
              {[
                { label: "Total XP", val: xp, icon: "⚡" },
                { label: "Today XP", val: dailyXP, icon: "📅" },
                { label: "Level", val: level, icon: "🏆" },
                { label: "Streak", val: `${streak}d`, icon: "🔥" },
              ].map(stat => (
                <div key={stat.label} style={{
                  background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "12px", padding: "0.8rem", display: "flex", gap: "0.6rem", alignItems: "center"
                }}>
                  <span style={{ fontSize: "1.2rem" }}>{stat.icon}</span>
                  <div>
                    <div style={{ fontSize: "0.65rem", color: "#475569", letterSpacing: "0.1em" }}>{stat.label.toUpperCase()}</div>
                    <div style={{ fontSize: "1rem", fontWeight: 700, color: pet.accent }}>{stat.val}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TRAIN TAB */}
        {tab === "train" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
            <div style={{ fontSize: "0.6rem", color: "#475569", letterSpacing: "0.15em", marginBottom: "0.3rem" }}>
              LOG TODAY'S CODING — RESETS EACH DAY
            </div>
            {HABITS.map(h => {
              const val = habits[h.key] || 0;
              const pct = (val / h.max) * 100;
              return (
                <div key={h.key} style={{
                  background: feedAnim === h.key ? `${pet.color}22` : "rgba(255,255,255,0.03)",
                  border: `1px solid ${feedAnim === h.key ? pet.color : "rgba(255,255,255,0.08)"}`,
                  borderRadius: "16px", padding: "1rem", transition: "all 0.3s"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <span style={{ fontSize: "1.3rem" }}>{h.icon}</span>
                      <div>
                        <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.05em" }}>{h.label}</div>
                        <div style={{ fontSize: "0.6rem", color: "#475569" }}>{h.xp} XP per {h.unit}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "1.1rem", fontWeight: 900, color: pet.accent }}>{val}</div>
                      <div style={{ fontSize: "0.55rem", color: "#334155" }}>/ {h.max}</div>
                    </div>
                  </div>

                  <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: "99px", height: "6px", marginBottom: "0.6rem" }}>
                    <div style={{
                      width: `${pct}%`, height: "100%", borderRadius: "99px",
                      background: `linear-gradient(90deg, ${pet.color}, ${pet.accent})`,
                      transition: "width 0.4s ease"
                    }} />
                  </div>

                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    {[1, 2, 3].map(n => (
                      <button key={n} onClick={() => handleHabit(h.key, n, h.xp)}
                        disabled={val >= h.max}
                        style={{
                          flex: 1, padding: "0.4rem 0", fontSize: "0.65rem",
                          fontFamily: "'Courier New', monospace",
                          letterSpacing: "0.05em",
                          background: val >= h.max ? "rgba(255,255,255,0.03)" : `${pet.color}22`,
                          color: val >= h.max ? "#334155" : pet.accent,
                          border: `1px solid ${val >= h.max ? "rgba(255,255,255,0.05)" : pet.color + "44"}`,
                          borderRadius: "8px", cursor: val >= h.max ? "default" : "pointer",
                          transition: "all 0.2s", fontWeight: 700
                        }}
                      >+{n}</button>
                    ))}
                    <button onClick={() => handleHabit(h.key, h.max - val, h.xp)}
                      disabled={val >= h.max}
                      style={{
                        flex: 1, padding: "0.4rem 0", fontSize: "0.6rem",
                        fontFamily: "'Courier New', monospace",
                        background: val >= h.max ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.08)",
                        color: val >= h.max ? "#334155" : "#94a3b8",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: "8px", cursor: val >= h.max ? "default" : "pointer"
                      }}
                    >{val >= h.max ? "MAX" : "MAX"}</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* LOG TAB */}
        {tab === "log" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ fontSize: "0.6rem", color: "#475569", letterSpacing: "0.15em", marginBottom: "0.3rem" }}>
              ACTIVITY HISTORY
            </div>
            {log.length === 0 ? (
              <div style={{
                textAlign: "center", padding: "3rem", color: "#334155",
                fontSize: "0.75rem", letterSpacing: "0.1em"
              }}>
                <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📭</div>
                No activity yet.<br />Head to TRAIN to get started!
              </div>
            ) : log.map((entry, i) => (
              <div key={i} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: "10px", padding: "0.6rem 0.8rem",
                opacity: 1 - (i * 0.04)
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span>{entry.emoji}</span>
                  <span style={{ fontSize: "0.75rem", color: "#cbd5e1" }}>{entry.text}</span>
                </div>
                <span style={{ fontSize: "0.6rem", color: "#334155" }}>{entry.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
