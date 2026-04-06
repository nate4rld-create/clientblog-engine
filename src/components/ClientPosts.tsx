import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { FileText, Plus, Loader2, Sparkles, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export const ClientPosts = ({ clientId }: { clientId: string }) => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const fetchPosts = async () => {
    const { data } = await supabase.from("blog_posts").select("*").eq("client_id", clientId).order("created_at", { ascending: false });
    setPosts(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchPosts(); }, [clientId]);

  const createDraft = async () => {
    const { error } = await supabase.from("blog_posts").insert({
      client_id: clientId,
      title: "Untitled Draft",
      status: "draft",
    });
    if (error) toast.error("Failed to create draft");
    else { toast.success("Draft created"); fetchPosts(); }
  };

  const generateBlogs = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-weekly-posts", {
        body: { client_id: clientId },
      });
      if (error) throw error;
      toast.success(`Generated ${data?.results?.[0]?.posts_generated || ""} blog posts`);
      fetchPosts();
    } catch (err: any) {
      toast.error(err.message || "Failed to generate blogs");
    } finally {
      setGenerating(false);
    }
  };
  const deletePost = async (postId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("blog_posts").delete().eq("id", postId);
    if (error) toast.error("Failed to delete post");
    else { toast.success("Post deleted"); fetchPosts(); }
  };


  if (posts.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No posts yet"
        description="Generate AI blog posts or create a manual draft."
        action={
          <div className="flex gap-2">
            <Button onClick={generateBlogs} disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              Generate Blogs
            </Button>
            <Button variant="outline" onClick={createDraft}><Plus className="h-4 w-4 mr-2" />Create Draft</Button>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button size="sm" onClick={generateBlogs} disabled={generating}>
          {generating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
          Generate Blogs
        </Button>
        <Button size="sm" variant="outline" onClick={createDraft}><Plus className="h-4 w-4 mr-1" />New Draft</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Scheduled</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {posts.map((post) => (
            <TableRow key={post.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/posts/${post.id}`)}>
              <TableCell className="font-medium text-sm">{post.title}</TableCell>
              <TableCell><StatusBadge status={post.status} /></TableCell>
              <TableCell className="text-sm text-muted-foreground">{post.scheduled_at ? format(new Date(post.scheduled_at), "MMM d, h:mm a") : "—"}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{format(new Date(post.created_at), "MMM d, yyyy")}</TableCell>
              <TableCell>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={(e) => deletePost(post.id, e)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};