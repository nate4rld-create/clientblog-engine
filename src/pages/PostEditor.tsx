import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Save, Loader2, Eye, Pencil, Check, X, Calendar } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import type { Json } from "@/integrations/supabase/types";

interface FaqItem {
  question: string;
  answer: string;
}

const PostEditor = () => {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<any>(null);
  const [clientName, setClientName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("editor");

  const [form, setForm] = useState({
    title: "",
    slug: "",
    meta_title: "",
    meta_description: "",
    excerpt: "",
    body: "",
    cta_section: "",
    categories: "",
    tags: "",
    faq_section: [] as FaqItem[],
    status: "draft" as string,
    scheduled_at: "",
  });

  useEffect(() => {
    if (!postId) return;
    const fetchPost = async () => {
      const { data } = await supabase.from("blog_posts").select("*").eq("id", postId).single();
      if (!data) { setLoading(false); return; }
      setPost(data);

      const faq: FaqItem[] = Array.isArray(data.faq_section)
        ? (data.faq_section as any[]).map((f: any) => ({ question: f.question || "", answer: f.answer || "" }))
        : [];

      setForm({
        title: data.title || "",
        slug: data.slug || "",
        meta_title: data.meta_title || "",
        meta_description: data.meta_description || "",
        excerpt: data.excerpt || "",
        body: data.body || "",
        cta_section: data.cta_section || "",
        categories: (data.categories || []).join(", "),
        tags: (data.tags || []).join(", "),
        faq_section: faq,
        status: data.status,
        scheduled_at: data.scheduled_at ? data.scheduled_at.slice(0, 16) : "",
      });

      // Fetch client name
      const { data: client } = await supabase.from("clients").select("business_name").eq("id", data.client_id).single();
      if (client) setClientName(client.business_name);
      setLoading(false);
    };
    fetchPost();
  }, [postId]);

  const handleSave = async () => {
    setSaving(true);
    const faqJson: Json = form.faq_section.map(f => ({ question: f.question, answer: f.answer }));
    const { error } = await supabase.from("blog_posts").update({
      title: form.title,
      slug: form.slug,
      meta_title: form.meta_title,
      meta_description: form.meta_description,
      excerpt: form.excerpt,
      body: form.body,
      cta_section: form.cta_section,
      categories: form.categories ? form.categories.split(",").map(s => s.trim()) : [],
      tags: form.tags ? form.tags.split(",").map(s => s.trim()) : [],
      faq_section: faqJson,
      status: form.status as any,
      scheduled_at: form.scheduled_at || null,
    }).eq("id", postId!);
    if (error) toast.error("Failed to save");
    else toast.success("Post saved");
    setSaving(false);
  };

  const handleApprove = async () => {
    await supabase.from("blog_posts").update({ status: "approved" as any, approval_status: "approved" }).eq("id", postId!);
    setForm(f => ({ ...f, status: "approved" }));
    setPost((p: any) => ({ ...p, status: "approved", approval_status: "approved" }));
    toast.success("Post approved");
  };

  const handleReject = async () => {
    await supabase.from("blog_posts").update({ status: "draft" as any, approval_status: "rejected" }).eq("id", postId!);
    setForm(f => ({ ...f, status: "draft" }));
    setPost((p: any) => ({ ...p, status: "draft", approval_status: "rejected" }));
    toast.success("Post rejected, moved to drafts");
  };

  const addFaq = () => setForm(f => ({ ...f, faq_section: [...f.faq_section, { question: "", answer: "" }] }));
  const removeFaq = (i: number) => setForm(f => ({ ...f, faq_section: f.faq_section.filter((_, idx) => idx !== i) }));
  const updateFaq = (i: number, field: "question" | "answer", val: string) => {
    setForm(f => ({ ...f, faq_section: f.faq_section.map((faq, idx) => idx === i ? { ...faq, [field]: val } : faq) }));
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (!post) return <div className="text-center py-20 text-muted-foreground">Post not found</div>;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="h-4 w-4" /></Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight line-clamp-1">{form.title || "Untitled"}</h1>
            <p className="text-sm text-muted-foreground">{clientName} · {post.created_at ? format(new Date(post.created_at), "MMM d, yyyy") : ""}</p>
          </div>
          <StatusBadge status={form.status} />
        </div>
        <div className="flex gap-2">
          {(form.status === "pending_approval") && (
            <>
              <Button size="sm" variant="outline" onClick={handleReject}><X className="h-4 w-4 mr-1" />Reject</Button>
              <Button size="sm" variant="default" onClick={handleApprove}><Check className="h-4 w-4 mr-1" />Approve</Button>
            </>
          )}
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}Save
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="editor"><Pencil className="h-3.5 w-3.5 mr-1.5" />Editor</TabsTrigger>
          <TabsTrigger value="preview"><Eye className="h-3.5 w-3.5 mr-1.5" />Preview</TabsTrigger>
          <TabsTrigger value="seo"><Calendar className="h-3.5 w-3.5 mr-1.5" />SEO & Meta</TabsTrigger>
        </TabsList>

        {/* Editor Tab */}
        <TabsContent value="editor" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base">Content</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Excerpt</Label>
                    <Textarea value={form.excerpt} onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))} rows={2} />
                  </div>
                  <div className="space-y-2">
                    <Label>Body (HTML)</Label>
                    <Textarea
                      value={form.body}
                      onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
                      rows={20}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Call to Action</Label>
                    <Textarea value={form.cta_section} onChange={e => setForm(f => ({ ...f, cta_section: e.target.value }))} rows={3} />
                  </div>
                </CardContent>
              </Card>

              {/* FAQ Section */}
              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-base">FAQ Section</CardTitle>
                  <Button size="sm" variant="outline" onClick={addFaq}>+ Add FAQ</Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {form.faq_section.length === 0 && <p className="text-sm text-muted-foreground">No FAQ items</p>}
                  {form.faq_section.map((faq, i) => (
                    <div key={i} className="space-y-2 p-3 rounded-md border">
                      <div className="flex justify-between items-start">
                        <Label className="text-xs text-muted-foreground">Question {i + 1}</Label>
                        <Button size="sm" variant="ghost" onClick={() => removeFaq(i)}><X className="h-3 w-3" /></Button>
                      </div>
                      <Input value={faq.question} onChange={e => updateFaq(i, "question", e.target.value)} placeholder="Question" />
                      <Textarea value={faq.answer} onChange={e => updateFaq(i, "answer", e.target.value)} placeholder="Answer" rows={2} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {post.featured_image_url && (
                <Card>
                  <CardHeader className="pb-3"><CardTitle className="text-base">Featured Image</CardTitle></CardHeader>
                  <CardContent>
                    <img
                      src={post.featured_image_url}
                      alt={form.title}
                      className="w-full h-auto rounded-md object-cover"
                    />
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-base">Settings</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="pending_approval">Pending Approval</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Scheduled At</Label>
                    <Input type="datetime-local" value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Slug</Label>
                    <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Categories (comma-separated)</Label>
                    <Input value={form.categories} onChange={e => setForm(f => ({ ...f, categories: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Tags (comma-separated)</Label>
                    <Input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Preview Tab */}
        <TabsContent value="preview" className="mt-4">
          <Card>
            <CardContent className="p-6 lg:p-10 max-w-3xl mx-auto">
              <article className="prose prose-sm dark:prose-invert max-w-none">
                {post.featured_image_url && (
                  <img
                    src={post.featured_image_url}
                    alt={form.title}
                    className="w-full h-auto rounded-lg mb-6 object-cover max-h-[400px]"
                  />
                )}
                <h1 className="text-2xl font-bold mb-2">{form.title}</h1>
                {form.excerpt && <p className="text-muted-foreground italic border-l-4 border-primary/30 pl-4 mb-6">{form.excerpt}</p>}
                <div dangerouslySetInnerHTML={{ __html: form.body }} />
                {form.faq_section.length > 0 && (
                  <div className="mt-8">
                    <h2 className="text-xl font-semibold mb-4">Frequently Asked Questions</h2>
                    {form.faq_section.map((faq, i) => (
                      <div key={i} className="mb-4">
                        <h3 className="font-medium text-base">{faq.question}</h3>
                        <p className="text-muted-foreground">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
                {form.cta_section && (
                  <div className="mt-8 p-6 rounded-lg bg-primary/5 border border-primary/20">
                    <p className="font-medium">{form.cta_section}</p>
                  </div>
                )}
              </article>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SEO Tab */}
        <TabsContent value="seo" className="mt-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">SEO Metadata</CardTitle></CardHeader>
            <CardContent className="space-y-4 max-w-2xl">
              <div className="space-y-2">
                <Label>Meta Title <span className="text-xs text-muted-foreground">({form.meta_title.length}/60)</span></Label>
                <Input value={form.meta_title} onChange={e => setForm(f => ({ ...f, meta_title: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Meta Description <span className="text-xs text-muted-foreground">({form.meta_description.length}/160)</span></Label>
                <Textarea value={form.meta_description} onChange={e => setForm(f => ({ ...f, meta_description: e.target.value }))} rows={3} />
              </div>
              {/* Google Preview */}
              <div className="mt-6">
                <Label className="text-xs text-muted-foreground mb-2 block">Google Search Preview</Label>
                <div className="p-4 rounded-lg border bg-background">
                  <p className="text-primary text-lg leading-tight hover:underline cursor-pointer">{form.meta_title || form.title}</p>
                  <p className="text-sm text-green-700 dark:text-green-400 mt-0.5">example.com/{form.slug || "post"}</p>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{form.meta_description || form.excerpt}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PostEditor;
