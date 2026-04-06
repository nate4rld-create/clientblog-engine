import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAdmin, fetchAdminClients } from "@/hooks/use-admin";
import { StatCard } from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, FileText, CheckCircle, XCircle, Users, TrendingUp } from "lucide-react";

const Analytics = () => {
  const { workspace } = useWorkspace();
  const { isAdmin, adminChecked } = useAdmin();
  const [stats, setStats] = useState({ total: 0, published: 0, failed: 0, clients: 0, successRate: 0 });

  useEffect(() => {
    if (!workspace || !adminChecked) return;
    const fetch = async () => {
      const cl = await fetchAdminClients(isAdmin, workspace.id);
      const ids = (cl || []).map((c) => c.id);
      if (ids.length === 0) return;
      const { data: posts } = await supabase.from("blog_posts").select("status").in("client_id", ids);
      const total = posts?.length || 0;
      const published = posts?.filter((p) => p.status === "published").length || 0;
      const failed = posts?.filter((p) => p.status === "failed").length || 0;
      setStats({
        total,
        published,
        failed,
        clients: cl?.length || 0,
        successRate: total > 0 ? Math.round((published / total) * 100) : 0,
      });
    };
    fetch();
  }, [workspace, isAdmin, adminChecked]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">Performance overview</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Posts" value={stats.total} icon={FileText} />
        <StatCard title="Published" value={stats.published} icon={CheckCircle} />
        <StatCard title="Failed" value={stats.failed} icon={XCircle} />
        <StatCard title="Active Clients" value={stats.clients} icon={Users} />
        <StatCard title="Success Rate" value={`${stats.successRate}%`} icon={TrendingUp} />
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Performance Trends</CardTitle></CardHeader>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Detailed analytics charts will appear here as you generate and publish more content.
        </CardContent>
      </Card>
    </div>
  );
};

export default Analytics;
