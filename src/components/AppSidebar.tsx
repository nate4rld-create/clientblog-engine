import {
  LayoutDashboard, Users, FileText, Calendar, CheckSquare, Settings, Zap, BookOpen, Link2, BarChart3, Lightbulb,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import { useAdmin } from "@/hooks/use-admin";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, useSidebar,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard, adminOnly: false },
  { title: "Clients", url: "/clients", icon: Users, adminOnly: false },
  { title: "Content Library", url: "/content", icon: FileText, adminOnly: false },
  { title: "Calendar", url: "/calendar", icon: Calendar, adminOnly: false },
  { title: "Approvals", url: "/approvals", icon: CheckSquare, adminOnly: false },
];

const manageItems = [
  { title: "Topics Engine", url: "/topics", icon: Lightbulb, adminOnly: true },
  { title: "Integrations", url: "/integrations", icon: Link2, adminOnly: true },
  { title: "Analytics", url: "/analytics", icon: BarChart3, adminOnly: false },
  { title: "Publish Logs", url: "/logs", icon: BookOpen, adminOnly: true },
  { title: "Settings", url: "/settings", icon: Settings, adminOnly: false },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { isAdmin } = useAdmin();
  const isActive = (path: string) => location.pathname === path || (path !== "/" && location.pathname.startsWith(path));

  const renderItems = (items: typeof mainItems) => (
    <SidebarMenu>
      {items
        .filter((item) => !item.adminOnly || isAdmin)
        .map((item) => (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton asChild isActive={isActive(item.url)}>
              <NavLink to={item.url} end={item.url === "/"} activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium">
                <item.icon className="h-4 w-4" />
                {!collapsed && <span>{item.title}</span>}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
    </SidebarMenu>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-primary-foreground" />
          </div>
          {!collapsed && <span className="font-semibold text-sm">ClientBlog Engine</span>}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main</SidebarGroupLabel>
          <SidebarGroupContent>{renderItems(mainItems)}</SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Manage</SidebarGroupLabel>
          <SidebarGroupContent>{renderItems(manageItems)}</SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
