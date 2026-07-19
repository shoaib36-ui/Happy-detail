import { useState, useRef, useEffect } from "react";

const ACCESS_CODE = "5555";
const STORAGE_KEY = "dt_unlocked";

export function PasswordGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) === "1";
  });
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  useEffect(() => {
    if (!unlocked) refs[0].current?.focus();
  }, [unlocked]);

  if (unlocked) return <>{children}</>;

  function handleChange(i: number, val: string) {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = digit;
    setDigits(next);
    setError(false);
    if (digit && i < 3) refs[i + 1].current?.focus();
    if (next.every((d) => d !== "") && next.join("").length === 4) {
      tryUnlock(next.join(""));
    }
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      refs[i - 1].current?.focus();
    }
  }

  function tryUnlock(code?: string) {
    const entered = code ?? digits.join("");
    if (entered === ACCESS_CODE) {
      localStorage.setItem(STORAGE_KEY, "1");
      setUnlocked(true);
    } else {
      setError(true);
      setShake(true);
      setDigits(["", "", "", ""]);
      setTimeout(() => {
        setShake(false);
        refs[0].current?.focus();
      }, 600);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0a0f] relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-red-600/5 blur-3xl" />
        <div className="absolute top-2/3 left-1/2 -translate-x-1/2 w-[400px] h-[400px] rounded-full bg-blue-600/5 blur-3xl" />
      </div>

      {/* Card */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-8">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="text-4xl font-black tracking-widest text-red-500 font-mono drop-shadow-[0_0_12px_rgba(239,68,68,0.8)]">D</span>
            <span className="text-2xl font-bold text-gray-500 font-mono">/</span>
            <span className="text-4xl font-black tracking-widest text-blue-400 font-mono drop-shadow-[0_0_12px_rgba(96,165,250,0.8)]">T</span>
          </div>
          <p className="text-xs tracking-[0.3em] text-gray-500 font-mono uppercase">Dragon Tiger Engine</p>
        </div>

        {/* Gate box */}
        <div
          className={`border border-gray-800 bg-gray-900/60 backdrop-blur-sm rounded-2xl p-8 flex flex-col items-center gap-6 w-80 shadow-2xl transition-all ${shake ? "animate-[shake_0.5s_ease-in-out]" : ""}`}
          style={shake ? { animation: "shake 0.5s ease-in-out" } : {}}
        >
          {/* Lock icon */}
          <div className={`w-14 h-14 rounded-full flex items-center justify-center border-2 transition-colors ${error ? "border-red-500 bg-red-500/10" : "border-gray-700 bg-gray-800"}`}>
            <svg className={`w-6 h-6 ${error ? "text-red-500" : "text-gray-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <div className="text-center">
            <p className="text-white font-mono font-semibold tracking-widest text-sm uppercase">Enter Access Code</p>
            {error && <p className="text-red-400 text-xs mt-1 font-mono">Invalid code. Try again.</p>}
          </div>

          {/* 4-digit input */}
          <div className="flex gap-3">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={refs[i]}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className={`w-12 h-14 text-center text-xl font-black font-mono rounded-lg border-2 bg-gray-800 text-white outline-none transition-all focus:scale-105 ${
                  error
                    ? "border-red-500 text-red-400"
                    : d
                    ? "border-red-500/60 text-red-400 shadow-[0_0_8px_rgba(239,68,68,0.3)]"
                    : "border-gray-700 focus:border-gray-500"
                }`}
              />
            ))}
          </div>

          {/* Unlock button */}
          <button
            onClick={() => tryUnlock()}
            disabled={digits.some((d) => d === "")}
            className="w-full py-3 rounded-lg font-mono font-bold tracking-widest text-sm uppercase transition-all disabled:opacity-30 disabled:cursor-not-allowed bg-gradient-to-r from-red-600 to-blue-600 hover:from-red-500 hover:to-blue-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:shadow-[0_0_30px_rgba(239,68,68,0.5)]"
          >
            Unlock Predictor
          </button>
        </div>

        <p className="text-gray-700 text-xs font-mono">For entertainment purposes only</p>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  );
}
