import { useState } from "react";

const ACCESS_CODE = "5555";
const STORAGE_KEY = "dt_unlocked";

export function PasswordGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) === "1";
  });
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  if (unlocked) return <>{children}</>;

  function tryUnlock() {
    if (code === ACCESS_CODE) {
      localStorage.setItem(STORAGE_KEY, "1");
      setUnlocked(true);
    } else {
      setError(true);
      setShake(true);
      setCode("");
      setTimeout(() => setShake(false), 600);
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") tryUnlock();
  }

  return (
    <div className="min-h-screen flex flex-col items-center bg-[#0b0b2e] px-4 py-8 overflow-y-auto">
      {/* Logo + Title */}
      <div className="flex flex-col items-center gap-3 mt-6 mb-6">
        <div className="w-20 h-20 rounded-full bg-[#f5c518] flex items-center justify-center shadow-[0_0_30px_rgba(245,197,24,0.4)]">
          <span className="text-3xl font-black text-[#0b0b2e]">PK</span>
        </div>
        <h1 className="text-3xl font-black italic text-[#f5c518] tracking-widest drop-shadow-[0_0_12px_rgba(245,197,24,0.6)]">
          PAK 555 HACK
        </h1>
        <span className="px-4 py-1 rounded-full bg-[#0d9488] text-white text-xs font-bold tracking-widest uppercase">
          Dragon vs Tiger Predictor
        </span>
      </div>

      {/* Social Buttons */}
      <div className="w-full max-w-sm flex flex-col gap-3 mb-6">
        <a
          href="https://chat.whatsapp.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-3 w-full py-4 rounded-xl bg-[#25d366] hover:bg-[#1ebe5d] text-white font-bold text-sm tracking-widest uppercase transition-all shadow-lg active:scale-95"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          JOIN WHATSAPP GROUP
        </a>

        <a
          href="#"
          className="flex items-center justify-center gap-3 w-full py-4 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-sm tracking-widest uppercase transition-all shadow-lg active:scale-95"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7.5v-3l4 1.5-4 1.5z"/>
          </svg>
          GAME DOWNLOAD
        </a>

        <a
          href="https://youtube.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-3 w-full py-4 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-sm tracking-widest uppercase transition-all shadow-lg active:scale-95"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
          YOUTUBE CHANNEL
        </a>
      </div>

      {/* Predictor Lock Card */}
      <div
        className={`w-full max-w-sm bg-[#13133a] border border-[#2a2a5a] rounded-2xl p-6 flex flex-col items-center gap-5 shadow-2xl ${shake ? "animate-[shake_0.5s_ease-in-out]" : ""}`}
      >
        <h2 className="text-lg font-black tracking-widest text-[#f97316] uppercase flex items-center gap-2">
          ⚡ NEXT PREDICTION
        </h2>

        {/* Lock icon */}
        <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${error ? "bg-red-500/20 border-2 border-red-500" : "bg-red-500/10 border-2 border-red-500/50"}`}>
          <svg className={`w-7 h-7 ${error ? "text-red-500" : "text-red-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>

        <p className="text-white/70 text-sm">Enter Access Code to Unlock</p>

        {error && <p className="text-red-400 text-xs font-bold -mt-2">❌ Wrong code! Try again.</p>}

        <input
          type="number"
          placeholder="0 0 0 0"
          value={code}
          onChange={(e) => { setCode(e.target.value.slice(0, 4)); setError(false); }}
          onKeyDown={handleKey}
          className="w-full py-3 text-center text-2xl font-black tracking-[0.5em] rounded-xl bg-[#0b0b2e] border-2 border-[#2a2a5a] text-white focus:border-[#f5c518] focus:outline-none placeholder:text-gray-600 placeholder:tracking-widest"
          autoFocus
        />

        <button
          onClick={tryUnlock}
          disabled={code.length !== 4}
          className="w-full py-4 rounded-xl font-black text-sm tracking-widest uppercase text-[#0b0b2e] transition-all disabled:opacity-30 disabled:cursor-not-allowed bg-[#f5c518] hover:bg-[#fbbf24] shadow-[0_0_20px_rgba(245,197,24,0.4)] hover:shadow-[0_0_30px_rgba(245,197,24,0.6)] active:scale-95"
        >
          UNLOCK PREDICTOR
        </button>
      </div>

      {/* Footer */}
      <div className="mt-8 text-center">
        <p className="text-gray-600 text-xs">© 2024 PAK 555 HACK. All rights reserved.</p>
        <p className="text-gray-700 text-xs mt-1">For entertainment purposes only.</p>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-10px); }
          40% { transform: translateX(10px); }
          60% { transform: translateX(-7px); }
          80% { transform: translateX(7px); }
        }
        input[type=number]::-webkit-outer-spin-button,
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
      `}</style>
    </div>
  );
}
