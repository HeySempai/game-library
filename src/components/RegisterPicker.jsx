import { useMemo, useState } from "react";
import { X, Search } from "lucide-react";

// Elegir el juego antes de registrar una partida (desde la barra lateral o el header).
export default function RegisterPicker({ games, gameStats, onPick, onClose }) {
  const [q, setQ] = useState("");
  const base = useMemo(() => {
    const list = games.filter((g) => g.tipo === "Juego Base");
    const filtered = q ? list.filter((g) => g.nombre.toLowerCase().includes(q.toLowerCase())) : list;
    // Los más jugados primero
    return filtered.sort((a, b) => (gameStats[b.id]?.playCount || 0) - (gameStats[a.id]?.playCount || 0));
  }, [games, gameStats, q]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 p-5 border-b border-gray-100">
          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-900">Registrar partida</h2>
            <p className="text-sm text-gray-400">¿Qué jugaron?</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer" aria-label="Cerrar"><X size={20} /></button>
        </div>
        <div className="px-5 pt-4">
          <label className="relative block">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar juego"
              className="w-full bg-gray-100 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:ring-2 focus:ring-orange-300 focus:outline-none" />
          </label>
        </div>
        <div className="p-5 overflow-y-auto grid grid-cols-3 sm:grid-cols-5 gap-3">
          {base.map((g) => (
            <button key={g.id} onClick={() => onPick(g)}
              className="group flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-orange-50 transition-colors cursor-pointer">
              <div className="h-24 w-full flex items-center justify-center">
                {g.imageUrl
                  ? <img src={g.imageUrl} alt="" className="max-h-full max-w-full object-contain drop-shadow-[3px_5px_5px_rgba(0,0,0,0.25)] group-hover:-translate-y-1 transition-transform" />
                  : <span className="text-xs text-gray-300">Sin portada</span>}
              </div>
              <span className="text-xs font-medium text-gray-700 text-center leading-tight line-clamp-2">{g.nombre}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
