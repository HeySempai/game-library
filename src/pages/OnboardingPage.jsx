import { useState, useEffect } from "react";
import { Users, Plus, Link as LinkIcon, Dices, LogOut } from "lucide-react";
import { useGroup } from "@/contexts/GroupContext";
import { useAuth } from "@/contexts/AuthContext";

export default function OnboardingPage() {
  const { createGroup, joinGroup } = useGroup();
  const { user, profile, signOut } = useAuth();
  const [mode, setMode] = useState(null); // "create" | "join"
  const [groupName, setGroupName] = useState("");
  const [slug, setSlug] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Check URL for ?join=CODE
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("join");
    if (code) { setInviteCode(code); setMode("join"); }
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await createGroup(groupName.trim(), slug.trim().toLowerCase().replace(/\s+/g, "-"));
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await joinGroup(inviteCode.trim().toUpperCase());
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <Dices className="text-orange-500" size={28} />
            <span className="text-xl font-bold text-gray-800">Board Game Hub</span>
          </div>
          <p className="text-gray-500 text-sm">Hola, <strong>{profile?.display_name || user?.email}</strong></p>
          <p className="text-gray-400 text-xs mt-1">Necesitas unirte o crear un grupo para continuar.</p>
        </div>

        {!mode ? (
          <div className="space-y-3">
            <button onClick={() => setMode("create")}
              className="w-full bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-orange-300 hover:shadow-sm transition-all group">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center group-hover:bg-orange-100 transition-colors">
                  <Plus className="text-orange-500" size={20} />
                </div>
                <div>
                  <p className="font-medium text-gray-800 text-sm">Crear un grupo</p>
                  <p className="text-gray-400 text-xs">Empieza tu propio hub de juegos</p>
                </div>
              </div>
            </button>
            <button onClick={() => setMode("join")}
              className="w-full bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-orange-300 hover:shadow-sm transition-all group">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                  <LinkIcon className="text-blue-500" size={20} />
                </div>
                <div>
                  <p className="font-medium text-gray-800 text-sm">Unirse a un grupo</p>
                  <p className="text-gray-400 text-xs">Tengo un código de invitación</p>
                </div>
              </div>
            </button>
            <button onClick={signOut} className="w-full text-gray-400 text-xs hover:text-gray-600 transition-colors mt-2 flex items-center justify-center gap-1">
              <LogOut size={12} /> Cerrar sesión
            </button>
          </div>
        ) : mode === "create" ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-800 mb-4">Crear grupo</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Nombre del grupo</label>
                <input type="text" value={groupName} onChange={e => { setGroupName(e.target.value); setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")); }} required
                  placeholder="Ej: D.W.L. Crew"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">URL del grupo</label>
                <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 bg-gray-50">
                  <span className="text-gray-400 text-xs mr-1">hub/</span>
                  <input type="text" value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} required
                    className="flex-1 bg-transparent text-sm focus:outline-none" />
                </div>
              </div>
              {error && <p className="text-red-500 text-xs">{error}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={() => { setMode(null); setError(""); }} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg py-2 text-sm font-medium transition-colors disabled:opacity-50">
                  {loading ? "Creando..." : "Crear"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-800 mb-4">Unirse con código</h2>
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Código de invitación</label>
                <input type="text" value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} required
                  placeholder="Ej: A1B2C3D4" maxLength={8}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              {error && <p className="text-red-500 text-xs">{error}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={() => { setMode(null); setError(""); }} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg py-2 text-sm font-medium transition-colors disabled:opacity-50">
                  {loading ? "Uniéndome..." : "Unirme"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
