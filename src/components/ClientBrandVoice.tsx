import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

export const ClientBrandVoice = ({ clientId }: { clientId: string }) => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("client_brand_profiles").select("*").eq("client_id", clientId).maybeSingle();
      if (data) {
        setProfile(data);
        setForm({
          ...data,
          words_to_use: data.words_to_use?.join(", ") || "",
          words_to_avoid: data.words_to_avoid?.join(", ") || "",
        });
      } else {
        setForm({ client_id: clientId, tone_of_voice: "", writing_style: "", reading_level: "general", point_of_view: "third_person", words_to_use: "", words_to_avoid: "", cta_style: "", audience_persona: "", desired_article_length: 1500, seo_intensity: "moderate", faq_preference: true, brand_voice_instructions: "" });
      }
      setLoading(false);
    };
    fetch();
  }, [clientId]);

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      client_id: clientId,
      tone_of_voice: form.tone_of_voice || null,
      writing_style: form.writing_style || null,
      reading_level: form.reading_level,
      point_of_view: form.point_of_view,
      words_to_use: form.words_to_use ? form.words_to_use.split(",").map((s: string) => s.trim()) : [],
      words_to_avoid: form.words_to_avoid ? form.words_to_avoid.split(",").map((s: string) => s.trim()) : [],
      cta_style: form.cta_style || null,
      audience_persona: form.audience_persona || null,
      location_relevance: form.location_relevance || null,
      internal_linking_prefs: form.internal_linking_prefs || null,
      competitor_notes: form.competitor_notes || null,
      author_persona: form.author_persona || null,
      eeat_notes: form.eeat_notes || null,
      formatting_prefs: form.formatting_prefs || null,
      faq_preference: form.faq_preference,
      desired_article_length: form.desired_article_length,
      seo_intensity: form.seo_intensity,
      originality_guidance: form.originality_guidance || null,
      compliance_notes: form.compliance_notes || null,
      brand_voice_instructions: form.brand_voice_instructions || null,
    };

    if (profile) {
      const { error } = await supabase.from("client_brand_profiles").update(payload).eq("id", profile.id);
      if (error) toast.error("Failed to save"); else toast.success("Brand voice saved");
    } else {
      const { data, error } = await supabase.from("client_brand_profiles").insert(payload).select().single();
      if (error) toast.error("Failed to save"); else { setProfile(data); toast.success("Brand voice created"); }
    }
    setSaving(false);
  };

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}Save Brand Voice
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">Tone & Style</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Tone of Voice</Label>
              <Input value={form.tone_of_voice || ""} onChange={(e) => setForm({ ...form, tone_of_voice: e.target.value })} placeholder="Professional, friendly, authoritative" />
            </div>
            <div className="space-y-2">
              <Label>Writing Style</Label>
              <Input value={form.writing_style || ""} onChange={(e) => setForm({ ...form, writing_style: e.target.value })} placeholder="Conversational, educational, persuasive" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Reading Level</Label>
                <Select value={form.reading_level || "general"} onValueChange={(v) => setForm({ ...form, reading_level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="simple">Simple</SelectItem>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="expert">Expert</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Point of View</Label>
                <Select value={form.point_of_view || "third_person"} onValueChange={(v) => setForm({ ...form, point_of_view: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="first_person">First Person</SelectItem>
                    <SelectItem value="second_person">Second Person</SelectItem>
                    <SelectItem value="third_person">Third Person</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>CTA Style</Label>
              <Input value={form.cta_style || ""} onChange={(e) => setForm({ ...form, cta_style: e.target.value })} placeholder="Soft CTA, hard sell, consultation focused" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">Audience & SEO</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Audience Persona</Label>
              <Input value={form.audience_persona || ""} onChange={(e) => setForm({ ...form, audience_persona: e.target.value })} placeholder="Homeowners aged 35-55 in suburban areas" />
            </div>
            <div className="space-y-2">
              <Label>Author Persona</Label>
              <Input value={form.author_persona || ""} onChange={(e) => setForm({ ...form, author_persona: e.target.value })} placeholder="Senior partner at the firm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Article Length (words)</Label>
                <Input type="number" value={form.desired_article_length || 1500} onChange={(e) => setForm({ ...form, desired_article_length: parseInt(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>SEO Intensity</Label>
                <Select value={form.seo_intensity || "moderate"} onValueChange={(v) => setForm({ ...form, seo_intensity: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="aggressive">Aggressive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label>Include FAQ Section</Label>
              <Switch checked={form.faq_preference ?? true} onCheckedChange={(v) => setForm({ ...form, faq_preference: v })} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Word Preferences</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Words/Phrases to Use (comma-separated)</Label>
            <Textarea value={form.words_to_use || ""} onChange={(e) => setForm({ ...form, words_to_use: e.target.value })} rows={3} />
          </div>
          <div className="space-y-2">
            <Label>Words/Phrases to Avoid (comma-separated)</Label>
            <Textarea value={form.words_to_avoid || ""} onChange={(e) => setForm({ ...form, words_to_avoid: e.target.value })} rows={3} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Custom Brand Voice Instructions</CardTitle></CardHeader>
        <CardContent>
          <Textarea value={form.brand_voice_instructions || ""} onChange={(e) => setForm({ ...form, brand_voice_instructions: e.target.value })} rows={8} placeholder="Add any custom instructions for the AI to follow when generating content for this client..." />
        </CardContent>
      </Card>
    </div>
  );
};
