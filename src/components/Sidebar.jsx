import { Home, LayoutGrid, Zap, Trophy, Users, Plus, Dices } from "lucide-react";

const ITEMS = [
  { id: "inicio", label: "Inicio", icon: Home },
  { id: "catalogo", label: "Catálogo", icon: LayoutGrid },
  { id: "jugar", label: "¿Qué jugamos?", icon: Zap, action: true },
  { id: "partidas", label: "Partidas", icon: Trophy },
  { id: "grupo", label: "Grupo", icon: Users },
];

export default function Sidebar({ view, onNavigate, onQuickGame, onRegister }) {
  return (
    <nav aria-label="Principal" className="hidden sm:flex fixed left-0 top-0 bottom-0 z-50 w-[76px] flex-col items-center gap-2 py-5 bg-white border-r border-gray-100">
      <button onClick={() => onNavigate("inicio")} className="w-11 h-11 rounded-2xl bg-gray-900 text-white flex items-center justify-center mb-4 cursor-pointer" title="Board Game Hub">
        <Dices size={20} />
      </button>
      {ITEMS.map(({ id, label, icon: Icon, action }) => {
        const active = view === id;
        return (
          <button key={id} onClick={() => (action ? onQuickGame() : onNavigate(id))} title={label} aria-label={label}
            aria-current={active ? "page" : undefined}
            className={`group relative w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              active ? "bg-orange-600 text-white shadow-[0_6px_16px_rgba(234,88,12,0.35)]" : "text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            }`}>
            <Icon size={20} />
            <span className="pointer-events-none absolute left-[60px] whitespace-nowrap rounded-lg bg-gray-900 text-white text-xs font-medium px-2.5 py-1.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
              {label}
            </span>
          </button>
        );
      })}
      <div className="flex-1" />
      <button onClick={onRegister} title="Registrar partida" aria-label="Registrar partida"
        className="w-12 h-12 rounded-full border-2 border-dashed border-orange-400 text-orange-500 flex items-center justify-center hover:bg-orange-50 hover:rotate-90 transition-all duration-300 cursor-pointer">
        <Plus size={20} />
      </button>
    </nav>
  );
}
