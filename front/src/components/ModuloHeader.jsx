// ModuloHeader.jsx
import { LogOut } from "lucide-react";

export default function ModuloHeader({
  titulo,
  onSalir,
  onClickBoton,
  textoBoton = "Salir",
  colorTitulo = "text-sky-700",
}) {
  const manejarAccion = onClickBoton || onSalir;

  return (
    <header className="fixed top-0 left-0 right-0 bg-slate-100/95 backdrop-blur-md border-b border-slate-300/80 z-30">
      <div className="max-w-md mx-auto flex items-center justify-between gap-3 px-4 py-3">
        <h1
          className={`text-xl sm:text-2xl font-black tracking-tight leading-none truncate ${colorTitulo}`}
        >
          {titulo}
        </h1>

        <button
          type="button"
          onClick={manejarAccion}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 active:scale-[0.98] border border-slate-300 text-xs font-bold text-slate-700 shadow-2xs transition shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-rose-600" />
          <span>{textoBoton}</span>
        </button>
      </div>
    </header>
  );
}
