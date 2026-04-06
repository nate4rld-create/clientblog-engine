import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { Plus, Search, Users, Globe, MapPin } from "lucide-react";
import { AddClientDialog } from "@/components/AddClientDialog";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Clients = () => {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleChecked, setRoleChecked] = useState(false);

  useEffect(() => {
    const checkAdminRole = async () => {
      if (!user) {
        setIsAdmin(false);
        setRoleChecked(true);
        return;
      }

      const { data, error } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });

      if (error) {
        toast.error("Failed to verify access");
        setIsAdmin(false);
      } else {
        setIsAdmin(Boolean(data));
      }

      setRoleChecked(true);
    };

    checkAdminRole();
  }, [user]);

  const fetchClients = async () => {
    if (!roleChecked || (!isAdmin && !workspace)) return;

    setLoading(true);

    let query = supabase.from("clients").select("*").order("created_at", { ascending: false });

    if (!isAdmin && workspace) {
      query = query.eq("workspace_id", workspace.id);
    }

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter as any);
    }

    const { data, error } = await query;

    if (error) {
      toast.error("Failed to load clients");
    } else {
      setClients(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchClients();
  }, [workspace, statusFilter, isAdmin, roleChecked]);

  const filtered = clients.filter((c) =>
    c.business_name.toLowerCase().includes(search.toLowerCase()) ||
    c.niche?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">{clients.length} clients managed</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />Add Client
        </Button>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search clients..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && !loading ? (
        <EmptyState icon={Users} title="No clients yet" description="Add your first client to start generating blog content." action={<Button onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4 mr-2" />Add Client</Button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((client) => (
            <Card key={client.id} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => navigate(`/clients/${client.id}`)}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-sm">{client.business_name}</h3>
                    {client.niche && <p className="text-xs text-muted-foreground mt-0.5">{client.niche}</p>}
                  </div>
                  <StatusBadge status={client.status} />
                </div>
                <div className="space-y-1.5">
                  {client.website_url && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Globe className="h-3 w-3" />{client.website_url}
                    </div>
                  )}
                  {client.target_locations?.length > 0 && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />{client.target_locations.join(", ")}
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{client.publishing_frequency || "daily"}</span>
                  <span>•</span>
                  <span>{client.timezone || "UTC"}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AddClientDialog open={dialogOpen} onOpenChange={setDialogOpen} onSuccess={fetchClients} />
    </div>
  );
};

export default Clients;

