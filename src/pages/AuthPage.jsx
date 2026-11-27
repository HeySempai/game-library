import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dices } from "lucide-react";

export default function AuthPage() {
  const [tab, setTab] = useState("login"); // "login" | "register" | "forgot"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { display_name: name } }
    });
    if (error) setError(error.message);
    else setMessage("Revisa tu correo para confirmar tu cuenta.");
    setLoading(false);
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) setError(error.message);
    else setMessage("Te enviamos un correo para restablecer tu contraseña.");
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo / Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <Dices className="text-orange-500" size={32} />
            <span className="text-2xl font-bold text-gray-800">Board Game Hub</span>
          </div>
          <p className="text-gray-500 text-sm">Tu colección. Tu grupo. Tu historia.</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {tab !== "forgot" && (
            <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1">
              {["login", "register"].map((t) => (
                <button key={t} onClick={() => { setTab(t); setError(""); setMessage(""); }}
                  className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-all ${tab === t ? "bg-white shadow-sm text-gray-800" : "text-gray-500 hover:text-gray-700"}`}>
                  {t === "login" ? "Iniciar sesión" : "Registrarse"}
                </button>
              ))}
            </div>
          )}

          {message ? (
            <div className="text-center py-4">
              <p className="text-green-600 text-sm">{message}</p>
              <button onClick={() => { setMessage(""); setTab("login"); }} className="mt-3 text-orange-500 text-sm underline">Volver</button>
            </div>
          ) : tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Correo</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Contraseña</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              {error && <p className="text-red-500 text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg py-2 text-sm font-medium transition-colors disabled:opacity-50">
                {loading ? "Entrando..." : "Iniciar sesión"}
              </button>
              <button type="button" onClick={() => { setTab("forgot"); setError(""); }}
                className="w-full text-gray-400 text-xs hover:text-gray-600 transition-colors">
                ¿Olvidaste tu contraseña?
              </button>
            </form>
          ) : tab === "register" ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Tu nombre</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Como te conocen"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Correo</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Contraseña</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              {error && <p className="text-red-500 text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg py-2 text-sm font-medium transition-colors disabled:opacity-50">
                {loading ? "Creando cuenta..." : "Crear cuenta"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-sm text-gray-600">Ingresa tu correo y te enviamos un link para restablecer tu contraseña.</p>
              <div>
                <label className="text-xs text-gray-500 font-medium mb-1 block">Correo</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              {error && <p className="text-red-500 text-xs">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-lg py-2 text-sm font-medium transition-colors disabled:opacity-50">
                {loading ? "Enviando..." : "Enviar link"}
              </button>
              <button type="button" onClick={() => { setTab("login"); setError(""); }}
                className="w-full text-gray-400 text-xs hover:text-gray-600 transition-colors">
                ← Volver
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
