import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAdmin, fetchAdminClients } from "@/hooks/use-admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from "date-fns";

const ContentCalendar = () => {
  const { workspace } = useWorkspace();
  const { isAdmin, adminChecked } = useAdmin();
  const [posts, setPosts] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [clientFilter, setClientFilter] = useState("all");

  useEffect(() => {
    if (!workspace || !adminChecked) return;
    const fetch = async () => {
      const cl = await fetchAdminClients(isAdmin, workspace.id);
      setClients(cl || []);
      const ids = (cl || []).map((c) => c.id);
      if (ids.length === 0) return;
      const start = startOfMonth(currentMonth).toISOString();
      const end = endOfMonth(currentMonth).toISOString();
      let q = supabase.from("blog_posts").select("*").in("client_id", ids)
        .or(`scheduled_at.gte.${start},created_at.gte.${start}`)
        .or(`scheduled_at.lte.${end},created_at.lte.${end}`);
      if (clientFilter !== "all") q = q.eq("client_id", clientFilter);
      const { data } = await q;
      setPosts(data || []);
    };
    fetch();
  }, [workspace, currentMonth, clientFilter, isAdmin, adminChecked]);

  const days = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const getClientName = (id: string) => clients.find((c) => c.id === id)?.business_name || "";

  const getPostsForDay = (day: Date) => posts.filter((p) => {
    const date = p.scheduled_at ? new Date(p.scheduled_at) : new Date(p.created_at);
    return isSameDay(date, day);
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Content Calendar</h1>
          <p className="text-sm text-muted-foreground">Schedule and track blog posts</p>
        </div>
        <Select value={clientFilter} onValueChange={setClientFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Client" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}><ChevronLeft className="h-4 w-4" /></Button>
            <CardTitle className="text-base">{format(currentMonth, "MMMM yyyy")}</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="bg-muted p-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
            ))}
            {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="bg-card p-2 min-h-[80px]" />
            ))}
            {days.map((day) => {
              const dayPosts = getPostsForDay(day);
              return (
                <div key={day.toISOString()} className="bg-card p-2 min-h-[80px]">
                  <p className="text-xs font-medium text-muted-foreground mb-1">{format(day, "d")}</p>
                  <div className="space-y-1">
                    {dayPosts.slice(0, 3).map((post) => (
                      <div key={post.id} className="text-xs p-1 rounded bg-primary/10 truncate" title={post.title}>
                        <span className="font-medium">{getClientName(post.client_id)}</span>
                        <span className="text-muted-foreground ml-1">{post.title}</span>
                      </div>
                    ))}
                    {dayPosts.length > 3 && <p className="text-xs text-muted-foreground">+{dayPosts.length - 3} more</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentCalendar;
