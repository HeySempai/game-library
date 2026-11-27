import { useEffect, useRef, useState } from "react";
import { X, User, Users, LogOut, Camera, Copy, Check, KeyRound, Mail, Link2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useGroup } from "@/contexts/GroupContext";

function Avatar({ url, name, size = 40 }) {
  const initials = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return url ? (
    <img src={url} alt={name} style={{ width: size, height: size }} className="rounded-full object-cover bg-gray-100" />
  ) : (
    <div style={{ width: size, height: size }} className="rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-semibold text-sm">
      {initials}
    </div>
  );
}

export default function AccountPanel({ onClose }) {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { group, members, myRole, reload } = useGroup();
  const isAdmin = myRole === "admin";
  const [tab, setTab] = useState("perfil");

  // Perfil
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [savingName, setSavingName] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef(null);

  // Contraseña
  const [pwd, setPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");

  // Grupo
  const [players, setPlayers] = useState([]);
  const [copied, setCopied] = useState(false);
  const [editingEmail, setEditingEmail] = useState({});

  useEffect(() => { setDisplayName(profile?.display_name || ""); }, [profile]);

  const loadPlayers = async () => {
    if (!group) return;
    const { data } = await supabase
      .from("group_players")
      .select("id, name, user_id, invite_email, is_guest")
      .eq("group_id", group.id)
      .order("name");
    setPlayers(data || []);
  };
  useEffect(() => { loadPlayers(); }, [group]);

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(""), 2500); };

  const saveName = async () => {
    if (!displayName.trim()) return;
    setSavingName(true);
    const { error } = await supabase.from("profiles").update({ display_name: displayName.trim() }).eq("id", user.id);
    setSavingName(false);
    if (error) return flash("No se pudo guardar el nombre");
    await refreshProfile();
    flash("Nombre actualizado");
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return flash("La imagen debe pesar menos de 3 MB");
    setUploading(true);
    const ext = file.name.split(".").pop().toLowerCase();
    const path = `users/${user.id}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (error) { setUploading(false); return flash("No se pudo subir la imagen"); }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const url = `${data.publicUrl}?v=${Date.now()}`;
    await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
    await refreshProfile();
    setUploading(false);
    flash("Avatar actualizado");
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwd.length < 8) return setPwdMsg("Mínimo 8 caracteres");
    const { error } = await supabase.auth.updateUser({ password: pwd });
    setPwdMsg(error ? error.message : "Contraseña actualizada");
    if (!error) setPwd("");
  };

  const copyInvite = () => {
    navigator.clipboard.writeText(`${window.location.origin}?join=${group.invite_code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const saveInviteEmail = async (playerId) => {
    const email = (editingEmail[playerId] || "").trim().toLowerCase() || null;
    const { error } = await supabase.from("group_players").update({ invite_email: email }).eq("id", playerId);
    if (error) return flash("No se pudo guardar el correo");
    setEditingEmail((s) => { const n = { ...s }; delete n[playerId]; return n; });
    loadPlayers();
  };

  const linkPlayer = async (playerId, userId) => {
    if (!userId) return;
    const { error } = await supabase.rpc("link_player_account", { p_player_id: playerId, p_user_id: userId });
    if (error) return flash("No se pudo ligar la cuenta");
    await Promise.all([loadPlayers(), reload()]);
    flash("Cuenta ligada");
  };

  const linkedUserIds = new Set(players.filter((p) => p.user_id).map((p) => p.user_id));
  const unlinkedMembers = members.filter((m) => !linkedUserIds.has(m.user_id));
  const memberName = (uid) => {
    const m = members.find((x) => x.user_id === uid);
    return m?.display_name || m?.profiles?.display_name || "Cuenta";
  };

  const tabs = [
    { id: "perfil", label: "Mi perfil", icon: User },
    { id: "grupo", label: "Grupo", icon: Users },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <User size={20} className="text-orange-500" /> Mi cuenta
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer"><X size={20} /></button>
        </div>

        <div className="flex gap-1 px-5 pt-3 shrink-0">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm cursor-pointer transition-colors ${tab === t.id ? "bg-orange-50 text-orange-600 font-medium" : "text-gray-500 hover:bg-gray-50"}`}>
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {msg && <p className="text-xs text-center text-orange-600 bg-orange-50 rounded-lg py-1.5">{msg}</p>}

          {tab === "perfil" && (
            <>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Avatar url={profile?.avatar_url} name={profile?.display_name} size={72} />
                  <button onClick={() => fileRef.current?.click()} disabled={uploading}
                    className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-orange-500 text-white shadow hover:bg-orange-600 cursor-pointer disabled:opacity-50" title="Cambiar avatar">
                    <Camera size={14} />
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{profile?.display_name}</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 truncate"><Mail size={12} /> {user?.email}</p>
                  {group && <p className="text-xs text-gray-500 mt-1">{group.name} · {isAdmin ? "Admin" : "Miembro"}</p>}
                </div>
              </div>
              {uploading && <p className="text-xs text-gray-400">Subiendo imagen…</p>}

              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Nombre visible</label>
                <div className="flex gap-2">
                  <input value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
                  <button onClick={saveName} disabled={savingName || displayName === profile?.display_name}
                    className="px-3 rounded-lg bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-40 cursor-pointer">Guardar</button>
                </div>
              </div>

              <form onSubmit={changePassword}>
                <label className="text-xs text-gray-500 font-medium mb-1 flex items-center gap-1"><KeyRound size={12} /> Cambiar contraseña</label>
                <div className="flex gap-2">
                  <input type="password" value={pwd} onChange={(e) => { setPwd(e.target.value); setPwdMsg(""); }} placeholder="Nueva contraseña"
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
                  <button type="submit" disabled={!pwd} className="px-3 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer">Cambiar</button>
                </div>
                {pwdMsg && <p className="text-xs text-gray-500 mt-1">{pwdMsg}</p>}
              </form>
            </>
          )}

          {tab === "grupo" && group && (
            <>
              <div className="bg-orange-50 rounded-xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{group.name}</p>
                  <p className="text-xs text-gray-500">{members.length} con cuenta · {players.filter((p) => p.is_guest).length} invitados</p>
                </div>
                {isAdmin && (
                  <button onClick={copyInvite}
                    className="flex items-center gap-1.5 text-xs bg-white border border-orange-200 text-orange-600 rounded-lg px-2.5 py-1.5 hover:bg-orange-50 cursor-pointer">
                    {copied ? <><Check size={12} /> Copiado</> : <><Copy size={12} /> Link de invitación</>}
                  </button>
                )}
              </div>

              <div>
                <p className="text-xs text-gray-500 font-medium mb-2">Jugadores</p>
                <div className="space-y-1.5">
                  {players.map((p) => (
                    <div key={p.id} className="border border-gray-100 rounded-xl px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm text-gray-800">{p.name}</span>
                        {p.is_guest ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Invitado{p.invite_email ? " · invitado por correo" : ""}</span>
                        ) : (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
                            {p.user_id === user.id ? "Tú" : `Cuenta · ${memberName(p.user_id)}`}
                          </span>
                        )}
                      </div>
                      {isAdmin && p.is_guest && (
                        <div className="mt-2 space-y-1.5">
                          <div className="flex gap-1.5">
                            <input type="email" placeholder="correo para invitar"
                              value={editingEmail[p.id] ?? p.invite_email ?? ""}
                              onChange={(e) => setEditingEmail((s) => ({ ...s, [p.id]: e.target.value }))}
                              className="flex-1 border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-orange-300" />
                            {editingEmail[p.id] !== undefined && (
                              <button onClick={() => saveInviteEmail(p.id)} className="px-2 rounded-lg bg-orange-500 text-white text-xs cursor-pointer">Guardar</button>
                            )}
                          </div>
                          {unlinkedMembers.length > 0 && (
                            <select defaultValue="" onChange={(e) => linkPlayer(p.id, e.target.value)}
                              className="w-full border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-600 cursor-pointer">
                              <option value="" disabled>Ligar a una cuenta del grupo…</option>
                              {unlinkedMembers.map((m) => (
                                <option key={m.user_id} value={m.user_id}>{m.display_name || m.profiles?.display_name}</option>
                              ))}
                            </select>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {isAdmin && (
                  <p className="text-[11px] text-gray-400 mt-2 flex items-start gap-1">
                    <Link2 size={12} className="mt-0.5 shrink-0" />
                    Si un invitado crea su cuenta con el correo registrado, entra solo al grupo con todo su historial.
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <div className="px-5 pb-4 pt-3 shrink-0 border-t border-gray-100">
          <button onClick={signOut}
            className="w-full text-sm text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors py-2 flex items-center justify-center gap-1.5 cursor-pointer">
            <LogOut size={14} /> Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
