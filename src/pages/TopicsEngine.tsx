import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb, Plus, Loader2, Check, RotateCcw, Pencil, Trash2, X, Save } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

const TopicsEngine = () => {
  const { workspace } = useWorkspace();
  const [topics, setTopics] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [selectedClient, setSelectedClient] = useState("all");
  const [newTopic, setNewTopic] = useState("");
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const fetchTopics = async () => {
    if (!workspace) return;
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    let admin = false;
    if (user) {
      const { data: roleData } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      admin = !!roleData;
    }
    setIsAdmin(admin);

    let clientQuery = supabase.from("clients").select("id, business_name");
    if (!admin) clientQuery = clientQuery.eq("workspace_id", workspace.id);
    const { data: cl } = await clientQuery;
    setClients(cl || []);

    const ids = (cl || []).map((c) => c.id);
    if (ids.length === 0) { setLoading(false); return; }
    let q = supabase.from("topics_queue").select("*").in("client_id", ids).order("priority", { ascending: false });
    if (selectedClient !== "all") q = q.eq("client_id", selectedClient);
    const { data } = await q;
    setTopics(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchTopics();
  }, [workspace, selectedClient]);

  const addTopic = async () => {
    if (!newTopic.trim() || selectedClient === "all") { toast.error("Select a client and enter a topic"); return; }
    const { error } = await supabase.from("topics_queue").insert({ client_id: selectedClient, topic: newTopic });
    if (error) toast.error("Failed to add topic");
    else { toast.success("Topic added"); setNewTopic(""); fetchTopics(); }
  };

  const toggleUsed = async (id: string, currentlyUsed: boolean) => {
    const { error } = await supabase.from("topics_queue").update({ used: !currentlyUsed }).eq("id", id);
    if (error) toast.error("Failed to update topic");
    else setTopics(topics.map((t) => t.id === id ? { ...t, used: !currentlyUsed } : t));
  };

  const deleteTopic = async (id: string) => {
    const { error } = await supabase.from("topics_queue").delete().eq("id", id);
    if (error) toast.error("Failed to delete topic");
    else { toast.success("Topic deleted"); setTopics(topics.filter((t) => t.id !== id)); }
  };

  const startEdit = (topic: any) => {
    setEditingId(topic.id);
    setEditText(topic.topic);
  };

  const saveEdit = async () => {
    if (!editingId || !editText.trim()) return;
    const { error } = await supabase.from("topics_queue").update({ topic: editText.trim() }).eq("id", editingId);
    if (error) toast.error("Failed to update topic");
    else {
      setTopics(topics.map((t) => t.id === editingId ? { ...t, topic: editText.trim() } : t));
      toast.success("Topic updated");
    }
    setEditingId(null);
    setEditText("");
  };

  const getClientName = (id: string) => clients.find((c) => c.id === id)?.business_name || "";

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Topics Engine</h1>
        <p className="text-sm text-muted-foreground">Manage topic queue for blog generation</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <Select value={selectedClient} onValueChange={setSelectedClient}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Select client" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex gap-2 flex-1 max-w-md">
          <Input value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="Enter a topic idea..." onKeyDown={(e) => e.key === "Enter" && addTopic()} />
          <Button onClick={addTopic} disabled={selectedClient === "all"}><Plus className="h-4 w-4 mr-1" />Add</Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : topics.length === 0 ? (
        <EmptyState icon={Lightbulb} title="No topics yet" description="Add topics to the queue to fuel AI blog generation." />
      ) : (
        <div className="space-y-2">
          {topics.map((topic) => (
            <Card key={topic.id} className={topic.used ? "opacity-60 border-dashed" : ""}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {editingId === topic.id ? (
                    <div className="flex gap-2 items-center">
                      <Input
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                        className="h-8"
                        autoFocus
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={saveEdit}><Save className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setEditingId(null)}><X className="h-4 w-4" /></Button>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-medium truncate">{topic.topic}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-muted-foreground">{getClientName(topic.client_id)}</p>
                        {topic.category && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{topic.category}</Badge>}
                        {topic.used && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Used</Badge>}
                      </div>
                    </>
                  )}
                </div>
                {editingId !== topic.id && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(topic)} title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => toggleUsed(topic.id, !!topic.used)}
                      title={topic.used ? "Mark unused" : "Mark used"}
                    >
                      {topic.used ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteTopic(topic.id)} title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default TopicsEngine;
