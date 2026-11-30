import { useMemo, useState } from "react";
import { Copy, Check, Gamepad2, Trophy, Settings, UserPlus } from "lucide-react";
import { ownersData } from "../data/owners";
import PlayerAvatar from "../components/PlayerAvatar";
import { useGroup } from "../contexts/GroupContext";

export default function GrupoView({ games, stats, onOpenOwner, onOpenAccount, onOpenSettings }) {
  const { group, myRole } = useGroup() || {};
  const [copied, setCopied] = useState(false);
  const winsByName = useMemo(() => Object.fromEntries(stats.officialRanking.map((r) => [r.name, r])), [stats.officialRanking]);
  const guests = stats.allRanking.filter((r) => !ownersData.some((o) => o.nombre === r.name));

  const copyInvite = () => {
    if (!group?.invite_code) return;
    navigator.clipboard.writeText(`${window.location.origin}?join=${group.invite_code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 px-1">
        <span className="w-14 h-14 rounded-2xl bg-orange-600 text-white font-extrabold text-xl flex items-center justify-center">
          {(group?.name || "G").slice(0, 2).toUpperCase()}
        </span>
        <div className="flex-1 min-w-0">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">{group?.name || "Grupo"}</h1>
          <p className="text-sm text-gray-500 mt-0.5">{ownersData.length + guests.length} jugadores · {stats.sessions.length} partidas</p>
        </div>
        {myRole === "admin" && (
          <button onClick={copyInvite} className="h-10 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer">
            {copied ? <><Check size={15} className="text-emerald-500" />Copiado</> : <><Copy size={15} />Copiar link</>}
          </button>
        )}
        <button onClick={onOpenAccount} className="h-10 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
          <UserPlus size={16} />Invitar y administrar
        </button>
      </div>

      <section className="bg-gray-50 rounded-3xl p-5">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Miembros</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {ownersData.map((o) => {
            const owned = games.filter((g) => g.owners?.includes(o.nombre)).length;
            const r = winsByName[o.nombre];
            return (
              <button key={o.id} onClick={() => onOpenOwner(o.id)}
                className="bg-white rounded-2xl px-3 pt-5 pb-4 flex flex-col items-center text-center hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer">
                <PlayerAvatar name={o.nombre} size={84} className="border-2 border-gray-100" />
                <b className="mt-3 text-sm text-gray-900">{o.nombre}</b>
                <span className="text-xs italic text-orange-400">{o.titulo}</span>
                <span className="mt-2 flex items-center gap-3 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Gamepad2 size={12} />{owned}</span>
                  <span className="flex items-center gap-1"><Trophy size={12} />{r?.wins || 0}</span>
                </span>
              </button>
            );
          })}
        </div>
        {guests.length > 0 && (
          <div className="flex items-center gap-3 mt-4 text-[13px] text-gray-500">
            <span className="flex -space-x-2">{guests.map((g) => <PlayerAvatar key={g.name} name={g.name} size={28} className="border-2 border-white" />)}</span>
            {guests.map((g) => g.name).join(" y ")} · invitados ocasionales
          </div>
        )}
      </section>

      <section className="bg-gray-50 rounded-3xl p-5">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Ajustes del grupo</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button onClick={onOpenSettings} className="text-left bg-white rounded-2xl p-4 hover:shadow-sm transition-shadow cursor-pointer">
            <b className="flex items-center gap-2 text-sm text-gray-900"><Settings size={15} className="text-gray-400" />Ruleta</b>
            <span className="text-xs text-gray-500">Qué juegos entran en el Quick Game</span>
          </button>
          <button onClick={onOpenAccount} className="text-left bg-white rounded-2xl p-4 hover:shadow-sm transition-shadow cursor-pointer">
            <b className="flex items-center gap-2 text-sm text-gray-900"><UserPlus size={15} className="text-gray-400" />Jugadores e invitaciones</b>
            <span className="text-xs text-gray-500">Invitados, correos y cuentas ligadas</span>
          </button>
          <button onClick={onOpenAccount} className="text-left bg-white rounded-2xl p-4 hover:shadow-sm transition-shadow cursor-pointer">
            <b className="flex items-center gap-2 text-sm text-gray-900"><Gamepad2 size={15} className="text-gray-400" />Mi perfil</b>
            <span className="text-xs text-gray-500">Foto, nombre y contraseña</span>
          </button>
        </div>
      </section>
    </div>
  );
}
