import { useMemo } from "react";
import { Zap, Route, Dices, Trophy, History, ChevronRight } from "lucide-react";
import PlayerAvatar from "../components/PlayerAvatar";
import { formatShortDate } from "../hooks/useSessionStats";

const MEDALS = ["#f59e0b", "#94a3b8", "#c2774a", "#d1d5db", "#d1d5db"];

export default function HomeView({ games, stats, gameStats, myName, onQuickGame, onMarathon, onDice, onOpenGame, onNavigate }) {
  const gameById = useMemo(() => Object.fromEntries(games.map((g) => [g.id, g])), [games]);

  // Sugerencia: el juego base más olvidado entre los que ya han jugado
  const suggestion = useMemo(() => {
    const played = games.filter((g) => g.tipo === "Juego Base" && gameStats[g.id]?.playCount > 0 && g.imageUrl);
    return played.sort((a, b) => (gameStats[b.id]?.daysSince ?? 0) - (gameStats[a.id]?.daysSince ?? 0))[0];
  }, [games, gameStats]);
  const heroCovers = useMemo(() => {
    const top = stats.gameLeaders.map((g) => gameById[g.gameId]).filter((g) => g?.imageUrl && g.id !== suggestion?.id).slice(0, 2);
    return [top[0], suggestion, top[1]].filter(Boolean);
  }, [stats.gameLeaders, gameById, suggestion]);

  const top5 = stats.officialRanking.slice(0, 5);
  const recent = stats.sessions.slice(0, 6);
  const myRank = stats.officialRanking.findIndex((r) => r.name === myName);
  const me = stats.officialRanking[myRank];
  const myGames = games.filter((g) => g.owners?.includes(myName) && g.tipo === "Juego Base").length;
  const myBest = useMemo(() => {
    let best = null;
    stats.gameLeaders.forEach((g) => { const c = g.winners[myName] || 0; if (c > (best?.c || 0)) best = { id: g.gameId, c }; });
    return best;
  }, [stats.gameLeaders, myName]);

  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl px-8 py-7 bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 text-white flex items-center gap-6 min-h-[230px]">
        <div className="flex-1 min-w-0 relative z-10">
          {suggestion && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/20">
              <History size={13} /> {suggestion.nombre} no se juega desde hace {gameStats[suggestion.id]?.daysSince} días
            </span>
          )}
          <h1 className="mt-3 mb-1.5 text-4xl font-bold tracking-tight">¿Qué jugamos hoy?</h1>
          <p className="mb-5 text-white/85 max-w-md">
            {suggestion ? <>Sugerencia de la noche: <button onClick={() => onOpenGame(suggestion)} className="font-semibold text-white underline-offset-4 hover:underline cursor-pointer">{suggestion.nombre}</button>.</> : "Deja que la ruleta decida."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={onQuickGame} className="h-11 px-4 rounded-full bg-white text-orange-700 text-sm font-bold flex items-center gap-2 hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer"><Zap size={16} />Ruleta rápida</button>
            <button onClick={onMarathon} className="h-11 px-4 rounded-full bg-white/20 hover:bg-white/30 text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"><Route size={16} />Armar maratón</button>
            <button onClick={onDice} className="h-11 px-4 rounded-full bg-white/20 hover:bg-white/30 text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"><Dices size={16} />Dados</button>
          </div>
        </div>
        <div className="hidden md:block relative w-[360px] h-[200px] shrink-0" aria-hidden="true">
          {heroCovers.map((g, i) => (
            <img key={g.id} src={g.imageUrl} alt=""
              className="absolute object-contain drop-shadow-[6px_10px_12px_rgba(0,0,0,0.35)] transition-transform duration-500 hover:-translate-y-2"
              style={i === 1
                ? { height: 190, right: 95, top: 0, transform: "rotate(-2deg)", zIndex: 2 }
                : { height: 135, right: i === 0 ? 210 : 10, top: 40, transform: `rotate(${i === 0 ? -10 : 9}deg)` }} />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          {/* Top del grupo */}
          <section className="bg-gray-50 rounded-3xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">Top del grupo</h2>
              <button onClick={() => onNavigate("partidas")} className="text-sm text-gray-400 hover:text-orange-600 cursor-pointer flex items-center gap-0.5">Ver ranking <ChevronRight size={14} /></button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {top5.map((p, i) => (
                <button key={p.name} onClick={() => onNavigate("grupo")}
                  className="bg-white rounded-2xl px-3 py-4 flex flex-col items-center gap-2 hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer">
                  <span className="relative">
                    <PlayerAvatar name={p.name} size={60} className="border-[3px]" ring="" />
                    <span className="absolute inset-0 rounded-full" style={{ boxShadow: `0 0 0 3px ${MEDALS[i]}` }} />
                    <span className="absolute left-1/2 -bottom-2 -translate-x-1/2 min-w-6 h-6 px-1.5 rounded-full text-white text-xs font-extrabold flex items-center justify-center border-2 border-white" style={{ background: MEDALS[i] === "#d1d5db" ? "#9ca3af" : MEDALS[i] }}>{i + 1}</span>
                  </span>
                  <span className="mt-1.5 text-sm font-bold text-gray-900">{p.name.split(" ")[0]}</span>
                  <span className="text-xs text-gray-500"><b className="text-gray-900 text-[15px]">{p.wins}</b> victorias · {p.played} jugadas</span>
                </button>
              ))}
            </div>
          </section>

          {/* Últimas partidas */}
          <section className="bg-gray-50 rounded-3xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">Últimas partidas</h2>
              <button onClick={() => onNavigate("partidas")} className="text-sm text-gray-400 hover:text-orange-600 cursor-pointer flex items-center gap-0.5">Ver historial <ChevronRight size={14} /></button>
            </div>
            <div className="space-y-2">
              {recent.map((s) => {
                const g = gameById[s.game_id];
                const winners = s.participants.filter((p) => p.is_winner);
                return (
                  <button key={s.id} onClick={() => g && onOpenGame(g)}
                    className="w-full grid grid-cols-[56px_48px_minmax(0,1fr)_auto_auto] items-center gap-3 bg-white rounded-2xl px-3 py-2 text-left hover:shadow-sm transition-shadow cursor-pointer">
                    <span className="text-xs font-semibold text-gray-400">{formatShortDate(s.date)}</span>
                    <span className="h-11 flex items-center justify-center">{g?.imageUrl && <img src={g.imageUrl} alt="" className="max-h-11 max-w-11 object-contain drop-shadow-[2px_3px_3px_rgba(0,0,0,0.25)]" />}</span>
                    <span className="text-sm font-semibold text-gray-900 truncate">{g?.nombre || s.game_id}</span>
                    <span className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-amber-600"><Trophy size={13} />{winners.map((w) => w.player_name.split(" ")[0]).join(" y ") || "—"}</span>
                    <span className="flex -space-x-2">{s.participants.slice(0, 6).map((p) => <PlayerAvatar key={p.id} name={p.player_name} size={24} className="border-2 border-white" />)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Tu estadística */}
        <section className="bg-gray-50 rounded-3xl p-5">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Tu estadística</h2>
          {me ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white rounded-2xl p-3.5"><b className="block text-3xl font-bold text-amber-600">{me.wins}</b><span className="text-xs text-gray-500">victorias oficiales</span></div>
                <div className="bg-white rounded-2xl p-3.5"><b className="block text-3xl font-bold text-gray-900">{myRank + 1}°</b><span className="text-xs text-gray-500">en el ranking</span></div>
                <div className="bg-white rounded-2xl p-3.5"><b className="block text-3xl font-bold text-gray-900">{me.played}</b><span className="text-xs text-gray-500">partidas oficiales</span></div>
                <div className="bg-white rounded-2xl p-3.5"><b className="block text-3xl font-bold text-gray-900">{myGames}</b><span className="text-xs text-gray-500">juegos en tu colección</span></div>
              </div>
              {myBest && <p className="mt-3 text-xs text-gray-500">Donde más ganas: <b className="text-gray-900">{gameById[myBest.id]?.nombre || myBest.id}</b> ({myBest.c})</p>}
            </>
          ) : (
            <p className="text-sm text-gray-500">Aún no tienes partidas oficiales. ¡Registra la primera!</p>
          )}
        </section>
      </div>
    </div>
  );
}
