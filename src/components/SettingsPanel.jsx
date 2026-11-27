import { useState, useEffect } from "react";
import { X, Settings, Copy, Check } from "lucide-react";
import { loadRngDisabled, saveRngDisabled } from "../utils/storage";
import { useGroup } from "@/contexts/GroupContext";
import { useAuth } from "@/contexts/AuthContext";

export { loadRngDisabled };

export default function SettingsPanel({ games, onClose }) {
  const { group, myRole } = useGroup();
  const { signOut } = useAuth();
  const [copied, setCopied] = useState(false);

  const copyInviteLink = () => {
    const url = `${window.location.origin}?join=${group.invite_code}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const baseGames = games.filter((g) => g.tipo === "Juego Base").sort((a, b) => a.nombre.localeCompare(b.nombre));
  const [disabled, setDisabled] = useState(new Set());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadRngDisabled().then((set) => { setDisabled(set); setLoaded(true); });
  }, []);

  const toggle = (id) => {
    const next = new Set(disabled);
    const nowDisabled = !next.has(id);
    if (nowDisabled) next.add(id);
    else next.delete(id);
    setDisabled(next);
    saveRngDisabled(id, nowDisabled);
  };

  const enabledCount = baseGames.length - [...disabled].filter((id) => baseGames.some((g) => g.id === id)).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Settings size={20} className="text-orange-500" /> Configuración RNG
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 shrink-0 space-y-2">
          {group && myRole === "admin" && (
            <div className="flex items-center justify-between bg-orange-50 rounded-xl px-3 py-2">
              <div>
                <p className="text-xs font-medium text-gray-700">{group.name}</p>
                <p className="text-xs text-gray-400 font-mono">{group.invite_code}</p>
              </div>
              <button onClick={copyInviteLink}
                className="flex items-center gap-1.5 text-xs bg-white border border-orange-200 text-orange-600 rounded-lg px-2.5 py-1.5 hover:bg-orange-50 transition-colors">
                {copied ? <><Check size={12} /> Copiado</> : <><Copy size={12} /> Copiar link</>}
              </button>
            </div>
          )}
          <p className="text-xs text-gray-400">
            {loaded ? `${enabledCount} de ${baseGames.length} juegos activos en la ruleta` : "Cargando..."}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-2">
          <div className="space-y-1">
            {baseGames.map((game) => {
              const isEnabled = !disabled.has(game.id);
              return (
                <button
                  key={game.id}
                  onClick={() => toggle(game.id)}
                  className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer text-left"
                >
                  {game.imageUrl ? (
                    <img src={game.imageUrl} alt="" className="w-8 h-10 object-contain rounded shrink-0" />
                  ) : (
                    <div className="w-8 h-10 bg-gray-200 rounded flex items-center justify-center shrink-0 text-gray-400 text-xs">🎲</div>
                  )}
                  <span className={`flex-1 text-sm truncate ${isEnabled ? "text-gray-900" : "text-gray-400 line-through"}`}>
                    {game.nombre}
                  </span>
                  <div
                    className={`w-10 h-6 rounded-full transition-colors relative ${
                      isEnabled ? "bg-orange-500" : "bg-gray-200"
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        isEnabled ? "translate-x-[18px]" : "translate-x-0.5"
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="px-5 pb-4 pt-2 shrink-0 border-t border-gray-100 mt-1">
          <button onClick={signOut}
            className="w-full text-xs text-gray-400 hover:text-gray-600 transition-colors py-1.5 flex items-center justify-center gap-1.5">
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
