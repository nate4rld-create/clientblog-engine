import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAdmin, fetchAdminClients } from "@/hooks/use-admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/EmptyState";
import { Link2, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

const Integrations = () => {
  const { workspace } = useWorkspace();
  const { isAdmin, adminChecked } = useAdmin();
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace || !adminChecked) return;
    const fetch = async () => {
      const cl = await fetchAdminClients(isAdmin, workspace.id);
      setClients(cl || []);
      const ids = (cl || []).map((c) => c.id);
      if (ids.length === 0) { setLoading(false); return; }
      const { data } = await supabase.from("client_integrations").select("*").in("client_id", ids);
      setIntegrations(data || []);
      setLoading(false);
    };
    fetch();
  }, [workspace, isAdmin, adminChecked]);

  const getClientName = (id: string) => clients.find((c) => c.id === id)?.business_name || "";
  const platformLabels: Record<string, string> = { lovable: "Lovable", wordpress: "WordPress", webflow: "Webflow", shopify: "Shopify", rest_api: "REST API", manual: "Manual" };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Integrations</h1>
        <p className="text-sm text-muted-foreground">All publishing connections across clients</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : integrations.length === 0 ? (
        <EmptyState icon={Link2} title="No integrations" description="Configure integrations from individual client settings." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {integrations.map((int) => (
            <Card key={int.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-sm">{platformLabels[int.platform] || int.platform}</p>
                    <p className="text-xs text-muted-foreground">{getClientName(int.client_id)}</p>
                  </div>
                  <StatusBadge status={int.connection_status} />
                </div>
                {int.site_url && <p className="text-xs text-muted-foreground truncate">{int.site_url}</p>}
                {int.last_error && <p className="text-xs text-destructive mt-1">{int.last_error}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Integrations;
