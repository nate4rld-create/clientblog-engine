import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface AddClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AddClientDialog = ({ open, onOpenChange, onSuccess }: AddClientDialogProps) => {
  const { workspace } = useWorkspace();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    business_name: "",
    website_url: "",
    primary_contact: "",
    niche: "",
    target_locations: "",
    target_keywords: "",
    publishing_frequency: "daily",
    timezone: "UTC",
    internal_notes: "",
    auto_approve: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    setLoading(true);

    const { error } = await supabase.from("clients").insert({
      workspace_id: workspace.id,
      business_name: form.business_name,
      website_url: form.website_url || null,
      primary_contact: form.primary_contact || null,
      niche: form.niche || null,
      target_locations: form.target_locations ? form.target_locations.split(",").map((s) => s.trim()) : [],
      target_keywords: form.target_keywords ? form.target_keywords.split(",").map((s) => s.trim()) : [],
      publishing_frequency: form.publishing_frequency,
      timezone: form.timezone,
      internal_notes: form.internal_notes || null,
      auto_approve: form.auto_approve,
    });

    if (error) {
      toast.error("Failed to add client");
    } else {
      toast.success("Client added!");
      onOpenChange(false);
      setForm({ business_name: "", website_url: "", primary_contact: "", niche: "", target_locations: "", target_keywords: "", publishing_frequency: "daily", timezone: "UTC", internal_notes: "", auto_approve: false });
      onSuccess();
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Client</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Business Name *</Label>
            <Input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Website URL</Label>
              <Input value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} placeholder="https://" />
            </div>
            <div className="space-y-2">
              <Label>Primary Contact</Label>
              <Input value={form.primary_contact} onChange={(e) => setForm({ ...form, primary_contact: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Niche / Industry</Label>
            <Input value={form.niche} onChange={(e) => setForm({ ...form, niche: e.target.value })} placeholder="e.g. Legal, Dental, Real Estate" />
          </div>
          <div className="space-y-2">
            <Label>Target Locations (comma-separated)</Label>
            <Input value={form.target_locations} onChange={(e) => setForm({ ...form, target_locations: e.target.value })} placeholder="Austin TX, Dallas TX" />
          </div>
          <div className="space-y-2">
            <Label>Target Keywords (comma-separated)</Label>
            <Input value={form.target_keywords} onChange={(e) => setForm({ ...form, target_keywords: e.target.value })} placeholder="personal injury lawyer, car accident attorney" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Publishing Frequency</Label>
              <Select value={form.publishing_frequency} onValueChange={(v) => setForm({ ...form, publishing_frequency: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="3x_week">3x/week</SelectItem>
                  <SelectItem value="2x_week">2x/week</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Timezone</Label>
              <Select value={form.timezone} onValueChange={(v) => setForm({ ...form, timezone: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="UTC">UTC</SelectItem>
                  <SelectItem value="America/New_York">Eastern</SelectItem>
                  <SelectItem value="America/Chicago">Central</SelectItem>
                  <SelectItem value="America/Denver">Mountain</SelectItem>
                  <SelectItem value="America/Los_Angeles">Pacific</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Internal Notes</Label>
            <Textarea value={form.internal_notes} onChange={(e) => setForm({ ...form, internal_notes: e.target.value })} rows={3} />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label>Auto-Approve Generated Posts</Label>
              <p className="text-sm text-muted-foreground">Skip approval and send AI posts directly to publish queue</p>
            </div>
            <Switch checked={form.auto_approve} onCheckedChange={(v) => setForm({ ...form, auto_approve: v })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Add Client
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
