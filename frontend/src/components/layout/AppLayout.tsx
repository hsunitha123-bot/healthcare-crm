import { Outlet, useNavigate, useLocation } from "react-router-dom"
import { useState } from "react"
import { AppBar, Toolbar, Typography, IconButton, Box, useMediaQuery, useTheme, Drawer, Avatar, Menu, MenuItem, ListItemIcon, Divider } from "@mui/material"
import { Menu as MenuIcon, Dashboard, Chat, People, Analytics, Logout, Brightness4, Brightness7 } from "@mui/icons-material"
import Sidebar from "./Sidebar"
import { useAppDispatch, useAppSelector } from "../../store/hooks"
import { logout as logoutAction } from "../../store/slices/authSlice"

const DRAWER_WIDTH = 260

export default function AppLayout() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down("md"))
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const dispatch = useAppDispatch()
  const user = useAppSelector(s => s.auth.user)
  const navigate = useNavigate()
  const location = useLocation()
  const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true"

  const handleDrawerToggle = () => { if (isMobile) setMobileOpen(!mobileOpen); else setCollapsed(!collapsed) }

  const handleProfileMenu = (event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget)
  const handleProfileClose = () => setAnchorEl(null)
  const handleLogout = () => { dispatch(logoutAction()); navigate("/login"); handleProfileClose() }

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: <Dashboard /> },
    { path: "/interactions", label: "Interactions", icon: <Chat /> },
    { path: "/hcp", label: "HCP Directory", icon: <People /> },
    { path: "/analytics", label: "Analytics", icon: <Analytics /> },
  ]

  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem("darkMode") === "true")
  const toggleDarkMode = () => { const next = !darkMode; setDarkMode(next); localStorage.setItem("darkMode", next ? "true" : "false"); window.location.reload() }

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      {isDemoMode && (
        <Box
          sx={{
            position: "fixed",
            top: 8,
            right: 8,
            zIndex: (t) => t.zIndex.drawer + 100,
            bgcolor: "warning.main",
            color: "warning.contrastText",
            px: 2,
            py: 0.5,
            borderRadius: 1,
            fontSize: "0.75rem",
            fontWeight: 600,
            letterSpacing: 0.5,
          }}
        >
          DEMO MODE
        </Box>
      )}
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1, boxShadow: 1, bgcolor: "background.paper", color: "text.primary", top: 0 }}>
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Box display="flex" alignItems="center" gap={1}>
            <IconButton color="inherit" edge="start" onClick={handleDrawerToggle} sx={{ mr: 1 }}><MenuIcon /></IconButton>
            <Typography variant="h6" noWrap fontWeight={600} color="primary.main">Healthcare CRM</Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            <IconButton onClick={toggleDarkMode} size="small" color="inherit" aria-label="toggle dark mode">
              {darkMode ? <Brightness7 /> : <Brightness4 />}
            </IconButton>
            <IconButton onClick={handleProfileMenu} size="small" sx={{ ml: 2 }} aria-label="account menu">
              <Avatar sx={{ width: 32, height: 32, bgcolor: "primary.main" }}>{user?.name?.charAt(0) || "U"}</Avatar>
            </IconButton>
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleProfileClose} transformOrigin={{ horizontal: "right", vertical: "top" }} anchorOrigin={{ horizontal: "right", vertical: "bottom" }}>
              <MenuItem disabled><Typography variant="body2">{user?.name}</Typography><Typography variant="caption" color="text.secondary">{user?.email}</Typography></MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}><ListItemIcon><Logout fontSize="small" /></ListItemIcon>Logout</MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
      <Box component="nav" sx={{ width: { md: collapsed ? 72 : DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {isMobile ? (<Drawer variant="temporary" open={mobileOpen} onClose={handleDrawerToggle} ModalProps={{ keepMounted: true }} sx={{ "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}><Sidebar navItems={navItems} currentPath={location.pathname} collapsed={false} onNavigate={() => setMobileOpen(false)} /></Drawer>) : (<Box sx={{ width: collapsed ? 72 : DRAWER_WIDTH, position: "fixed", height: "100vh", borderRight: 1, borderColor: "divider" }}><Sidebar navItems={navItems} currentPath={location.pathname} collapsed={collapsed} onNavigate={() => {}} /></Box>)}
      </Box>
      <Box component="main" sx={{ flexGrow: 1, p: 3, width: { md: `calc(100% - ${collapsed && !isMobile ? 72 : DRAWER_WIDTH}px)` }, mt: "64px" }}><Outlet /></Box>
    </Box>
  )
}
