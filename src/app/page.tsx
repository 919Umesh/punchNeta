"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { FiCamera, FiRepeat, FiArrowLeft } from "react-icons/fi";
import { LuScreenShare } from "react-icons/lu";
import { GiBoxingGlove, GiPunchBlast } from "react-icons/gi";
import { IoTimerOutline } from "react-icons/io5";
import { MdOutlineSportsKabaddi } from "react-icons/md";

// ━━━ WEAPONS SYSTEM ━━━
interface Weapon {
  id: string;
  name: string;
  emoji: string;
  multiplier: number;
  hitTexts: string[];
  particle: string;
  color: string;
}

const WEAPONS: Weapon[] = [
  { id: "fist", name: "Fist", emoji: "🥊", multiplier: 1, hitTexts: ["BONK!", "POW!", "BAM!", "WHAM!", "SMACK!"], particle: "⭐", color: "#ffc107" },
  { id: "shovel", name: "Shovel", emoji: "⛏️", multiplier: 1.5, hitTexts: ["DIG!", "CLANG!", "THWACK!", "BURIED!"], particle: "💥", color: "#8B4513" },
  { id: "mic", name: "Mic", emoji: "🎤", multiplier: 2, hitTexts: ["MIC DROP!", "ROASTED!", "EXPOSED!", "SPEECHLESS!"], particle: "🎵", color: "#9b59b6" },
  { id: "pani_jahaj", name: "Pani Jahaj", emoji: "🚿", multiplier: 2, hitTexts: ["SPLASH!", "SOAKED!", "DROWNED!", "FLOODED!"], particle: "💦", color: "#3498db" },
  { id: "ram", name: "Ram", emoji: "🐏", multiplier: 2.5, hitTexts: ["RAMMED!", "CHARGED!", "TRAMPLED!", "DESTROYED!"], particle: "💨", color: "#e67e22" },
  { id: "certificate", name: "Certificate", emoji: "📜", multiplier: 2, hitTexts: ["CERTIFIED!", "STAMPED!", "SEALED!", "FILED!"], particle: "📄", color: "#2ecc71" },
  { id: "murra", name: "Murra Vaisi", emoji: "👊", multiplier: 2.5, hitTexts: ["MURRA!", "KNOCKOUT!", "FLATTENED!", "OBLITERATED!"], particle: "🔥", color: "#e74c3c" },
  { id: "counting", name: "Counting", emoji: "🧮", multiplier: 1.5, hitTexts: ["COUNTED!", "TALLIED!", "NUMBERED!", "CALCULATED!"], particle: "🔢", color: "#1abc9c" },
];

// ━━━ SIGNATURE MOVES ━━━
interface SignatureMove {
  weaponId: string;
  bonusMultiplier: number;
  label: string;
}

const SIGNATURE_MOVES: Record<string, SignatureMove> = {
  face5: { weaponId: "pani_jahaj", bonusMultiplier: 3, label: "💧 SIGNATURE: Pani Jahaj!" },
  face1: { weaponId: "mic", bonusMultiplier: 3, label: "🎤 SIGNATURE: Mic Drop!" },
  face3: { weaponId: "certificate", bonusMultiplier: 3, label: "📜 SIGNATURE: CA Certificate!" },
  face6: { weaponId: "murra", bonusMultiplier: 3, label: "👊 SIGNATURE: Murra Vaisi!" },
  face4: { weaponId: "shovel", bonusMultiplier: 3, label: "⛏️ SIGNATURE: Shovel Strike!" },
  face7: { weaponId: "counting", bonusMultiplier: 3, label: "🧮 SIGNATURE: Sudan Counting!" },
  face2: { weaponId: "ram", bonusMultiplier: 3, label: "🐏 SIGNATURE: Ram Charge!" },
};

const DEFAULT_FACES = [
  { id: "face1", name: "Balen", image: "/images/balen.jpg", color: "#e74c3c" },
  { id: "face2", name: "Gagan", image: "/images/gagan.jpg", color: "#9b59b6" },
  { id: "face3", name: "Gyanendra", image: "/images/gyanendra.jpg", color: "#f39c12" },
  { id: "face4", name: "Harka", image: "/images/harka.jpg", color: "#3498db" },
  { id: "face5", name: "KP Oli", image: "/images/kpoli.jpg", color: "#1abc9c" },
  { id: "face6", name: "Prachanda", image: "/images/prachandra.jpg", color: "#e67e22" },
  { id: "face7", name: "Rabi", image: "/images/rabi.webp", color: "#c0392b" },
];

type GameScreen = "select" | "playing" | "result" | "mode_select" | "p2_playing" | "p2_result";

interface FaceBubble {
  id: number;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  punched: boolean;
  punchedAt: number;
  spawnTime: number;
  rotation: number;
  rotSpeed: number;
}

interface HitEffect {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface StarParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  emoji: string;
}

export default function Home() {
  const [screen, setScreen] = useState<GameScreen>("select");
  const [selectedFace, setSelectedFace] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState("Target");
  const [selectedImage, setSelectedImage] = useState("/images/balen.jpg");
  const [isCustomImage, setIsCustomImage] = useState(false);

  const [currentWeapon, setCurrentWeapon] = useState<Weapon>(WEAPONS[0]);
  const [weaponPickerOpen, setWeaponPickerOpen] = useState(false);

  const [punches, setPunches] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [combo, setCombo] = useState(0);
  const [signatureText, setSignatureText] = useState<string | null>(null);

  const [faces, setFaces] = useState<FaceBubble[]>([]);
  const [hitEffects, setHitEffects] = useState<HitEffect[]>([]);
  const [stars, setStars] = useState<StarParticle[]>([]);
  const [glove, setGlove] = useState<{ x: number; y: number; show: boolean; emoji: string }>({
    x: 0, y: 0, show: false, emoji: "🥊",
  });
  const [shaking, setShaking] = useState(false);
  const [flashRed, setFlashRed] = useState(false);
  const [comboText, setComboText] = useState<string | null>(null);

  // 2-player state
  const [gameMode, setGameMode] = useState<"solo" | "2player">("solo");
  const [p1Score, setP1Score] = useState(0);
  const [p1Punches, setP1Punches] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [p2Punches, setP2Punches] = useState(0);
  const [currentPlayer, setCurrentPlayer] = useState(1);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const spawnRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<number | null>(null);
  const lastPunchTime = useRef(0);
  const idRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const comboRef = useRef(0);
  const punchesRef = useRef(0);
  const scoreRef = useRef(0);
  const facesStateRef = useRef<FaceBubble[]>([]);
  const weaponRef = useRef<Weapon>(WEAPONS[0]);

  facesStateRef.current = faces;
  weaponRef.current = currentWeapon;

  const cycleWeapon = useCallback((direction: 1 | -1 = 1) => {
    setCurrentWeapon((prev) => {
      const idx = WEAPONS.findIndex((w) => w.id === prev.id);
      const next = (idx + direction + WEAPONS.length) % WEAPONS.length;
      return WEAPONS[next];
    });
  }, []);

  useEffect(() => {
    if (screen !== "playing" && screen !== "p2_playing") return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "q" || e.key === "Q") cycleWeapon(-1);
      if (e.key === "e" || e.key === "E") cycleWeapon(1);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [screen, cycleWeapon]);

  const spawnFace = useCallback(() => {
    const area = gameAreaRef.current;
    if (!area) return;
    const rect = area.getBoundingClientRect();
    const size = 90 + Math.random() * 30;

    const fromLeft = Math.random() > 0.5;
    const startX = fromLeft
      ? -size * 0.3 + Math.random() * rect.width * 0.3
      : rect.width * 0.7 + Math.random() * rect.width * 0.3;
    const startY = rect.height + size;

    const targetX = rect.width * 0.2 + Math.random() * rect.width * 0.6;
    const flightTime = 120 + Math.random() * 50;
    const peakY = -rect.height * 0.05 + Math.random() * rect.height * 0.15;

    const vx = (targetX - startX) / flightTime;
    const halfTime = flightTime * 0.45;
    const vy = -(startY - peakY) / halfTime;
    const gravity = (2 * (startY - peakY)) / (flightTime * flightTime * 0.2);

    const face: FaceBubble = {
      id: ++idRef.current,
      startX,
      startY,
      vx,
      vy,
      gravity: gravity * 0.35,
      size,
      punched: false,
      punchedAt: 0,
      spawnTime: performance.now(),
      rotation: (Math.random() - 0.5) * 10,
      rotSpeed: (Math.random() - 0.5) * 3,
    };

    setFaces((prev) => [...prev, face]);
  }, []);

  const startGame = useCallback(() => {
    setPunches(0);
    punchesRef.current = 0;
    setScore(0);
    scoreRef.current = 0;
    setTimeLeft(60);
    setCombo(0);
    comboRef.current = 0;
    setFaces([]);
    setHitEffects([]);
    setStars([]);
    setCurrentWeapon(WEAPONS[0]);
    setScreen("playing");
    lastPunchTime.current = performance.now();
  }, []);

  const startP2Game = useCallback(() => {
    setPunches(0);
    punchesRef.current = 0;
    setScore(0);
    scoreRef.current = 0;
    setTimeLeft(60);
    setCombo(0);
    comboRef.current = 0;
    setFaces([]);
    setHitEffects([]);
    setStars([]);
    setCurrentWeapon(WEAPONS[0]);
    setCurrentPlayer(2);
    setScreen("p2_playing");
    lastPunchTime.current = performance.now();
  }, []);

  useEffect(() => {
    if (screen !== "playing" && screen !== "p2_playing") return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          if (spawnRef.current) clearInterval(spawnRef.current);
          if (animRef.current) cancelAnimationFrame(animRef.current);

          if (screen === "playing" && gameMode === "2player") {
            setP1Score(scoreRef.current);
            setP1Punches(punchesRef.current);
            setScreen("result");
          } else if (screen === "p2_playing") {
            setP2Score(scoreRef.current);
            setP2Punches(punchesRef.current);
            setScreen("p2_result");
          } else {
            setScreen("result");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [screen, gameMode]);

  useEffect(() => {
    if (screen !== "playing" && screen !== "p2_playing") return;
    setTimeout(() => { spawnFace(); spawnFace(); }, 100);
    spawnRef.current = setInterval(() => {
      const active = facesStateRef.current.filter((f) => !f.punched);
      if (active.length < 6) {
        spawnFace();
        if (Math.random() > 0.4 && active.length < 3) spawnFace();
      }
    }, 750);
    return () => { if (spawnRef.current) clearInterval(spawnRef.current); };
  }, [screen, spawnFace]);

  useEffect(() => {
    if (screen !== "playing" && screen !== "p2_playing") return;

    const animate = () => {
      const now = performance.now();

      setFaces((prev) => {
        const area = gameAreaRef.current;
        const areaH = area ? area.getBoundingClientRect().height : 800;

        return prev
          .filter((f) => {
            if (f.punched) return now - f.punchedAt < 400;
            const elapsed = (now - f.spawnTime) / 16;
            const curY = f.startY + f.vy * elapsed + 0.5 * f.gravity * elapsed * elapsed;
            return curY < areaH + f.size * 2;
          })
          .map((f) => {
            if (f.punched) return f;
            return {
              ...f,
              rotation: f.rotation + f.rotSpeed * 0.05,
            };
          });
      });

      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [screen]);

  const handlePunchFace = useCallback(
    (faceId: number, clientX: number, clientY: number) => {
      const now = performance.now();
      const timeSince = now - lastPunchTime.current;
      lastPunchTime.current = now;

      const weapon = weaponRef.current;

      const newCombo = timeSince < 800 ? comboRef.current + 1 : 1;
      comboRef.current = newCombo;
      setCombo(newCombo);
      punchesRef.current += 1;
      setPunches(punchesRef.current);

      let multiplier = weapon.multiplier;
      const comboMult = newCombo >= 5 ? Math.floor(newCombo / 5) + 1 : 1;
      let isSignature = false;

      if (selectedFace && !isCustomImage) {
        const sig = SIGNATURE_MOVES[selectedFace];
        if (sig && sig.weaponId === weapon.id) {
          multiplier = sig.bonusMultiplier;
          isSignature = true;
        }
      }

      const pointsEarned = Math.round(multiplier * comboMult);
      scoreRef.current += pointsEarned;
      setScore(scoreRef.current);

      setFaces((prev) =>
        prev.map((f) => (f.id === faceId ? { ...f, punched: true, punchedAt: now } : f))
      );

      setGlove({ x: clientX, y: clientY, show: true, emoji: weapon.emoji });
      setTimeout(() => setGlove((g) => ({ ...g, show: false })), 300);

      if (isSignature) {
        const sig = SIGNATURE_MOVES[selectedFace!];
        setSignatureText(sig.label);
        setTimeout(() => setSignatureText(null), 1000);
      }

      const hitText = weapon.hitTexts[Math.floor(Math.random() * weapon.hitTexts.length)];
      const comboLabel = comboMult > 1 ? ` x${comboMult}` : "";
      const pointsLabel = pointsEarned > 1 ? ` +${pointsEarned}` : "";
      const hitId = ++idRef.current;
      setHitEffects((prev) => [
        ...prev,
        { id: hitId, x: clientX, y: clientY - 35, text: hitText + comboLabel + pointsLabel, color: isSignature ? "#ff00ff" : weapon.color },
      ]);
      setTimeout(() => setHitEffects((prev) => prev.filter((h) => h.id !== hitId)), 450);

      const newStars: StarParticle[] = [];
      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
        const dist = 50 + Math.random() * 70;
        newStars.push({
          id: ++idRef.current,
          x: clientX, y: clientY,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          emoji: weapon.particle,
        });
      }
      setStars((prev) => [...prev, ...newStars]);
      setTimeout(() => {
        setStars((prev) => prev.filter((s) => !newStars.find((ns) => ns.id === s.id)));
      }, 500);

      if (newCombo > 0 && newCombo % 5 === 0) {
        const labels = ["5 HIT COMBO!", "10 HIT COMBO!", "15 HIT COMBO!", "UNSTOPPABLE!", "GODLIKE!"];
        const idx = Math.min(Math.floor(newCombo / 5) - 1, labels.length - 1);
        setComboText(labels[idx] + ` x${Math.floor(newCombo / 5) + 1}`);
        setTimeout(() => setComboText(null), 800);
      }

      setShaking(true);
      setTimeout(() => setShaking(false), 200);
      setFlashRed(true);
      setTimeout(() => setFlashRed(false), 150);
    },
    [selectedFace, isCustomImage]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setSelectedFace(ev.target?.result as string);
      setSelectedName("Your Target");
      setIsCustomImage(true);
    };
    reader.readAsDataURL(file);
  };

  const selectDefault = (face: (typeof DEFAULT_FACES)[number]) => {
    setSelectedFace(face.id);
    setSelectedName(face.name);
    setSelectedImage(face.image);
    setIsCustomImage(false);
  };

  const resetGame = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (spawnRef.current) clearInterval(spawnRef.current);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setScreen("select");
    setSelectedFace(null);
    setIsCustomImage(false);
    setFaces([]);
    setGameMode("solo");
  };

  const playAgain = () => {
    setFaces([]);
    setHitEffects([]);
    setStars([]);
    if (gameMode === "2player") {
      setP1Score(0);
      setP1Punches(0);
      setP2Score(0);
      setP2Punches(0);
      setCurrentPlayer(1);
    }
    startGame();
  };

  const shareResult = () => {
    alert("Take a screenshot of this screen to share your score!");
  };

  const getSignatureHint = () => {
    if (!selectedFace || isCustomImage) return null;
    const sig = SIGNATURE_MOVES[selectedFace];
    if (!sig) return null;
    const weapon = WEAPONS.find((w) => w.id === sig.weaponId);
    if (!weapon) return null;
    const face = DEFAULT_FACES.find((f) => f.id === selectedFace);
    return `${face?.name}'s weakness: ${weapon.emoji} ${weapon.name} (${sig.bonusMultiplier}x bonus!)`;
  };

  // ━━━ MODE SELECT SCREEN ━━━
  if (screen === "mode_select") {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center px-4 py-6 overflow-y-auto">
        <div className="relative z-10 flex flex-col items-center w-full max-w-sm">
          <h2 className="text-3xl font-black mb-6 slide-up" style={{ color: "#ffc107", textShadow: "2px 2px 0 #e65100" }}>
            Choose Mode
          </h2>

          <button
            onClick={() => { setGameMode("solo"); startGame(); }}
            className="w-full py-5 px-6 rounded-2xl mb-4 text-left transition-all hover:scale-[1.02] active:scale-95 cursor-pointer slide-up"
            style={{ background: "linear-gradient(135deg, #1a2a4a, #223b6e)", border: "2px solid #3498db", animationDelay: "0.1s" }}
          >
            <div className="flex items-center gap-3">
              <span className="text-4xl">🥊</span>
              <div>
                <div className="text-xl font-black text-white">Solo Mode</div>
                <div className="text-xs text-gray-400">60 seconds. Beat your own record!</div>
              </div>
            </div>
          </button>

          <button
            onClick={() => { setGameMode("2player"); setCurrentPlayer(1); startGame(); }}
            className="w-full py-5 px-6 rounded-2xl mb-4 text-left transition-all hover:scale-[1.02] active:scale-95 cursor-pointer slide-up"
            style={{ background: "linear-gradient(135deg, #2a1a4a, #3b226e)", border: "2px solid #9b59b6", animationDelay: "0.2s" }}
          >
            <div className="flex items-center gap-3">
              <span className="text-4xl">👥</span>
              <div>
                <div className="text-xl font-black text-white">2 Player</div>
                <div className="text-xs text-gray-400">Take turns. 60s each. Highest score wins!</div>
              </div>
            </div>
          </button>

          <button
            onClick={() => setScreen("select")}
            className="mt-2 px-5 py-1.5 rounded-full text-xs font-semibold text-gray-400 hover:text-white transition-colors border border-gray-700 hover:border-gray-500 cursor-pointer flex items-center gap-1.5"
          >
            <FiArrowLeft className="text-xs" /> Back
          </button>
        </div>
      </div>
    );
  }

  // ━━━ SELECT SCREEN ━━━
  if (screen === "select") {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center px-4 py-6 overflow-y-auto">
        <div className="relative z-10 flex flex-col items-center w-full max-w-sm">
          <div className="text-center mb-6 slide-up">
            <div className="flex items-center justify-center gap-2 mb-2">
              <GiBoxingGlove className="text-4xl text-red-500" />
            </div>
            <h1
              className="text-5xl md:text-7xl font-black tracking-tight"
              style={{
                color: "#ffc107",
                textShadow: "3px 3px 0 #e65100, 6px 6px 0 rgba(0,0,0,0.3)",
              }}
            >
              PUNCH FACE
            </h1>
            <p className="text-gray-400 mt-2 text-sm flex items-center justify-center gap-1.5">
              <IoTimerOutline className="text-base" />
              You have 60 seconds. Tap the faces to punch them.
            </p>
            <p className="text-gray-500 mt-1 text-xs flex items-center justify-center gap-1.5">
              <GiPunchBlast className="text-sm text-orange-400" />
              Quick hits build combos. Switch weapons for bonus damage!
            </p>
          </div>

          <div className="w-full mb-5">
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-gray-600 hover:border-yellow-500 transition-all duration-300 flex flex-col items-center gap-1.5 group cursor-pointer bg-gray-900/60 backdrop-blur-sm"
            >
              <FiCamera className="text-3xl text-gray-400 group-hover:text-yellow-500 group-hover:scale-110 transition-all" />
              <span className="text-sm font-semibold text-gray-300 group-hover:text-yellow-500 transition-colors">
                Upload Any Face
              </span>
              <span className="text-[10px] text-gray-500">Pick a photo from your device</span>
            </button>

            {isCustomImage && selectedFace && (
              <div className="mt-3 flex flex-col items-center gap-2 bounce-in">
                <div className="w-24 h-24 rounded-full border-4 border-yellow-500 overflow-hidden pulse-glow">
                  <img src={selectedFace} alt="Uploaded" className="w-full h-full object-cover" />
                </div>
                <button
                  onClick={() => setScreen("mode_select")}
                  className="px-8 py-3 rounded-full text-lg font-black text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2"
                  style={{ background: "linear-gradient(135deg, #e53935, #b71c1c)", boxShadow: "0 4px 20px rgba(229, 57, 53, 0.5)" }}
                >
                  <GiBoxingGlove className="text-xl" /> START
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center w-full mb-4">
            <div className="flex-1 h-px bg-gray-700" />
            <span className="px-3 text-gray-500 text-[10px] font-semibold uppercase">or pick a default</span>
            <div className="flex-1 h-px bg-gray-700" />
          </div>

          <div className="grid grid-cols-3 gap-2.5 w-full mb-5">
            {DEFAULT_FACES.map((face) => {
              const sig = SIGNATURE_MOVES[face.id];
              const sigWeapon = sig ? WEAPONS.find((w) => w.id === sig.weaponId) : null;
              return (
                <button
                  key={face.id}
                  onClick={() => selectDefault(face)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer backdrop-blur-sm ${
                    selectedFace === face.id && !isCustomImage
                      ? "ring-2 ring-yellow-500 bg-gray-800/70"
                      : "bg-gray-800/40 hover:bg-gray-800/60"
                  }`}
                >
                  <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-gray-600">
                    <img src={face.image} alt={face.name} className="w-full h-full object-cover" />
                    {sigWeapon && (
                      <div className="absolute -bottom-0.5 -right-0.5 text-sm bg-gray-900 rounded-full w-5 h-5 flex items-center justify-center border border-gray-600">
                        {sigWeapon.emoji}
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] text-gray-400 font-medium">{face.name}</span>
                </button>
              );
            })}
          </div>

          {selectedFace && !isCustomImage && (
            <div className="bounce-in flex flex-col items-center gap-2">
              {getSignatureHint() && (
                <div className="text-xs text-center px-3 py-1.5 rounded-lg bg-purple-900/40 border border-purple-700/50 text-purple-300">
                  {getSignatureHint()}
                </div>
              )}
              <button
                onClick={() => setScreen("mode_select")}
                className="px-10 py-3.5 rounded-full text-xl font-black text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2"
                style={{ background: "linear-gradient(135deg, #e53935, #b71c1c)", boxShadow: "0 4px 20px rgba(229, 57, 53, 0.5)" }}
              >
                <GiBoxingGlove className="text-2xl" /> START
              </button>
            </div>
          )}

          <p className="text-gray-600 text-[9px] mt-4 text-center">
            Parody game for fun. No real people are harmed.
          </p>
        </div>
      </div>
    );
  }

  // ━━━ PLAYING SCREEN (both P1 and P2) ━━━
  if (screen === "playing" || screen === "p2_playing") {
    const timerPercent = (timeLeft / 60) * 100;
    const timerColor = timeLeft <= 10 ? "#ff4444" : timeLeft <= 20 ? "#ff9900" : "#ffc107";
    const now = performance.now();
    const playerLabel = gameMode === "2player" ? (screen === "playing" ? "P1" : "P2") : null;

    return (
      <div
        className={`fixed inset-0 flex flex-col select-none ${shaking ? "screen-shake" : ""}`}
        style={{ touchAction: "manipulation" }}
      >
        <div className="boxing-ring">
          <div className="ring-floor" />
          <div className="rope rope-red" />
          <div className="rope rope-white" />
          <div className="rope rope-blue" />
          <div className="corner-post corner-post-left" />
          <div className="corner-post corner-post-right" />
        </div>

        {flashRed && <div className="fixed inset-0 red-flash pointer-events-none z-50" />}

        {/* Player indicator for 2P */}
        {playerLabel && (
          <div className="fixed top-0 left-0 right-0 z-30 text-center py-1" style={{ background: screen === "playing" ? "rgba(52, 152, 219, 0.3)" : "rgba(155, 89, 182, 0.3)" }}>
            <span className="text-xs font-black tracking-widest" style={{ color: screen === "playing" ? "#3498db" : "#9b59b6" }}>
              {playerLabel}&apos;S TURN
            </span>
          </div>
        )}

        {/* HUD */}
        <div className={`relative z-20 flex items-center justify-between px-3 ${playerLabel ? "pt-8" : "pt-2"}`}>
          <div className="px-3 py-1.5 rounded-lg border-2" style={{ borderColor: "#ffc107", background: "rgba(13, 21, 38, 0.95)" }}>
            <div className="text-[8px] font-bold uppercase tracking-widest flex items-center gap-1" style={{ color: "#ffc107" }}>
              <MdOutlineSportsKabaddi className="text-xs" /> Score
            </div>
            <div className="text-2xl font-black text-white text-center leading-tight">{score}</div>
          </div>

          {combo >= 3 && (
            <div className="px-3 py-1.5 rounded-lg border" style={{ borderColor: "#ff6600", background: "rgba(13, 21, 38, 0.95)" }}>
              <div className="text-[8px] font-bold uppercase tracking-widest text-orange-400 flex items-center gap-1">
                <GiPunchBlast className="text-xs" /> Combo
              </div>
              <div className="text-2xl font-black text-orange-400 text-center leading-tight">{combo}x</div>
            </div>
          )}

          <div className="px-3 py-1.5 rounded-lg border-2" style={{ borderColor: timerColor, background: "rgba(13, 21, 38, 0.95)" }}>
            <div className="text-[8px] font-bold uppercase tracking-widest flex items-center gap-1" style={{ color: timerColor }}>
              <IoTimerOutline className="text-xs" /> Time
            </div>
            <div className={`text-2xl font-black text-center leading-tight ${timeLeft <= 10 ? "timer-critical" : ""}`} style={{ color: timerColor }}>
              {timeLeft}
            </div>
          </div>
        </div>

        <div className="relative z-20 w-full h-1.5 bg-gray-800/80 mt-1">
          <div
            className={`h-full transition-all duration-1000 ease-linear ${timeLeft <= 10 ? "timer-critical" : ""}`}
            style={{ width: `${timerPercent}%`, background: timerColor, boxShadow: `0 0 12px ${timerColor}` }}
          />
        </div>

        {/* Weapon Selector Bar */}
        <div className="relative z-20 flex items-center justify-center gap-2 mt-1 px-3">
          <button
            onClick={() => cycleWeapon(-1)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer"
            style={{ background: "rgba(13, 21, 38, 0.9)", border: "1px solid #333" }}
          >
            ◀
          </button>

          <button
            onClick={() => setWeaponPickerOpen(!weaponPickerOpen)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full cursor-pointer transition-all hover:scale-105"
            style={{ background: "rgba(13, 21, 38, 0.95)", border: `2px solid ${currentWeapon.color}`, boxShadow: `0 0 10px ${currentWeapon.color}33` }}
          >
            <span className="text-xl">{currentWeapon.emoji}</span>
            <span className="text-xs font-bold text-white">{currentWeapon.name}</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: currentWeapon.color + "33", color: currentWeapon.color }}>
              {currentWeapon.multiplier}x
            </span>
          </button>

          <button
            onClick={() => cycleWeapon(1)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer"
            style={{ background: "rgba(13, 21, 38, 0.9)", border: "1px solid #333" }}
          >
            ▶
          </button>
        </div>

        {/* Weapon Picker Dropdown */}
        {weaponPickerOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center" onClick={() => setWeaponPickerOpen(false)}>
            <div className="bg-gray-900/98 border border-gray-700 rounded-2xl p-3 w-72 max-h-80 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-1">Select Weapon</div>
              <div className="grid grid-cols-2 gap-2">
                {WEAPONS.map((w) => {
                  const isActive = w.id === currentWeapon.id;
                  const isSig = selectedFace && !isCustomImage && SIGNATURE_MOVES[selectedFace]?.weaponId === w.id;
                  return (
                    <button
                      key={w.id}
                      onClick={() => { setCurrentWeapon(w); setWeaponPickerOpen(false); }}
                      className={`flex items-center gap-2 p-2.5 rounded-xl transition-all cursor-pointer ${isActive ? "ring-2" : "hover:bg-gray-800/60"}`}
                      style={{
                        background: isActive ? w.color + "22" : "rgba(30,40,60,0.6)",
                        ...(isActive ? { "--tw-ring-color": w.color } as React.CSSProperties : {}),
                      }}
                    >
                      <span className="text-2xl">{w.emoji}</span>
                      <div className="text-left">
                        <div className="text-xs font-bold text-white">{w.name}</div>
                        <div className="text-[10px]" style={{ color: w.color }}>{w.multiplier}x damage</div>
                        {isSig && <div className="text-[9px] text-purple-400 font-bold">★ SIGNATURE</div>}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="text-[9px] text-gray-500 mt-2 text-center">Press Q/E or ◀▶ to cycle</div>
            </div>
          </div>
        )}

        {/* Signature move flash */}
        {signatureText && (
          <div className="fixed top-24 left-0 right-0 flex justify-center z-40 pointer-events-none">
            <span className="signature-flash text-xl md:text-2xl font-black px-6 py-2 rounded-lg" style={{ color: "#ff00ff", textShadow: "2px 2px 0 #990099, 0 0 30px rgba(255,0,255,0.6)", background: "rgba(50,0,50,0.5)", border: "1px solid rgba(255,0,255,0.3)" }}>
              {signatureText}
            </span>
          </div>
        )}

        {comboText && (
          <div className="fixed top-20 left-0 right-0 flex justify-center z-40 pointer-events-none">
            <span className="combo-slam text-2xl md:text-3xl font-black px-4 py-1" style={{ color: "#ffc107", textShadow: "2px 2px 0 #e65100, 0 0 20px rgba(255,193,7,0.6)" }}>
              {comboText}
            </span>
          </div>
        )}

        {/* Game area */}
        <div ref={gameAreaRef} className="flex-1 relative z-10 overflow-hidden">
          {faces.map((face) => {
            const elapsed = (now - face.spawnTime) / 16;
            const posX = face.startX + face.vx * elapsed;
            const posY = face.startY + face.vy * elapsed + 0.5 * face.gravity * elapsed * elapsed;

            return (
              <div
                key={face.id}
                className={`absolute cursor-pointer ${face.punched ? "punched-away" : ""}`}
                style={{
                  left: posX - face.size / 2,
                  top: posY - face.size / 2,
                  width: face.size,
                  height: face.size,
                  transform: `rotate(${face.rotation}deg)`,
                  zIndex: face.punched ? 5 : 10,
                  willChange: "transform",
                }}
                onClick={(e) => {
                  if (face.punched) return;
                  e.stopPropagation();
                  handlePunchFace(face.id, e.clientX, e.clientY);
                }}
                onTouchStart={(e) => {
                  if (face.punched) return;
                  e.preventDefault();
                  e.stopPropagation();
                  const touch = e.touches[0];
                  handlePunchFace(face.id, touch.clientX, touch.clientY);
                }}
              >
                <div
                  className="w-full h-full rounded-full border-[4px] overflow-hidden"
                  style={{
                    borderColor: currentWeapon.color,
                    boxShadow: `0 4px 20px ${currentWeapon.color}55, 0 0 8px ${currentWeapon.color}33, inset 0 0 15px rgba(0,0,0,0.3)`,
                  }}
                >
                  {isCustomImage && selectedFace ? (
                    <img src={selectedFace} alt="Target" className="w-full h-full object-cover pointer-events-none" draggable={false} />
                  ) : (
                    <img src={selectedImage} alt="Target" className="w-full h-full object-cover pointer-events-none" draggable={false} />
                  )}
                </div>
              </div>
            );
          })}

          {glove.show && (
            <div className="fixed glove-smash pointer-events-none z-30" style={{ left: glove.x - 40, top: glove.y - 40 }}>
              <span className="text-7xl" style={{ filter: "drop-shadow(4px 4px 6px rgba(0,0,0,0.7))" }}>{glove.emoji}</span>
            </div>
          )}

          {hitEffects.map((h) => (
            <div key={h.id} className="fixed hit-pop z-40" style={{ left: h.x - 45, top: h.y - 20 }}>
              <span className="text-xl md:text-2xl font-black whitespace-nowrap" style={{ color: h.color, textShadow: `2px 2px 0 rgba(0,0,0,0.6), 0 0 12px ${h.color}80`, WebkitTextStroke: "0.5px rgba(0,0,0,0.4)" }}>
                {h.text}
              </span>
            </div>
          ))}

          {stars.map((s) => (
            <div key={s.id} className="fixed star-particle z-30 pointer-events-none" style={{ left: s.x, top: s.y, transform: `translate(${s.dx}px, ${s.dy}px)` }}>
              <span className="text-sm">{s.emoji}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ━━━ 2-PLAYER RESULT (P1 done, P2 about to start) ━━━
  if (screen === "result" && gameMode === "2player") {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center px-4 py-6 overflow-y-auto">
        <div className="relative z-10 text-center w-full max-w-xs">
          <h2 className="text-2xl md:text-4xl font-black mb-5 slide-up" style={{ color: "#3498db", textShadow: "2px 2px 0 #1a5276" }}>
            Player 1 Done!
          </h2>

          <div className="share-card p-6 mx-auto slide-up" style={{ animationDelay: "0.1s" }}>
            <div className="text-5xl font-black bounce-in" style={{ color: "#ffc107", textShadow: "0 0 40px rgba(255, 193, 7, 0.5)", lineHeight: 1 }}>
              {p1Score}
            </div>
            <div className="text-sm font-bold mt-2 uppercase tracking-wider text-white">SCORE ({p1Punches} punches)</div>
          </div>

          <div className="mt-6 slide-up" style={{ animationDelay: "0.2s" }}>
            <p className="text-gray-400 text-sm mb-3">Pass the device to Player 2!</p>
            <button
              onClick={startP2Game}
              className="px-10 py-3.5 rounded-full text-xl font-black text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2 mx-auto"
              style={{ background: "linear-gradient(135deg, #9b59b6, #6c3483)", boxShadow: "0 4px 20px rgba(155, 89, 182, 0.5)" }}
            >
              🎮 Player 2 GO!
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ━━━ 2-PLAYER FINAL RESULT ━━━
  if (screen === "p2_result") {
    const p1Wins = p1Score > p2Score;
    const tie = p1Score === p2Score;
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center px-4 py-6 overflow-y-auto">
        <div className="relative z-10 text-center w-full max-w-xs">
          <h2 className="text-3xl md:text-5xl font-black mb-5 slide-up" style={{ color: "#ffc107", textShadow: "3px 3px 0 #e65100" }}>
            {tie ? "It&apos;s a Tie!" : (p1Wins ? "Player 1 Wins!" : "Player 2 Wins!")}
          </h2>

          <div className="flex gap-3 justify-center mb-5 slide-up" style={{ animationDelay: "0.1s" }}>
            <div className={`share-card p-4 flex-1 ${p1Wins && !tie ? "ring-2 ring-yellow-500" : ""}`}>
              <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#3498db" }}>Player 1</div>
              <div className="text-3xl font-black text-white">{p1Score}</div>
              <div className="text-[10px] text-gray-500">{p1Punches} punches</div>
            </div>
            <div className={`share-card p-4 flex-1 ${!p1Wins && !tie ? "ring-2 ring-yellow-500" : ""}`}>
              <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#9b59b6" }}>Player 2</div>
              <div className="text-3xl font-black text-white">{p2Score}</div>
              <div className="text-[10px] text-gray-500">{p2Punches} punches</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 items-center slide-up" style={{ animationDelay: "0.2s" }}>
            <button onClick={playAgain} className="px-8 py-3 rounded-full text-lg font-black text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2" style={{ background: "linear-gradient(135deg, #e53935, #b71c1c)", boxShadow: "0 4px 20px rgba(229, 57, 53, 0.5)" }}>
              <FiRepeat className="text-lg" /> Rematch
            </button>
            <button onClick={resetGame} className="px-5 py-1.5 rounded-full text-xs font-semibold text-gray-400 hover:text-white transition-colors border border-gray-700 hover:border-gray-500 cursor-pointer flex items-center gap-1.5">
              <FiArrowLeft className="text-xs" /> Change Face
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ━━━ SOLO RESULT SCREEN ━━━
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center px-4 py-6 overflow-y-auto">
      <div className="relative z-10 text-center w-full max-w-xs">
        <h2 className="text-3xl md:text-5xl font-black mb-5 slide-up" style={{ color: "#ffc107", textShadow: "3px 3px 0 #e65100" }}>
          Time&apos;s Up!
        </h2>

        <div className="share-card p-6 mx-auto slide-up" style={{ animationDelay: "0.1s" }}>
          <div className="flex justify-center mb-5">
            <div className="w-24 h-24 rounded-full border-4 border-yellow-500 overflow-hidden" style={{ boxShadow: "0 0 25px rgba(255, 193, 7, 0.4)" }}>
              {isCustomImage && selectedFace ? (
                <img src={selectedFace} alt="Target" className="w-full h-full object-cover" />
              ) : (
                <img src={selectedImage} alt="Target" className="w-full h-full object-cover" />
              )}
            </div>
          </div>

          <div className="text-7xl font-black bounce-in" style={{ color: "#ffc107", textShadow: "0 0 40px rgba(255, 193, 7, 0.5)", lineHeight: 1 }}>
            {score}
          </div>
          <div className="text-sm font-bold mt-3 uppercase tracking-wider text-white">SCORE IN 60 SECONDS</div>
          <div className="text-xs text-gray-500 mt-1">{punches} punches landed</div>
          <div className="w-24 h-px bg-gray-700 mx-auto my-3" />
          <div className="text-gray-500 text-xs">Punch Face</div>
        </div>

        <div className="flex flex-col gap-2.5 items-center mt-6 slide-up" style={{ animationDelay: "0.2s" }}>
          <button onClick={playAgain} className="px-8 py-3 rounded-full text-lg font-black text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2" style={{ background: "linear-gradient(135deg, #e53935, #b71c1c)", boxShadow: "0 4px 20px rgba(229, 57, 53, 0.5)" }}>
            <FiRepeat className="text-lg" /> Play Again
          </button>
          <button onClick={shareResult} className="px-6 py-2.5 rounded-full text-sm font-bold text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2" style={{ background: "linear-gradient(135deg, #1da1f2, #0d8ecf)", boxShadow: "0 4px 15px rgba(29, 161, 242, 0.4)" }}>
            <LuScreenShare className="text-sm" /> Screenshot & Share
          </button>
          <button onClick={resetGame} className="px-5 py-1.5 rounded-full text-xs font-semibold text-gray-400 hover:text-white transition-colors border border-gray-700 hover:border-gray-500 cursor-pointer flex items-center gap-1.5">
            <FiArrowLeft className="text-xs" /> Change Face
          </button>
        </div>

        <p className="text-gray-600 text-[9px] mt-4">Parody game for fun. No real people are harmed.</p>
      </div>
    </div>
  );
}
