import { useState, useEffect } from "react";
import { X, Cake, MapPin, Star, Gamepad2, Trophy, List, LayoutGrid, RefreshCw, Plus, Search, Trash2 } from "lucide-react";
import { loadGameSessions, loadSessionParticipants, loadOwnerTitles, saveOwnerTitle } from "../utils/storage";

const RANDOM_TITLES = [
  "El Estratega Silencioso", "El Soñador Impulsivo", "El Táctico Implacable",
  "El Explorador Nocturno", "El Retador Intrépido", "El Coleccionista Nato",
  "El Destructor de Mesas", "El Rey del Bluff", "El Eterno Segundo",
  "El Campeón Inesperado", "El Saboteador Profesional", "El Diplomático Traidor",
  "El Maestro del Caos", "El Arquitecto del Dolor", "El Señor de los Dados",
  "El Último en Pie", "El Acumulador Silencioso", "El Franco Tirador",
  "El Negociador Despiadado", "El Constructor Paciente", "El Pirata del Tablero",
  "El Guardián del Turno", "El Genio Incomprendido", "El Terror de la Mesa",
  "El Sobreviviente Eterno", "El Oráculo del RNG", "El Mercader Astuto",
  "El Verdugo Sonriente", "El Fantasma del Leaderboard", "El Devorador de Reglas",
  "El Lobo Solitario", "El Aliado Temporal", "El Provocador Nato",
  "El Vikingo de Cartón", "El Hechicero del Meeple", "El Barón del VP",
];

function getDefaultTitles(ownersData) {
  const map = {};
  ownersData.forEach((o) => { map[o.id] = o.titulo; });
  return map;
}

function getRandomTitle(currentTitle) {
  const filtered = RANDOM_TITLES.filter((t) => t !== currentTitle);
  return filtered[Math.floor(Math.random() * filtered.length)];
}

export default function OwnersPanel({ initialOwner = null, ownersData, games, victories, players, onClose, onAddGame, onRemoveOwnerFromGame }) {
  const [selectedOwner, setSelectedOwner] = useState(initialOwner);
  const [collectionView, setCollectionView] = useState("list");
  const [activeTab, setActiveTab] = useState("games");
  const [titles, setTitles] = useState(() => getDefaultTitles(ownersData));
  const [showAddGame, setShowAddGame] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [winsByPlayer, setWinsByPlayer] = useState({});
  const [winDetails, setWinDetails] = useState([]);

  // Load wins and titles from Supabase
  useEffect(() => {
    (async () => {
      const sessions = await loadGameSessions();
      if (sessions.length) {
        const officialSessions = sessions.filter((s) => s.is_official !== false);
        const officialIds = officialSessions.map((s) => s.id);
        if (officialIds.length) {
          const participantsMap = await loadSessionParticipants(officialIds);
          const wins = {};
          const details = [];
          officialSessions.forEach((s) => {
            const parts = participantsMap[s.id] || [];
            parts.forEach((p) => {
              if (p.is_winner) {
                wins[p.player_name] = (wins[p.player_name] || 0) + 1;
                details.push({ playerName: p.player_name, gameId: s.game_id, date: s.date, score: p.score });
              }
            });
          });
          setWinsByPlayer(wins);
          setWinDetails(details);
        }
      }
      const dbTitles = await loadOwnerTitles();
      if (Object.keys(dbTitles).length > 0) {
        setTitles((prev) => ({ ...prev, ...dbTitles }));
      }
    })();
  }, []);

  const getOwnerStats = (ownerName) => {
    const ownedGames = games.filter((g) => g.tipo === "Juego Base" && g.owners.includes(ownerName));
    const wins = winsByPlayer[ownerName] || 0;
    return { gameCount: ownedGames.length, wins };
  };

  const refreshTitle = (ownerId) => {
    const newTitle = getRandomTitle(titles[ownerId]);
    setTitles((prev) => ({ ...prev, [ownerId]: newTitle }));
    saveOwnerTitle(ownerId, newTitle);
  };

  const owner = selectedOwner ? ownersData.find((o) => o.id === selectedOwner) : null;
  const ownerGames = owner ? games.filter((g) => g.tipo === "Juego Base" && g.owners.includes(owner.nombre)) : [];

  const handleAddExistingGame = (gameId) => {
    const game = games.find((g) => g.id === gameId);
    if (game && owner && !game.owners.includes(owner.nombre)) {
      onAddGame({ ...game, owners: [...game.owners, owner.nombre] }, "update");
    }
  };

  const handleRemoveGame = (gameId) => {
    if (owner) {
      onRemoveOwnerFromGame(gameId, owner.nombre);
    }
  };

  const availableGames = owner
    ? games.filter((g) => g.tipo === "Juego Base" && !g.owners.includes(owner.nombre))
    : [];

  const filteredAvailable = availableGames.filter((g) =>
    g.nombre.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Gamepad2 size={20} className="text-orange-500" />
            {owner ? owner.nombre : "Owners"}
          </h2>
          <div className="flex gap-2">
            {owner && (
              <button onClick={() => { setSelectedOwner(null); setShowAddGame(false); setSearchQuery(""); }} className="text-sm text-gray-400 hover:text-gray-600 px-2 py-1 cursor-pointer">Volver</button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer"><X size={20} /></button>
          </div>
        </div>

        {!owner ? (
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
            {ownersData.map((o) => {
              const stats = getOwnerStats(o.nombre);
              return (
                <button key={o.id} onClick={() => setSelectedOwner(o.id)}
                  className="bg-gray-50 rounded-xl p-5 hover:bg-gray-100 transition-all text-center cursor-pointer group border border-gray-100 hover:border-orange-200">
                  <img src={o.avatar} alt={o.nombre}
                    className="w-24 h-24 rounded-full mx-auto mb-3 object-cover border-2 border-gray-100 group-hover:border-orange-300 transition-colors shadow-sm"
                    onError={(e) => { e.target.style.display = "none"; }} />
                  <p className="font-semibold text-gray-900 text-sm">{o.nombre}</p>
                  {titles[o.id] && <p className="text-xs italic text-orange-400 mt-0.5">{titles[o.id]}</p>}
                  <div className="flex items-center justify-center gap-3 mt-2 text-xs text-gray-400">
                    <span className="flex items-center gap-1"><Gamepad2 size={12} />{stats.gameCount}</span>
                    <span className="flex items-center gap-1"><Trophy size={12} />{stats.wins}</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : showAddGame ? (
          <div className="p-5">
            <h3 className="text-sm font-bold text-gray-900 mb-3">Añadir juego a {owner.nombre}</h3>

            {/* Search bar */}
            <div className="relative mb-3">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar juego..."
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 focus:border-orange-400 focus:outline-none"
              />
            </div>

            {filteredAvailable.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto mb-4">
                {filteredAvailable.map((g) => (
                  <button key={g.id} onClick={() => handleAddExistingGame(g.id)}
                    className="flex items-center gap-2 bg-gray-50 rounded-lg px-2.5 py-2 hover:bg-orange-50 hover:border-orange-200 border border-transparent transition-colors cursor-pointer text-left">
                    {g.imageUrl ? (
                      <img src={g.imageUrl} alt={g.nombre} className="w-7 h-9 rounded object-contain shrink-0" />
                    ) : (
                      <div className="w-7 h-9 rounded bg-gray-200 flex items-center justify-center shrink-0 text-xs">🎲</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900 truncate">{g.nombre}</p>
                      <p className="text-[10px] text-gray-400">{g.jugadoresDisplay} · {g.duracion}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-300 text-center py-6 mb-4">No hay juegos disponibles</p>
            )}

            <div className="border-t border-gray-100 pt-3">
              <button
                onClick={() => onAddGame(null, "new", owner.nombre)}
                className="w-full py-2.5 rounded-xl font-semibold text-sm bg-orange-500 hover:bg-orange-600 text-white transition-colors cursor-pointer"
              >
                + Crear juego nuevo
              </button>
            </div>

            <button onClick={() => { setShowAddGame(false); setSearchQuery(""); }} className="w-full mt-2 py-2 text-sm text-gray-400 hover:text-gray-600 cursor-pointer">
              Cancelar
            </button>
          </div>
        ) : (
          <div className="p-5">
            <div className="flex items-start gap-5 mb-6">
              <img src={owner.avatar} alt={owner.nombre}
                className="w-24 h-24 rounded-full object-cover border-2 border-orange-200 shrink-0 shadow-sm"
                onError={(e) => { e.target.style.display = "none"; }} />
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900">{owner.nombre}</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {titles[owner.id] && <p className="text-sm italic text-orange-400">{titles[owner.id]}</p>}
                  <button
                    onClick={() => refreshTitle(owner.id)}
                    className="p-1 rounded-md hover:bg-orange-50 text-orange-300 hover:text-orange-500 transition-colors cursor-pointer"
                    title="Generar título aleatorio"
                  >
                    <RefreshCw size={12} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Cake size={14} className="text-orange-400" /><span>{owner.cumpleanos}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Star size={14} className="text-orange-400" /><span>{owner.signo}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <MapPin size={14} className="text-orange-400" /><span>{owner.ubicacion}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <button onClick={() => setActiveTab("games")}
                className={`rounded-xl p-3 text-center cursor-pointer transition-colors border-2 ${
                  activeTab === "games" ? "border-orange-400 bg-orange-50" : "border-transparent bg-gray-50 hover:bg-gray-100"
                }`}>
                <p className="text-2xl font-bold text-orange-500">{ownerGames.length}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide">Juegos</p>
              </button>
              <button onClick={() => setActiveTab("wins")}
                className={`rounded-xl p-3 text-center cursor-pointer transition-colors border-2 ${
                  activeTab === "wins" ? "border-amber-400 bg-amber-50" : "border-transparent bg-gray-50 hover:bg-gray-100"
                }`}>
                <p className="text-2xl font-bold text-amber-500">{winsByPlayer[owner.nombre] || 0}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide">Victorias</p>
              </button>
            </div>

            {activeTab === "wins" ? (() => {
              const ownerWins = winDetails.filter((w) => w.playerName === owner.nombre);
              // Group by game
              const byGame = {};
              ownerWins.forEach((w) => {
                if (!byGame[w.gameId]) byGame[w.gameId] = [];
                byGame[w.gameId].push(w);
              });
              const gameEntries = Object.entries(byGame).sort((a, b) => b[1].length - a[1].length);
              return (
                <div>
                  <h4 className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-3">Victorias por juego</h4>
                  {gameEntries.length === 0 ? (
                    <p className="text-sm text-gray-300 text-center py-8">Sin victorias registradas</p>
                  ) : (
                    <div className="space-y-1.5">
                      {gameEntries.map(([gameId, wins]) => {
                        const g = games.find((x) => x.id === gameId);
                        return (
                          <div key={gameId} className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2">
                            {g?.imageUrl ? (
                              <img src={g.imageUrl} alt={g?.nombre} className="w-8 h-10 rounded object-contain shrink-0" />
                            ) : (
                              <div className="w-8 h-10 rounded bg-gray-200 flex items-center justify-center shrink-0 text-xs">🎲</div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">{g?.nombre || gameId}</p>
                              <p className="text-xs text-gray-400">
                                {wins.map((w) => w.date).sort().reverse().slice(0, 3).join(", ")}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 bg-amber-100 text-amber-600 px-2.5 py-1 rounded-full">
                              <Trophy size={12} />
                              <span className="text-sm font-bold">{wins.length}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })() : <>

            <button
              onClick={() => setShowAddGame(true)}
              className="w-full mb-4 py-2.5 rounded-xl font-semibold text-sm bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus size={16} /> Añadir juego
            </button>

            <div className="flex items-center justify-between mb-3">
              <h4 className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Colección ({ownerGames.length})</h4>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCollectionView("list")}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${collectionView === "list" ? "bg-orange-500 text-white" : "text-gray-400 hover:bg-gray-100"}`}
                >
                  <List size={14} />
                </button>
                <button
                  onClick={() => setCollectionView("grid")}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${collectionView === "grid" ? "bg-orange-500 text-white" : "text-gray-400 hover:bg-gray-100"}`}
                >
                  <LayoutGrid size={14} />
                </button>
              </div>
            </div>

            {collectionView === "list" ? (
              <div className="space-y-1.5">
                {ownerGames.map((g) => (
                  <div key={g.id} className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2 group">
                    {g.imageUrl ? (
                      <img src={g.imageUrl} alt={g.nombre} className="w-8 h-10 rounded object-contain shrink-0" />
                    ) : (
                      <div className="w-8 h-10 rounded bg-gray-200 flex items-center justify-center shrink-0 text-xs">🎲</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{g.nombre}</p>
                      <p className="text-xs text-gray-400">{g.jugadoresDisplay} · {g.duracion}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveGame(g.id)}
                      className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                      title="Quitar de mi colección"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {ownerGames.map((g) => (
                  <div key={g.id} className="flex flex-col items-center text-center group relative">
                    <button
                      onClick={() => handleRemoveGame(g.id)}
                      className="absolute -top-1 -right-1 z-10 p-1 rounded-full bg-white shadow-md text-gray-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                      title="Quitar de mi colección"
                    >
                      <Trash2 size={12} />
                    </button>
                    {g.imageUrl ? (
                      <img
                        src={g.imageUrl}
                        alt={g.nombre}
                        className="w-full aspect-square object-contain"
                        style={{ filter: "drop-shadow(3px 4px 4px rgba(0,0,0,0.2))" }}
                      />
                    ) : (
                      <div className="w-full aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
                        <span className="text-3xl opacity-20">🎲</span>
                      </div>
                    )}
                    <p className="text-xs font-medium text-gray-900 mt-1.5 truncate w-full">{g.nombre}</p>
                  </div>
                ))}
              </div>
            )}
            </>}
          </div>
        )}
      </div>
    </div>
  );
}
