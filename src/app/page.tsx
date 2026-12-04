"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { FiCamera, FiShare2, FiRepeat, FiArrowLeft } from "react-icons/fi";
import { GiBoxingGlove, GiPunchBlast } from "react-icons/gi";
import { IoTimerOutline } from "react-icons/io5";
import { MdOutlineSportsKabaddi } from "react-icons/md";

const DEFAULT_FACES = [
  { id: "face1", name: "Balen", image: "/images/balen.jpg", color: "#e74c3c" },
  { id: "face2", name: "Gagan", image: "/images/gagan.jpg", color: "#9b59b6" },
  { id: "face3", name: "Gyanendra", image: "/images/gyanendra.jpg", color: "#f39c12" },
  { id: "face4", name: "Harka", image: "/images/harka.jpg", color: "#3498db" },
  { id: "face5", name: "KP Oli", image: "/images/kpoli.jpg", color: "#1abc9c" },
  { id: "face6", name: "Prachanda", image: "/images/prachandra.jpg", color: "#e67e22" },
  { id: "face7", name: "Rabi", image: "/images/rabi.webp", color: "#c0392b" },
];

type GameScreen = "select" | "playing" | "result";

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
}

interface StarParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export default function Home() {
  const [screen, setScreen] = useState<GameScreen>("select");
  const [selectedFace, setSelectedFace] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState("Target");
  const [selectedImage, setSelectedImage] = useState("/images/balen.jpg");
  const [isCustomImage, setIsCustomImage] = useState(false);

  const [punches, setPunches] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [combo, setCombo] = useState(0);

  const [faces, setFaces] = useState<FaceBubble[]>([]);
  const [hitEffects, setHitEffects] = useState<HitEffect[]>([]);
  const [stars, setStars] = useState<StarParticle[]>([]);
  const [glove, setGlove] = useState<{ x: number; y: number; show: boolean }>({
    x: 0, y: 0, show: false,
  });
  const [shaking, setShaking] = useState(false);
  const [flashRed, setFlashRed] = useState(false);
  const [comboText, setComboText] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const spawnRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<number | null>(null);
  const lastPunchTime = useRef(0);
  const idRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shareCanvasRef = useRef<HTMLCanvasElement>(null);
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const comboRef = useRef(0);
  const punchesRef = useRef(0);
  const facesStateRef = useRef<FaceBubble[]>([]);

  facesStateRef.current = faces;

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
    setTimeLeft(60);
    setCombo(0);
    comboRef.current = 0;
    setFaces([]);
    setHitEffects([]);
    setStars([]);
    setScreen("playing");
    lastPunchTime.current = performance.now();
  }, []);

  useEffect(() => {
    if (screen !== "playing") return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          if (spawnRef.current) clearInterval(spawnRef.current);
          if (animRef.current) cancelAnimationFrame(animRef.current);
          setScreen("result");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [screen]);

  useEffect(() => {
    if (screen !== "playing") return;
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
    if (screen !== "playing") return;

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
            const elapsed = (now - f.spawnTime) / 16;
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

  const getFacePosition = useCallback((f: FaceBubble) => {
    const now = performance.now();
    const elapsed = (now - f.spawnTime) / 16;
    const x = f.startX + f.vx * elapsed;
    const y = f.startY + f.vy * elapsed + 0.5 * f.gravity * elapsed * elapsed;
    return { x, y };
  }, []);

  const handlePunchFace = useCallback(
    (faceId: number, clientX: number, clientY: number) => {
      const now = performance.now();
      const timeSince = now - lastPunchTime.current;
      lastPunchTime.current = now;

      const newCombo = timeSince < 800 ? comboRef.current + 1 : 1;
      comboRef.current = newCombo;
      setCombo(newCombo);
      punchesRef.current += 1;
      setPunches(punchesRef.current);

      setFaces((prev) =>
        prev.map((f) => (f.id === faceId ? { ...f, punched: true, punchedAt: now } : f))
      );

      setGlove({ x: clientX, y: clientY, show: true });
      setTimeout(() => setGlove((g) => ({ ...g, show: false })), 300);

      const hitTexts = ["BONK!", "POW!", "BAM!", "WHAM!", "SMACK!"];
      const comboMult = newCombo >= 5 ? ` x${Math.floor(newCombo / 5) + 1}` : "";
      const hitId = ++idRef.current;
      setHitEffects((prev) => [
        ...prev,
        { id: hitId, x: clientX, y: clientY - 35, text: hitTexts[Math.floor(Math.random() * hitTexts.length)] + comboMult },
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
    []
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
  };

  const playAgain = () => {
    setFaces([]);
    setHitEffects([]);
    setStars([]);
    startGame();
  };

  const shareResult = async () => {
    const canvas = shareCanvasRef.current;
    let blob: Blob | null = null;

    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        canvas.width = 600;
        canvas.height = 600;
        const bgGrad = ctx.createLinearGradient(0, 0, 0, 600);
        bgGrad.addColorStop(0, "#141e30");
        bgGrad.addColorStop(1, "#0f1729");
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        ctx.roundRect(0, 0, 600, 600, 20);
        ctx.fill();
        ctx.strokeStyle = "#1e2d4a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(1, 1, 598, 598, 20);
        ctx.stroke();

        ctx.fillStyle = "#1e2d4a";
        ctx.beginPath();
        ctx.arc(300, 170, 80, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffc107";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(300, 170, 82, 0, Math.PI * 2);
        ctx.stroke();

        {
          const imgSrc = isCustomImage && selectedFace ? selectedFace : selectedImage;
          try {
            const img = await loadImage(imgSrc);
            ctx.save();
            ctx.beginPath();
            ctx.arc(300, 170, 80, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(img, 220, 90, 160, 160);
            ctx.restore();
          } catch {
            ctx.font = "70px Arial";
            ctx.textAlign = "center";
            ctx.fillStyle = "#fff";
            ctx.fillText("👊", 300, 195);
          }
        }

        ctx.fillStyle = "#ffc107";
        ctx.font = "bold 140px Arial";
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(255, 193, 7, 0.4)";
        ctx.shadowBlur = 30;
        ctx.fillText(String(punches), 300, 380);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px Arial";
        ctx.fillText("PUNCHES IN 60 SECONDS", 300, 420);
        ctx.strokeStyle = "#1e2d4a";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(100, 460);
        ctx.lineTo(500, 460);
        ctx.stroke();
        ctx.fillStyle = "#cccccc";
        ctx.font = "16px Arial";
        ctx.fillText(`Target: ${selectedName}`, 300, 490);
        ctx.fillStyle = "#8899aa";
        ctx.font = "14px Arial";
        ctx.fillText("Punch Face", 300, 540);

        blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
      }
    }

    const text = `I landed ${punches} punches on "${selectedName}" in 60 seconds! 👊💥\nCan you beat my score?`;
    if (blob && navigator.share && navigator.canShare?.({ files: [new File([blob], "punch-score.png", { type: "image/png" })] })) {
      try {
        await navigator.share({ title: "Punch Face Score", text, files: [new File([blob], "punch-score.png", { type: "image/png" })] });
        return;
      } catch { /* fall through */ }
    }
    if (navigator.share) {
      try { await navigator.share({ title: "Punch Face Score", text }); return; } catch { /* fall through */ }
    }
    await navigator.clipboard.writeText(text);
    alert("Score copied to clipboard!");
  };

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
              Quick hits in a row build a combo.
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
                  onClick={startGame}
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
            {DEFAULT_FACES.map((face) => (
              <button
                key={face.id}
                onClick={() => selectDefault(face)}
                className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer backdrop-blur-sm ${
                  selectedFace === face.id && !isCustomImage
                    ? "ring-2 ring-yellow-500 bg-gray-800/70"
                    : "bg-gray-800/40 hover:bg-gray-800/60"
                }`}
              >
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-gray-600">
                  <img src={face.image} alt={face.name} className="w-full h-full object-cover" />
                </div>
                <span className="text-[9px] text-gray-400 font-medium">{face.name}</span>
              </button>
            ))}
          </div>

          {selectedFace && !isCustomImage && (
            <div className="bounce-in">
              <button
                onClick={startGame}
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

  // ━━━ PLAYING SCREEN ━━━
  if (screen === "playing") {
    const timerPercent = (timeLeft / 60) * 100;
    const timerColor = timeLeft <= 10 ? "#ff4444" : timeLeft <= 20 ? "#ff9900" : "#ffc107";
    const now = performance.now();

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

        {/* HUD */}
        <div className="relative z-20 flex items-center justify-between px-3 pt-2">
          <div className="px-3 py-1.5 rounded-lg border-2" style={{ borderColor: "#ffc107", background: "rgba(13, 21, 38, 0.95)" }}>
            <div className="text-[8px] font-bold uppercase tracking-widest flex items-center gap-1" style={{ color: "#ffc107" }}>
              <MdOutlineSportsKabaddi className="text-xs" /> Punches
            </div>
            <div className="text-2xl font-black text-white text-center leading-tight">{punches}</div>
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
                    borderColor: "#ffc107",
                    boxShadow: "0 4px 20px rgba(255,193,7,0.35), 0 0 8px rgba(255,193,7,0.2), inset 0 0 15px rgba(0,0,0,0.3)",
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
              <span className="text-7xl" style={{ filter: "drop-shadow(4px 4px 6px rgba(0,0,0,0.7))" }}>🥊</span>
            </div>
          )}

          {hitEffects.map((h) => (
            <div key={h.id} className="fixed hit-pop z-40" style={{ left: h.x - 45, top: h.y - 20 }}>
              <span className="text-xl md:text-2xl font-black whitespace-nowrap" style={{ color: "#ffc107", textShadow: "2px 2px 0 #e65100, 0 0 12px rgba(255,193,7,0.5)", WebkitTextStroke: "0.5px #e65100" }}>
                {h.text}
              </span>
            </div>
          ))}

          {stars.map((s) => (
            <div key={s.id} className="fixed star-particle z-30 pointer-events-none" style={{ left: s.x, top: s.y, transform: `translate(${s.dx}px, ${s.dy}px)` }}>
              <span className="text-sm">⭐</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ━━━ RESULT SCREEN ━━━
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center px-4 py-6 overflow-y-auto">
      <canvas ref={shareCanvasRef} className="hidden" />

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
            {punches}
          </div>
          <div className="text-sm font-bold mt-3 uppercase tracking-wider text-white">PUNCHES IN 60 SECONDS</div>
          <div className="w-24 h-px bg-gray-700 mx-auto my-3" />
          <div className="text-gray-500 text-xs">Punch Face</div>
        </div>

        <div className="flex flex-col gap-2.5 items-center mt-6 slide-up" style={{ animationDelay: "0.2s" }}>
          <button onClick={playAgain} className="px-8 py-3 rounded-full text-lg font-black text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2" style={{ background: "linear-gradient(135deg, #e53935, #b71c1c)", boxShadow: "0 4px 20px rgba(229, 57, 53, 0.5)" }}>
            <FiRepeat className="text-lg" /> Play Again
          </button>
          <button onClick={shareResult} className="px-6 py-2.5 rounded-full text-sm font-bold text-white hover:scale-105 active:scale-95 cursor-pointer transition-transform flex items-center gap-2" style={{ background: "linear-gradient(135deg, #1da1f2, #0d8ecf)", boxShadow: "0 4px 15px rgba(29, 161, 242, 0.4)" }}>
            <FiShare2 className="text-sm" /> Share Score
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
