import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAdmin, fetchAdminClients } from "@/hooks/use-admin";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/EmptyState";
import { BookOpen, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { format } from "date-fns";

const PublishLogs = () => {
  const { workspace } = useWorkspace();
  const { isAdmin, adminChecked } = useAdmin();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace || !adminChecked) return;
    const fetch = async () => {
      const cl = await fetchAdminClients(isAdmin, workspace.id);
      const ids = (cl || []).map((c) => c.id);
      if (ids.length === 0) { setLoading(false); return; }
      const { data } = await supabase.from("publish_logs").select("*").in("client_id", ids).order("created_at", { ascending: false }).limit(100);
      setLogs((data || []).map((l) => ({ ...l, client_name: cl?.find((c) => c.id === l.client_id)?.business_name || "" })));
      setLoading(false);
    };
    fetch();
  }, [workspace, isAdmin, adminChecked]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Publish Logs</h1>
        <p className="text-sm text-muted-foreground">Publishing activity and errors</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : logs.length === 0 ? (
        <EmptyState icon={BookOpen} title="No logs yet" description="Publish logs will appear here when posts are published." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Error</TableHead>
              <TableHead>Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="text-sm">{log.client_name}</TableCell>
                <TableCell className="text-sm">{log.action}</TableCell>
                <TableCell><StatusBadge status={log.status} /></TableCell>
                <TableCell className="text-sm text-destructive max-w-[200px] truncate">{log.error_message || "—"}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{format(new Date(log.created_at), "MMM d, h:mm a")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default PublishLogs;
