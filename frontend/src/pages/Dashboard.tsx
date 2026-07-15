import { useState, useEffect } from "react"
import { Container, Paper, Box, Typography, Card, CardContent, LinearProgress, Button } from "@mui/material"
import Grid from "@mui/material/Grid2"
import { People, Chat, TrendingUp, Schedule } from "@mui/icons-material"
import { analyticsApi } from "../services/api"
import { LoadingSpinner } from "../components/common/Loading"
import { formatDate } from "../utils/formatters"

export default function Dashboard() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { analyticsApi.dashboard().then(d => { setData(d); setLoading(false) }).catch(() => setLoading(false)) }, [])
  if (loading) return <LoadingSpinner label="Loading dashboard..." />
  const summary = data?.summary || {}
  const stats = [
    { title: "Total Interactions", value: summary.total_interactions || 0, icon: <Chat />, color: "#2563eb" },
    { title: "HCPs Visited", value: summary.total_hcps || 0, icon: <People />, color: "#16a34a" },
    { title: "This Week", value: summary.week_count || 0, icon: <TrendingUp />, color: "#d97706", subtitle: "interactions" },
    { title: "Today", value: summary.today_count || 0, icon: <Schedule />, color: "#7c3aed", subtitle: "interactions" },
  ]
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>Dashboard</Typography>
      <Typography color="text.secondary" mb={4}>Welcome back! Here's your activity overview.</Typography>
      <Grid container spacing={3}>
        {stats.map((s, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ height: "100%" }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" variant="body2" fontWeight={500} gutterBottom>{s.title}</Typography>
                    <Typography variant="h4" fontWeight={700} color={s.color}>{s.value}</Typography>
                    {s.subtitle && <Typography variant="caption" color="text.secondary">{s.subtitle}</Typography>}
                  </Box>
                  <Box sx={{ width: 56, height: 56, borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", bgcolor: `${s.color}15`, color: s.color }}>{s.icon}</Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={3} sx={{ mt: 0 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 3, borderRadius: 3, mt: 3 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>Recent Interactions</Typography>
            {data?.recent_interactions?.length === 0 ? (
              <Typography color="text.secondary">No recent interactions.</Typography>
            ) : (
              <Box>
                {(data?.recent_interactions || []).slice(0, 5).map((i: any) => (
                  <Box key={i.id} py={1.5} borderBottom="1px solid" borderColor="divider" display="flex" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="body2" fontWeight={500}>{i.hcp_name || "Unknown HCP"}</Typography>
                      <Typography variant="caption" color="text.secondary">{formatDate(i.visit_date)}</Typography>
                    </Box>
                    <Box display="flex" gap={1} alignItems="center">
                      <Typography variant="caption" color="text.secondary" sx={{ textTransform: "capitalize" }}>{i.interaction_type?.replace("_", " ")}</Typography>
                      <LinearProgress variant="determinate" value={i.sentiment === "very_positive" ? 100 : i.sentiment === "positive" ? 75 : i.sentiment === "neutral" ? 50 : i.sentiment === "negative" ? 25 : 10} sx={{ width: 60, height: 6, borderRadius: 3 }} color={i.sentiment === "positive" || i.sentiment === "very_positive" ? "success" : i.sentiment === "negative" || i.sentiment === "very_negative" ? "error" : "primary"} />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, borderRadius: 3, mt: { xs: 3, md: 3 } }}>
            <Typography variant="h6" fontWeight={600} mb={2}>Quick Actions</Typography>
            <Box display="flex" flexDirection="column" gap={1.5}>
              <Button variant="outlined" fullWidth href="/interactions/log" size="large" sx={{ justifyContent: "flex-start" }}>+ Log New Interaction</Button>
              <Button variant="outlined" fullWidth href="/interactions" size="large" sx={{ justifyContent: "flex-start" }}>View All Interactions</Button>
              <Button variant="outlined" fullWidth href="/hcp" size="large" sx={{ justifyContent: "flex-start" }}>Browse HCP Directory</Button>
              <Button variant="outlined" fullWidth href="/analytics" size="large" sx={{ justifyContent: "flex-start" }}>View Analytics</Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  )
}
