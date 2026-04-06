import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FileText, Search, MoreHorizontal, Copy } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

const ContentLibrary = () => {
  const navigate = useNavigate();
  const { workspace } = useWorkspace();
  const [posts, setPosts] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");

  useEffect(() => {
    if (!workspace) return;
    const fetchData = async () => {
      // Check admin role
      const { data: { user } } = await supabase.auth.getUser();
      let admin = false;
      if (user) {
        const { data: roleData } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
        admin = !!roleData;
      }

      let clientQuery = supabase.from("clients").select("id, business_name");
      if (!admin) clientQuery = clientQuery.eq("workspace_id", workspace.id);
      const { data: cl } = await clientQuery;
      setClients(cl || []);

      const ids = (cl || []).map((c) => c.id);
      if (ids.length === 0) return;
      let q = supabase.from("blog_posts").select("*").in("client_id", ids).order("created_at", { ascending: false });
      if (statusFilter !== "all") q = q.eq("status", statusFilter as any);
      if (clientFilter !== "all") q = q.eq("client_id", clientFilter);
      const { data } = await q;
      setPosts(data || []);
    };
    fetchData();
  }, [workspace, statusFilter, clientFilter]);

  const filtered = posts.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));
  const getClientName = (id: string) => clients.find((c) => c.id === id)?.business_name || "Unknown";

  const handleRepost = async (e: React.MouseEvent, post: any) => {
    e.stopPropagation();
    const { error } = await supabase.from("blog_posts").update({
      status: "scheduled" as const,
      scheduled_at: new Date().toISOString(),
      published_at: null,
      platform_post_id: null,
      published_url: null,
    }).eq("id", post.id);
    if (error) {
      toast.error("Failed to requeue post");
    } else {
      toast.success("Post re-queued for publishing");
      setPosts((prev) => prev.map((p) => p.id === post.id ? { ...p, status: "scheduled", scheduled_at: new Date().toISOString() } : p));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Content Library</h1>
        <p className="text-sm text-muted-foreground">All blog posts across clients</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search posts..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="pending_approval">Pending</SelectItem>
          </SelectContent>
        </Select>
        <Select value={clientFilter} onValueChange={setClientFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Client" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No posts found" description="Content will appear here once you start generating blog posts." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Scheduled</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((post) => (
              <TableRow key={post.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/posts/${post.id}`)}>
                <TableCell className="font-medium text-sm max-w-[250px] truncate text-primary hover:underline">{post.title}</TableCell>
                <TableCell className="text-sm">{getClientName(post.client_id)}</TableCell>
                <TableCell><StatusBadge status={post.status} /></TableCell>
                <TableCell className="text-sm text-muted-foreground">{post.scheduled_at ? format(new Date(post.scheduled_at), "MMM d, h:mm a") : "—"}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{format(new Date(post.created_at), "MMM d")}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => handleRepost(e, post)}>
                        <Copy className="mr-2 h-4 w-4" /> Repost
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default ContentLibrary;
