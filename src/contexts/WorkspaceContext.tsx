import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./AuthContext";

interface Workspace {
  id: string;
  name: string;
  owner_id: string;
}

interface WorkspaceContextType {
  workspace: Workspace | null;
  loading: boolean;
  createWorkspace: (name: string) => Promise<Workspace>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const useWorkspace = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
};

export const WorkspaceProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setWorkspace(null);
      setLoading(false);
      return;
    }

    const fetchOrCreate = async () => {
      // Use .limit(1) with explicit owner filter to avoid multi-row issues
      // when admin RLS policies return all workspaces
      const { data, error } = await supabase
        .from("workspaces")
        .select("*")
        .eq("owner_id", user.id)
        .limit(1);

      if (data && data.length > 0) {
        setWorkspace(data[0]);
      } else {
        const { data: newWs } = await supabase
          .from("workspaces")
          .insert({ name: "My Agency", owner_id: user.id })
          .select()
          .single();
        if (newWs) setWorkspace(newWs);
      }
      setLoading(false);
    };

    fetchOrCreate();
  }, [user]);

  const createWorkspace = async (name: string) => {
    if (!user) throw new Error("Not authenticated");
    const { data, error } = await supabase
      .from("workspaces")
      .insert({ name, owner_id: user.id })
      .select()
      .single();
    if (error) throw error;
    setWorkspace(data);
    return data;
  };

  return (
    <WorkspaceContext.Provider value={{ workspace, loading, createWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
};
