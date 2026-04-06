import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAdmin, fetchAdminClients } from "@/hooks/use-admin";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Users, FileText, Calendar, AlertTriangle, CheckSquare, Clock, TrendingUp, Zap, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

const Dashboard = () => {
  const { workspace } = useWorkspace();
  const { isAdmin, adminChecked } = useAdmin();
  const [stats, setStats] = useState({ clients: 0, postsToday: 0, scheduled: 0, published: 0, failed: 0, pending: 0 });
  const [recentPosts, setRecentPosts] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  useEffect(() => {
    if (!workspace || !adminChecked) return;

    const fetchData = async () => {
      let q = supabase.from("clients").select("id, business_name, status, created_at");
      if (!isAdmin) q = q.eq("workspace_id", workspace.id);
      const { data: clientsData } = await q;

      setClients(clientsData || []);

      const clientIds = (clientsData || []).map((c) => c.id);
      if (clientIds.length === 0) {
        setStats({ clients: clientsData?.length || 0, postsToday: 0, scheduled: 0, published: 0, failed: 0, pending: 0 });
        return;
      }

      const { data: posts } = await supabase
        .from("blog_posts")
        .select("id, title, status, scheduled_at, client_id, created_at")
        .in("client_id", clientIds)
        .order("created_at", { ascending: false })
        .limit(10);

      setRecentPosts(posts || []);

      const today = new Date().toISOString().split("T")[0];
      const todayPosts = (posts || []).filter((p) => p.created_at?.startsWith(today));

      setStats({
        clients: clientsData?.length || 0,
        postsToday: todayPosts.length,
        scheduled: (posts || []).filter((p) => p.status === "scheduled").length,
        published: (posts || []).filter((p) => p.status === "published").length,
        failed: (posts || []).filter((p) => p.status === "failed").length,
        pending: (posts || []).filter((p) => p.status === "pending_approval").length,
      });
    };

    fetchData();
  }, [workspace, isAdmin, adminChecked]);

  const getClientName = (clientId: string) => clients.find((c) => c.id === clientId)?.business_name || "Unknown";

  const handleGenerateNow = async (clientId: string) => {
    setGeneratingFor(clientId);
    try {
      const { data, error } = await supabase.functions.invoke("generate-weekly-posts", {
        body: { client_id: clientId },
      });
      if (error) throw error;
      toast.success(`Generated ${data?.results?.[0]?.posts_generated || 0} posts`);
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally {
      setGeneratingFor(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your blog automation engine</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Total Clients" value={stats.clients} icon={Users} />
        <StatCard title="Posts Today" value={stats.postsToday} icon={Zap} />
        <StatCard title="Scheduled" value={stats.scheduled} icon={Calendar} />
        <StatCard title="Published" value={stats.published} icon={TrendingUp} />
        <StatCard title="Failed" value={stats.failed} icon={AlertTriangle} />
        <StatCard title="Pending Approval" value={stats.pending} icon={CheckSquare} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Posts</CardTitle>
          </CardHeader>
          <CardContent>
            {recentPosts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No posts yet. Add clients and start generating.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentPosts.slice(0, 5).map((post) => (
                    <TableRow key={post.id}>
                      <TableCell className="font-medium text-sm max-w-[200px] truncate">{post.title}</TableCell>
                      <TableCell className="text-sm">{getClientName(post.client_id)}</TableCell>
                      <TableCell><StatusBadge status={post.status} /></TableCell>
                      <TableCell className="text-sm text-muted-foreground">{format(new Date(post.created_at), "MMM d")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Client Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {clients.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No clients yet. Add your first client to get started.</p>
            ) : (
              <div className="space-y-3">
                {clients.slice(0, 6).map((client) => (
                  <div key={client.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{client.business_name}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(client.created_at), "MMM d, yyyy")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={generatingFor === client.id}
                        onClick={() => handleGenerateNow(client.id)}
                      >
                        {generatingFor === client.id ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Sparkles className="h-3 w-3 mr-1" />}
                        Generate
                      </Button>
                      <StatusBadge status={client.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
