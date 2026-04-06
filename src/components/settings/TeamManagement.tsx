import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, UserPlus, Shield, Users, Eye, Pencil, Trash2, X, Check } from "lucide-react";

interface TeamMember {
  userId: string;
  email: string;
  fullName: string | null;
  role: string;
}

const roleBadgeMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  admin: { label: "Admin", variant: "default" },
  team_member: { label: "Team Member", variant: "secondary" },
  client_viewer: { label: "Client Viewer", variant: "outline" },
};

const roleIconMap: Record<string, React.ReactNode> = {
  admin: <Shield className="h-3.5 w-3.5" />,
  team_member: <Users className="h-3.5 w-3.5" />,
  client_viewer: <Eye className="h-3.5 w-3.5" />,
};

export const TeamManagement = () => {
  const { user } = useAuth();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviteRole, setInviteRole] = useState("team_member");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState("");

  useEffect(() => {
    const fetchTeam = async () => {
      const { data: roles } = await supabase.from("user_roles").select("user_id, role");
      if (!roles || roles.length === 0) { setTeamLoading(false); return; }

      const userIds = roles.map((r) => r.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      const members: TeamMember[] = roles.map((r) => {
        const profile = profiles?.find((p) => p.user_id === r.user_id);
        return {
          userId: r.user_id,
          email: r.user_id === user?.id ? user.email || "" : "",
          fullName: profile?.full_name || null,
          role: r.role,
        };
      });
      setTeamMembers(members);
      setTeamLoading(false);
    };
    fetchTeam();
  }, [user]);

  const handleInviteUser = async () => {
    if (!inviteEmail || !invitePassword) {
      toast.error("Email and password are required");
      return;
    }
    if (invitePassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setInviteLoading(true);
    try {
      const res = await supabase.functions.invoke("invite-user", {
        body: { email: inviteEmail, password: invitePassword, fullName: inviteName, role: inviteRole },
      });
      if (res.error) throw new Error(res.error.message);
      if (res.data?.error) throw new Error(res.data.error);

      toast.success(`User ${inviteEmail} created successfully`);
      setInviteEmail("");
      setInviteName("");
      setInvitePassword("");
      setInviteRole("team_member");
      setTeamMembers((prev) => [
        ...prev,
        { userId: res.data.userId, email: inviteEmail, fullName: inviteName || null, role: inviteRole },
      ]);
    } catch (err: any) {
      toast.error(err.message || "Failed to create user");
    } finally {
      setInviteLoading(false);
    }
  };

  const handleUpdateRole = async (userId: string) => {
    try {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: editRole as any })
        .eq("user_id", userId);
      if (error) throw error;
      setTeamMembers((prev) =>
        prev.map((m) => (m.userId === userId ? { ...m, role: editRole } : m))
      );
      toast.success("Role updated");
    } catch (err: any) {
      toast.error(err.message || "Failed to update role");
    } finally {
      setEditingUserId(null);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    if (userId === user?.id) {
      toast.error("You cannot remove yourself");
      return;
    }
    try {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", userId);
      if (error) throw error;
      setTeamMembers((prev) => prev.filter((m) => m.userId !== userId));
      toast.success("User removed");
    } catch (err: any) {
      toast.error(err.message || "Failed to remove user");
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <UserPlus className="h-4 w-4" /> Team Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add User Form */}
        <div className="space-y-4">
          <p className="text-sm font-medium">Add New User</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="invite-name">Full Name</Label>
              <Input id="invite-name" value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="Jane Smith" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-email">Email *</Label>
              <Input id="invite-email" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="user@agency.com" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="invite-password">Password *</Label>
              <Input id="invite-password" type="password" value={invitePassword} onChange={(e) => setInvitePassword(e.target.value)} placeholder="••••••••" minLength={6} required />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin — Full access</SelectItem>
                  <SelectItem value="team_member">Team Member — Manage content</SelectItem>
                  <SelectItem value="client_viewer">Client Viewer — View only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button size="sm" onClick={handleInviteUser} disabled={inviteLoading || !inviteEmail || !invitePassword}>
            {inviteLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
            Create User
          </Button>
        </div>

        <Separator />

        {/* Team Members List */}
        <div className="space-y-3">
          <p className="text-sm font-medium">Team Members</p>
          {teamLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : teamMembers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No team members yet.</p>
          ) : (
            <div className="space-y-2">
              {teamMembers.map((member) => {
                const badge = roleBadgeMap[member.role] || roleBadgeMap.team_member;
                const isEditing = editingUserId === member.userId;
                const isSelf = member.userId === user?.id;

                return (
                  <div key={member.userId} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                        {(member.fullName || member.email || "?").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{member.fullName || "Unnamed"}</p>
                        <p className="text-xs text-muted-foreground">{member.email || member.userId.slice(0, 8) + "..."}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isEditing ? (
                        <>
                          <Select value={editRole} onValueChange={setEditRole}>
                            <SelectTrigger className="w-[160px] h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="team_member">Team Member</SelectItem>
                              <SelectItem value="client_viewer">Client Viewer</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleUpdateRole(member.userId)}>
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingUserId(null)}>
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Badge variant={badge.variant} className="flex items-center gap-1">
                            {roleIconMap[member.role]}
                            {badge.label}
                          </Badge>
                          {!isSelf && (
                            <>
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditingUserId(member.userId); setEditRole(member.role); }}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleRemoveUser(member.userId)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
