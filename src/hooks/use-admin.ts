/* Admin utilities */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
        setIsAdmin(!!data);
      }
      setAdminChecked(true);
    };
    check();
  }, []);

  return { isAdmin, adminChecked };
}

/** Fetches clients, bypassing workspace filter for admins */
export async function fetchAdminClients(isAdmin: boolean, workspaceId: string | undefined) {
  let q = supabase.from("clients").select("id, business_name");
  if (!isAdmin && workspaceId) q = q.eq("workspace_id", workspaceId);
  const { data } = await q;
  return data || [];
}
