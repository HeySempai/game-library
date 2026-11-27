import { createContext, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = cargando
  const [profile, setProfile] = useState(null);

  // Detectar recovery desde la URL antes de que React la procese
  const [recoveryMode, setRecoveryMode] = useState(() => {
    const hash = new URLSearchParams(window.location.hash.replace("#", ""));
    const search = new URLSearchParams(window.location.search);
    return hash.get("type") === "recovery" || search.get("type") === "recovery";
  });
  const recoveryRef = useRef(recoveryMode);

  useEffect(() => {
    // Registrar onAuthStateChange ANTES de getSession para no perder eventos
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        recoveryRef.current = true;
        setRecoveryMode(true);
        setUser(session?.user ?? null);
      } else if (event === "USER_UPDATED" && recoveryRef.current) {
        // Usuario actualizó su contraseña — salir de recovery mode
        recoveryRef.current = false;
        setRecoveryMode(false);
        setUser(session?.user ?? null);
      } else if (!recoveryRef.current) {
        setUser(session?.user ?? null);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!recoveryRef.current) setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (!user) { setProfile(null); return; }
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    setProfile(data);
  };

  useEffect(() => { refreshProfile(); }, [user]);

  const signOut = () => supabase.auth.signOut();

  return (
    <AuthContext.Provider value={{ user, profile, signOut, refreshProfile, recoveryMode, loading: user === undefined }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
