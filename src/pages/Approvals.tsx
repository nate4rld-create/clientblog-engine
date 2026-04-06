import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAdmin, fetchAdminClients } from "@/hooks/use-admin";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { CheckSquare, Check, X, Eye } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const Approvals = () => {
  const { workspace } = useWorkspace();
  const { isAdmin, adminChecked } = useAdmin();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);

  useEffect(() => {
    if (!workspace || !adminChecked) return;
    const fetch = async () => {
      const cl = await fetchAdminClients(isAdmin, workspace.id);
      setClients(cl || []);
      const ids = (cl || []).map((c) => c.id);
      if (ids.length === 0) return;
      const { data } = await supabase.from("blog_posts").select("*").in("client_id", ids).eq("status", "pending_approval").order("created_at", { ascending: false });
      setPosts(data || []);
    };
    fetch();
  }, [workspace, isAdmin, adminChecked]);

  const getClientName = (id: string) => clients.find((c) => c.id === id)?.business_name || "Unknown";

  const handleApprove = async (postId: string) => {
    await supabase.from("blog_posts").update({ status: "approved" as any, approval_status: "approved" }).eq("id", postId);
    setPosts(posts.filter((p) => p.id !== postId));
    toast.success("Post approved");
  };

  const handleReject = async (postId: string) => {
    await supabase.from("blog_posts").update({ status: "draft" as any, approval_status: "rejected" }).eq("id", postId);
    setPosts(posts.filter((p) => p.id !== postId));
    toast.success("Post rejected, moved back to drafts");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Approvals</h1>
        <p className="text-sm text-muted-foreground">{posts.length} posts pending review</p>
      </div>

      {posts.length === 0 ? (
        <EmptyState icon={CheckSquare} title="All caught up" description="No posts pending approval right now." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="font-medium text-sm">{post.title}</TableCell>
                <TableCell className="text-sm">{getClientName(post.client_id)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{format(new Date(post.created_at), "MMM d, yyyy")}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => navigate(`/posts/${post.id}`)}><Eye className="h-4 w-4 mr-1" />View</Button>
                    <Button size="sm" variant="outline" onClick={() => handleReject(post.id)}><X className="h-4 w-4 mr-1" />Reject</Button>
                    <Button size="sm" onClick={() => handleApprove(post.id)}><Check className="h-4 w-4 mr-1" />Approve</Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default Approvals;
