import { useEffect, useMemo, useState } from "react";
import { loadSessionParticipants } from "../utils/storage";

// Estadísticas de partidas a partir de las sesiones del grupo activo.
// "official" = solo partidas oficiales (como el Leaderboard actual).
export function useSessionStats(allSessions) {
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    if (!allSessions?.length) { setParticipants([]); return; }
    loadSessionParticipants(allSessions.map((s) => s.id)).then((p) => setParticipants(p || []));
  }, [allSessions]);

  return useMemo(() => {
    const bySession = {};
    participants.forEach((p) => { (bySession[p.session_id] ||= []).push(p); });

    const sessions = [...(allSessions || [])]
      .map((s) => ({ ...s, participants: (bySession[s.id] || []).slice().sort((a, b) => (b.is_winner - a.is_winner) || ((b.score ?? -1) - (a.score ?? -1))) }))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.created_at < b.created_at ? 1 : -1)));

    const rankingFor = (onlyOfficial) => {
      const map = {};
      sessions.forEach((s) => {
        if (onlyOfficial && s.is_official === false) return;
        s.participants.forEach((p) => {
          const r = (map[p.player_name] ||= { name: p.player_name, wins: 0, played: 0 });
          r.played += 1;
          if (p.is_winner) r.wins += 1;
        });
      });
      return Object.values(map).sort((a, b) => b.wins - a.wins || a.played - b.played);
    };

    const winsByGame = {};
    sessions.forEach((s) => {
      const g = (winsByGame[s.game_id] ||= { gameId: s.game_id, played: 0, winners: {} });
      g.played += 1;
      if (s.is_official === false) return;
      s.participants.filter((p) => p.is_winner).forEach((p) => { g.winners[p.player_name] = (g.winners[p.player_name] || 0) + 1; });
    });
    const gameLeaders = Object.values(winsByGame)
      .map((g) => {
        const entries = Object.entries(g.winners).sort((a, b) => b[1] - a[1]);
        const top = entries[0]?.[1] || 0;
        return { ...g, leaders: entries.filter(([, c]) => c === top && top > 0).map(([n]) => n), leaderWins: top };
      })
      .sort((a, b) => b.played - a.played);

    const nights = [];
    sessions.forEach((s) => {
      const last = nights[nights.length - 1];
      if (last && last.date === s.date) last.sessions.push(s);
      else nights.push({ date: s.date, sessions: [s] });
    });

    return {
      sessions,
      officialRanking: rankingFor(true),
      allRanking: rankingFor(false),
      gameLeaders,
      nights,
      officialCount: sessions.filter((s) => s.is_official !== false).length,
    };
  }, [allSessions, participants]);
}

export function formatShortDate(iso) {
  if (!iso) return "";
  const [, m, d] = iso.split("-").map(Number);
  const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return `${d} ${months[m - 1]}`;
}

export function formatNight(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  return `${days[dt.getDay()]} ${formatShortDate(iso)}`;
}

export function daysSince(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.floor((t - new Date(y, m - 1, d)) / 86400000);
}
