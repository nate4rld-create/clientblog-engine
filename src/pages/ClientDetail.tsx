import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Save, Loader2, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { ClientBrandVoice } from "@/components/ClientBrandVoice";
import { ClientIntegrations } from "@/components/ClientIntegrations";
import { ClientPosts } from "@/components/ClientPosts";

const ClientDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [client, setClient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    const fetch = async () => {
      if (!id) return;
      const { data } = await supabase.from("clients").select("*").eq("id", id).single();
      if (data) {
        setClient(data);
        setForm({
          ...data,
          target_locations: data.target_locations?.join(", ") || "",
          target_services: data.target_services?.join(", ") || "",
          target_keywords: data.target_keywords?.join(", ") || "",
        });
      }
      setLoading(false);
    };
    fetch();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase.from("clients").update({
      business_name: form.business_name,
      website_url: form.website_url,
      primary_contact: form.primary_contact,
      niche: form.niche,
      target_locations: form.target_locations ? form.target_locations.split(",").map((s: string) => s.trim()) : [],
      target_services: form.target_services ? form.target_services.split(",").map((s: string) => s.trim()) : [],
      target_keywords: form.target_keywords ? form.target_keywords.split(",").map((s: string) => s.trim()) : [],
      internal_notes: form.internal_notes,
      publishing_frequency: form.publishing_frequency,
      timezone: form.timezone,
      status: form.status,
      posts_per_week: form.posts_per_week ?? 7,
      generation_day: form.generation_day ?? 0,
      auto_approve: form.auto_approve ?? false,
    } as any).eq("id", id!);

    if (error) toast.error("Failed to save");
    else toast.success("Client updated");
    setSaving(false);
  };

  const handleArchive = async () => {
    await supabase.from("clients").update({ status: "archived" as any }).eq("id", id!);
    toast.success("Client archived");
    navigate("/clients");
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (!client) return <div className="text-center py-20 text-muted-foreground">Client not found</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/clients")}><ArrowLeft className="h-4 w-4" /></Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{client.business_name}</h1>
            <p className="text-sm text-muted-foreground">{client.niche || "No niche set"}</p>
          </div>
          <StatusBadge status={client.status} />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleArchive}><Trash2 className="h-4 w-4 mr-1" />Archive</Button>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}Save
          </Button>
        </div>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="brand">Brand Voice</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="posts">Posts</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Client Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Business Name</Label>
                  <Input value={form.business_name || ""} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Website URL</Label>
                  <Input value={form.website_url || ""} onChange={(e) => setForm({ ...form, website_url: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Primary Contact</Label>
                  <Input value={form.primary_contact || ""} onChange={(e) => setForm({ ...form, primary_contact: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Niche / Industry</Label>
                  <Input value={form.niche || ""} onChange={(e) => setForm({ ...form, niche: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Target Locations (comma-separated)</Label>
                <Input value={form.target_locations || ""} onChange={(e) => setForm({ ...form, target_locations: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Target Keywords (comma-separated)</Label>
                <Input value={form.target_keywords || ""} onChange={(e) => setForm({ ...form, target_keywords: e.target.value })} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Posts Per Week</Label>
                  <Input type="number" min={1} max={14} value={form.posts_per_week ?? 7} onChange={(e) => setForm({ ...form, posts_per_week: parseInt(e.target.value) || 7 })} />
                </div>
                <div className="space-y-2">
                  <Label>Generation Day</Label>
                  <Select value={String(form.generation_day ?? 0)} onValueChange={(v) => setForm({ ...form, generation_day: parseInt(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Sunday</SelectItem>
                      <SelectItem value="1">Monday</SelectItem>
                      <SelectItem value="2">Tuesday</SelectItem>
                      <SelectItem value="3">Wednesday</SelectItem>
                      <SelectItem value="4">Thursday</SelectItem>
                      <SelectItem value="5">Friday</SelectItem>
                      <SelectItem value="6">Saturday</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Timezone</Label>
                  <Select value={form.timezone || "UTC"} onValueChange={(v) => setForm({ ...form, timezone: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">Eastern</SelectItem>
                      <SelectItem value="America/Chicago">Central</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status || "active"} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="paused">Paused</SelectItem>
                      <SelectItem value="approval_required">Approval Required</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label>Auto-Approve Generated Posts</Label>
                  <p className="text-sm text-muted-foreground">Skip approval workflow and send AI-generated posts directly to the publish queue</p>
                </div>
                <Switch checked={form.auto_approve || false} onCheckedChange={(v) => setForm({ ...form, auto_approve: v })} />
              </div>
              <div className="space-y-2">
                <Label>Internal Notes</Label>
                <Textarea value={form.internal_notes || ""} onChange={(e) => setForm({ ...form, internal_notes: e.target.value })} rows={4} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="brand" className="mt-4">
          <ClientBrandVoice clientId={id!} />
        </TabsContent>

        <TabsContent value="integrations" className="mt-4">
          <ClientIntegrations clientId={id!} />
        </TabsContent>

        <TabsContent value="posts" className="mt-4">
          <ClientPosts clientId={id!} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ClientDetail;
