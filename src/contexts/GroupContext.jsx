import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./AuthContext";

const GroupContext = createContext(null);

export function GroupProvider({ children }) {
  const { user } = useAuth();
  const [group, setGroup] = useState(undefined); // undefined = cargando, null = sin grupo
  const [members, setMembers] = useState([]);
  const [myRole, setMyRole] = useState("member");

  const loadGroup = async () => {
    if (!user) { setGroup(null); return; }
    // Obtener el primer grupo del usuario
    const { data } = await supabase
      .from("group_members")
      .select("group_id, role, display_name, groups(*)")
      .eq("user_id", user.id)
      .order("joined_at", { ascending: true })
      .limit(1)
      .single();
    if (!data) { setGroup(null); return; }
    setGroup(data.groups);
    setMyRole(data.role);
    // Cargar miembros
    const { data: membersData } = await supabase
      .from("group_members")
      .select("*, profiles(display_name, avatar_url)")
      .eq("group_id", data.group_id);
    setMembers(membersData || []);
  };

  useEffect(() => { loadGroup(); }, [user]);

  const createGroup = async (name, slug) => {
    const { data: g, error } = await supabase
      .from("groups")
      .insert({ name, slug, created_by: user.id })
      .select().single();
    if (error) throw error;
    await supabase.from("group_members").insert({ group_id: g.id, user_id: user.id, role: "admin" });
    setGroup(g);
    setMyRole("admin");
    return g;
  };

  const joinGroup = async (inviteCode) => {
    // RPC con SECURITY DEFINER: busca el grupo por código y agrega al usuario como miembro
    const { data: g, error } = await supabase.rpc("join_group_by_code", { code: inviteCode });
    if (error || !g) throw new Error("Código inválido");
    setGroup(g);
    setMyRole("member");
    await loadGroup();
    return g;
  };

  return (
    <GroupContext.Provider value={{ group, members, myRole, createGroup, joinGroup, reload: loadGroup, loading: group === undefined }}>
      {children}
    </GroupContext.Provider>
  );
}

export const useGroup = () => useContext(GroupContext);
