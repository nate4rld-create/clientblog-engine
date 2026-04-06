import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusType = "active" | "paused" | "approval_required" | "integration_error" | "archived" |
  "queued" | "generating" | "draft" | "pending_approval" | "approved" | "scheduled" | "publishing" | "published" | "failed" |
  "connected" | "not_configured" | "error" | string;

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/15 text-success border-success/30" },
  paused: { label: "Paused", className: "bg-warning/15 text-warning border-warning/30" },
  approval_required: { label: "Approval Required", className: "bg-info/15 text-info border-info/30" },
  integration_error: { label: "Integration Error", className: "bg-destructive/15 text-destructive border-destructive/30" },
  archived: { label: "Archived", className: "bg-muted text-muted-foreground border-border" },
  queued: { label: "Queued", className: "bg-muted text-muted-foreground border-border" },
  generating: { label: "Generating", className: "bg-info/15 text-info border-info/30" },
  draft: { label: "Draft", className: "bg-muted text-muted-foreground border-border" },
  pending_approval: { label: "Pending Approval", className: "bg-warning/15 text-warning border-warning/30" },
  approved: { label: "Approved", className: "bg-success/15 text-success border-success/30" },
  scheduled: { label: "Scheduled", className: "bg-info/15 text-info border-info/30" },
  publishing: { label: "Publishing", className: "bg-info/15 text-info border-info/30" },
  published: { label: "Published", className: "bg-success/15 text-success border-success/30" },
  failed: { label: "Failed", className: "bg-destructive/15 text-destructive border-destructive/30" },
  connected: { label: "Connected", className: "bg-success/15 text-success border-success/30" },
  not_configured: { label: "Not Configured", className: "bg-muted text-muted-foreground border-border" },
  error: { label: "Error", className: "bg-destructive/15 text-destructive border-destructive/30" },
};

export const StatusBadge = ({ status }: { status: StatusType }) => {
  const config = statusConfig[status] || { label: status, className: "bg-muted text-muted-foreground border-border" };
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", config.className)}>
      {config.label}
    </Badge>
  );
};
