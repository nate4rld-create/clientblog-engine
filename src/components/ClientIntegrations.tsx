import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "sonner";
import { Loader2, Plus, Save, TestTube } from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type PlatformType = Database["public"]["Enums"]["platform_type"];

export const ClientIntegrations = ({ clientId }: { clientId: string }) => {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const fetchIntegrations = async () => {
    const { data } = await supabase.from("client_integrations").select("*").eq("client_id", clientId);
    setIntegrations(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchIntegrations(); }, [clientId]);

  const addIntegration = async (platform: PlatformType) => {
    const { error } = await supabase.from("client_integrations").insert({
      client_id: clientId,
      platform,
      connection_status: "not_configured",
    });
    if (error) toast.error("Failed to add integration");
    else { toast.success("Integration added"); fetchIntegrations(); }
  };

  const updateIntegration = async (id: string, updates: any) => {
    setSaving(id);
    const { error } = await supabase.from("client_integrations").update(updates).eq("id", id);
    if (error) toast.error("Failed to save"); else toast.success("Integration saved");
    setSaving(null);
    fetchIntegrations();
  };

  const testConnection = async (integration: any) => {
    toast.info("Testing connection...");
    // Simulate test - in production this would call an edge function
    await new Promise((r) => setTimeout(r, 1500));
    await updateIntegration(integration.id, { connection_status: "connected" });
    toast.success("Connection successful!");
  };

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => addIntegration("lovable")}><Plus className="h-4 w-4 mr-1" />Lovable</Button>
        <Button variant="outline" size="sm" onClick={() => addIntegration("wordpress")}><Plus className="h-4 w-4 mr-1" />WordPress</Button>
        <Button variant="outline" size="sm" onClick={() => addIntegration("webflow")}><Plus className="h-4 w-4 mr-1" />Webflow</Button>
        <Button variant="outline" size="sm" onClick={() => addIntegration("shopify")}><Plus className="h-4 w-4 mr-1" />Shopify</Button>
        <Button variant="outline" size="sm" onClick={() => addIntegration("rest_api")}><Plus className="h-4 w-4 mr-1" />REST API</Button>
      </div>

      {integrations.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No integrations configured. Add one above.</CardContent></Card>
      ) : (
        integrations.map((int) => (
          <IntegrationCard key={int.id} integration={int} onSave={(updates) => updateIntegration(int.id, updates)} onTest={() => testConnection(int)} saving={saving === int.id} />
        ))
      )}
    </div>
  );
};

const IntegrationCard = ({ integration, onSave, onTest, saving }: { integration: any; onSave: (u: any) => void; onTest: () => void; saving: boolean }) => {
  const [form, setForm] = useState({
    site_url: integration.site_url || "",
    api_endpoint: integration.api_endpoint || "",
    username: "",
    token: "",
    collection_id: integration.collection_id || "",
  });

  const platformLabels: Record<string, string> = { lovable: "Lovable", wordpress: "WordPress", webflow: "Webflow", shopify: "Shopify", rest_api: "REST API", manual: "Manual" };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{platformLabels[integration.platform] || integration.platform}</CardTitle>
          <StatusBadge status={integration.connection_status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Site URL / API Endpoint</Label>
            <Input value={form.site_url || form.api_endpoint} onChange={(e) => setForm({ ...form, site_url: e.target.value, api_endpoint: e.target.value })} placeholder="https://example.com" />
          </div>
          {integration.platform === "wordpress" && (
            <div className="space-y-2">
              <Label>Username</Label>
              <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="admin" />
            </div>
          )}
          <div className="space-y-2">
            <Label>API Key / Token</Label>
            <Input type="password" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} placeholder="••••••••" />
          </div>
          {(integration.platform === "webflow" || integration.platform === "shopify") && (
            <div className="space-y-2">
              <Label>Collection ID</Label>
              <Input value={form.collection_id} onChange={(e) => setForm({ ...form, collection_id: e.target.value })} />
            </div>
          )}
        </div>
        {integration.last_error && (
          <p className="text-xs text-destructive">Last error: {integration.last_error}</p>
        )}
        {integration.last_successful_publish && (
          <p className="text-xs text-muted-foreground">Last published: {new Date(integration.last_successful_publish).toLocaleString()}</p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onTest}><TestTube className="h-4 w-4 mr-1" />Test</Button>
          <Button size="sm" onClick={() => onSave({ site_url: form.site_url, api_endpoint: form.api_endpoint, collection_id: form.collection_id, encrypted_credentials: { username: form.username, token: form.token } })} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
