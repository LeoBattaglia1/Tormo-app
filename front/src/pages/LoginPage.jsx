import { useState } from "react";
import { Lock, ArrowRight } from "lucide-react";

const PASS_INICIAL = "1234";

export default function LoginPage({ onSuccess }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (password.trim() === PASS_INICIAL) {
      setError("");
      onSuccess();
    } else {
      setError("Contraseña incorrecta");
    }
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-sky-100/70 via-slate-50 to-slate-100 text-slate-900 flex flex-col items-center justify-between px-4 py-6 relative overflow-hidden">
      {/* Brillos decorativos suaves de fondo */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-sky-300/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-72 h-72 rounded-full bg-cyan-300/20 blur-3xl" />

      <div className="h-1" />

      {/* Contenido libre sin tarjeta blanca alrededor */}
      <div className="w-full max-w-md flex flex-col items-center gap-5 relative z-10">
        {/* Logo protagonista bien grande */}
        <div className="w-full relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-sky-500/30 via-cyan-400/30 to-blue-600/30 rounded-3xl blur-md opacity-80" />
          <div className="relative w-full bg-slate-950 rounded-3xl p-3 shadow-xl border border-slate-800/80 overflow-hidden">
            <img
              src="/logo.JPG"
              alt="Juan Tormo - Técnico en Refrigeración"
              className="w-full max-h-60 object-contain rounded-2xl"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        </div>

        <div className="text-center space-y-0.5">
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
            Bienvenido
          </h1>
          <p className="text-xs text-slate-500">Ingresá la clave Juancito</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm flex flex-col gap-3"
        >
          <div className="relative">
            <Lock className="w-4 h-4 text-sky-600 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              inputMode="numeric"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
              className="w-full bg-white/95 backdrop-blur-sm border border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 rounded-2xl py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 font-semibold text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-sky-600 via-cyan-600 to-blue-600 hover:brightness-110 active:scale-[0.98] transition text-white font-bold py-3 rounded-2xl text-sm shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Ingresar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Logo desarrollador un poco más grande con sus colores originales */}
      <footer className="pt-3 flex flex-col items-center relative z-10">
        <img
          src="/logoLB.png"
          alt="LB"
          className="h-12 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      </footer>
    </div>
  );
}
