import { FileText, Calendar, PlusCircle, Wallet } from "lucide-react";

const ITEMS = [
  { id: "presupuesto", label: "Presupuesto", icon: FileText },
  { id: "turnos", label: "Turnos", icon: Calendar },
  { id: "carga", label: "Carga", icon: PlusCircle },
  { id: "pendientes", label: "Pendientes", icon: Wallet },
];

export default function BottomNav({ activeTab, onSelect }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.05)] z-30 pb-2">
      <div className="max-w-md mx-auto grid grid-cols-4">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`flex flex-col items-center justify-center py-3.5 px-1 gap-1.5 text-xs font-semibold transition cursor-pointer ${
                active ? "text-sky-600" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <div
                className={`px-3.5 py-1 rounded-full transition ${
                  active ? "bg-sky-50 text-sky-600" : "bg-transparent"
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
