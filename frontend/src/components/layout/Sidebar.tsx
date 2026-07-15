import { List, ListItem, ListItemButton, ListItemIcon, ListItemText, Tooltip, Box, Typography } from "@mui/material"
import { useNavigate } from "react-router-dom"

interface NavItem { path: string; label: string; icon: React.ReactNode }

interface SidebarProps { navItems: NavItem[]; currentPath: string; collapsed: boolean; onNavigate: () => void }

export default function Sidebar({ navItems, currentPath, collapsed, onNavigate }: SidebarProps) {
  const navigate = useNavigate()
  const handleClick = (path: string) => { navigate(path); onNavigate() }
  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", bgcolor: "background.paper" }}>
      <Box sx={{ p: collapsed ? 1.5 : 2, display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start", gap: 1, borderBottom: 1, borderColor: "divider" }}>
        <Typography variant="h6" fontWeight={700} color="primary.main" sx={{ display: collapsed ? "none" : "block" }}>HC CRM</Typography>
      </Box>
      <List sx={{ flexGrow: 1, px: 1, py: 2 }}>
        {navItems.map((item) => {
          const active = currentPath === item.path || currentPath.startsWith(item.path + "/")
          return (<ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}><Tooltip title={collapsed ? item.label : ""} placement="right"><ListItemButton selected={active} onClick={() => handleClick(item.path)} sx={{ borderRadius: 2, minHeight: 48, justifyContent: collapsed ? "center" : "initial", px: collapsed ? 1.5 : 2 }}><ListItemIcon sx={{ minWidth: collapsed ? 0 : 40, color: active ? "primary.main" : "inherit" }}>{item.icon}</ListItemIcon>{!collapsed && <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: active ? 600 : 400 }} />}</ListItemButton></Tooltip></ListItem>)
        })}
      </List>
    </Box>
  )
}
