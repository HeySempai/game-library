import { useMemo, useState } from "react";
import { Trophy, ChevronRight } from "lucide-react";
import PlayerAvatar from "../components/PlayerAvatar";
import { formatNight } from "../hooks/useSessionStats";

const MEDALS = ["#f59e0b", "#94a3b8", "#c2774a"];

export default function PartidasView({ games, stats, myName, onOpenGame, onOpenHistory }) {
  const [mode, setMode] = useState("official");
  const gameById = useMemo(() => Object.fromEntries(games.map((g) => [g.id, g])), [games]);
  const ranking = mode === "official" ? stats.officialRanking : stats.allRanking;
  const leaders = stats.gameLeaders.filter((g) => g.leaders.length).slice(0, 10);
  const nights = stats.nights.slice(0, 6);

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between px-1">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Partidas</h1>
          <p className="text-sm text-gray-500 mt-1">{stats.sessions.length} partidas · {stats.officialCount} oficiales</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <section className="bg-gray-50 rounded-3xl p-5 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Ranking global</h2>
            <div className="flex gap-0.5 bg-white rounded-full p-1">
              {[["official", "Oficiales"], ["all", "Todas"]].map(([k, l]) => (
                <button key={k} onClick={() => setMode(k)}
                  className={`h-8 px-4 rounded-full text-[13px] transition-colors cursor-pointer ${mode === k ? "bg-gray-900 text-white font-semibold" : "text-gray-500 hover:text-gray-800"}`}>{l}</button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            {ranking.map((r, i) => (
              <div key={r.name} className={`grid grid-cols-[36px_minmax(0,1fr)_110px_100px] items-center gap-3 px-3 py-2.5 rounded-2xl ${r.name === myName ? "bg-orange-50" : "bg-white"}`}>
                <b className="text-[15px]" style={{ color: MEDALS[i] || "#9ca3af" }}>{i + 1}</b>
                <span className="flex items-center gap-2.5 min-w-0">
                  <PlayerAvatar name={r.name} size={34} />
                  <b className="text-sm text-gray-900 truncate">{r.name}</b>
                  {r.name === myName && <span className="text-[11px] text-orange-700">tú</span>}
                </span>
                <span className="text-sm"><b className="text-base text-gray-900">{r.wins}</b> <span className="text-xs text-gray-400">victorias</span></span>
                <span className="text-[13px] text-gray-500">{r.played} partidas</span>
              </div>
            ))}
          </div>

          <h2 className="text-lg font-bold text-gray-900 mt-7 mb-3">Victorias por juego</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {leaders.map((g) => {
              const game = gameById[g.gameId];
              return (
                <button key={g.gameId} onClick={() => game && onOpenGame(game)}
                  className="flex items-center gap-3 bg-white rounded-2xl px-3 py-2.5 text-left hover:shadow-sm transition-shadow cursor-pointer">
                  <span className="w-12 h-12 flex items-center justify-center shrink-0">{game?.imageUrl && <img src={game.imageUrl} alt="" className="max-h-12 max-w-12 object-contain drop-shadow-[2px_3px_3px_rgba(0,0,0,0.25)]" />}</span>
                  <span className="flex-1 min-w-0">
                    <b className="block text-sm text-gray-900 truncate">{game?.nombre || g.gameId}</b>
                    <span className="text-xs text-gray-500">{g.played} partidas</span>
                  </span>
                  <span className="flex -space-x-2">{g.leaders.slice(0, 2).map((n) => <PlayerAvatar key={n} name={n} size={26} className="border-2 border-white" />)}</span>
                  <b className="text-sm text-amber-600 flex items-center gap-1"><Trophy size={13} />{g.leaderWins}</b>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-gray-50 rounded-3xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Historial</h2>
            <button onClick={onOpenHistory} className="text-sm text-gray-400 hover:text-orange-600 cursor-pointer flex items-center gap-0.5">Ver todo <ChevronRight size={14} /></button>
          </div>
          <div className="space-y-4">
            {nights.map((n) => (
              <div key={n.date}>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">{formatNight(n.date)}</p>
                <div className="space-y-1.5">
                  {n.sessions.map((s) => {
                    const game = gameById[s.game_id];
                    const winners = s.participants.filter((p) => p.is_winner);
                    return (
                      <button key={s.id} onClick={() => game && onOpenGame(game)}
                        className="w-full flex items-center gap-2.5 bg-white rounded-xl px-2.5 py-2 text-left hover:shadow-sm transition-shadow cursor-pointer">
                        <span className="w-9 h-9 flex items-center justify-center shrink-0">{game?.imageUrl && <img src={game.imageUrl} alt="" className="max-h-9 max-w-9 object-contain" />}</span>
                        <span className="flex-1 text-[13px] font-semibold text-gray-900 truncate">{game?.nombre || s.game_id}</span>
                        <span className="flex -space-x-1.5">{winners.map((w) => <PlayerAvatar key={w.id} name={w.player_name} size={22} className="border-2 border-white" />)}</span>
                        {s.duration_minutes ? <span className="text-[11px] text-gray-400 w-12 text-right">{s.duration_minutes} min</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
