import { useState, useEffect } from "react"
import { Container, Typography, Box, Paper, Card, CardContent, Tabs, Tab, Chip } from "@mui/material"
import Grid from "@mui/material/Grid2"
import { analyticsApi } from "../services/api"
import { LoadingSpinner } from "../components/common/Loading"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts"

const COLORS = ["#2563eb", "#16a34a", "#d97706", "#dc2626", "#7c3aed"]

export default function Analytics() {
  const [tab, setTab] = useState(0)
  const [dashboard, setDashboard] = useState<any>(null)
  const [trends, setTrends] = useState<any>(null)
  const [sentiment, setSentiment] = useState<any>(null)
  const [topHcps, setTopHcps] = useState<any>(null)
  const [popularProducts, setPopularProducts] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { let mounted = true; Promise.all([analyticsApi.dashboard(), analyticsApi.trends(30), analyticsApi.sentiment(), analyticsApi.topHcps(10), analyticsApi.popularProducts(10)]).then(([d, t, s, h, p]) => { if (mounted) { setDashboard(d); setTrends(t); setSentiment(s); setTopHcps(h); setPopularProducts(p); setLoading(false) } }).catch(() => setLoading(false)); return () => { mounted = false } }, [])
  if (loading) return <LoadingSpinner label="Loading analytics..." />
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>Analytics</Typography>
      <Paper sx={{ mb: 3, borderRadius: 2 }}><Tabs value={tab} onChange={(_, v) => setTab(v)}><Tab label="Overview" /><Tab label="Trends" /><Tab label="Insights" /></Tabs></Paper>
      {tab === 0 && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Typography color="text.secondary" variant="body2">Total Interactions</Typography>
                <Typography variant="h3" fontWeight={700}>{dashboard?.summary?.total_interactions || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Typography color="text.secondary" variant="body2">HCPs Visited</Typography>
                <Typography variant="h3" fontWeight={700}>{dashboard?.summary?.total_hcps || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Typography color="text.secondary" variant="body2">This Week</Typography>
                <Typography variant="h3" fontWeight={700}>{dashboard?.summary?.week_count || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Typography color="text.secondary" variant="body2">This Month</Typography>
                <Typography variant="h3" fontWeight={700}>{dashboard?.summary?.month_count || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 8 }} sx={{ mt: 3 }}>
            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" fontWeight={600} mb={2}>Interaction Trends (30 days)</Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={trends?.trends || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }} sx={{ mt: { xs: 3, md: 0 } }}>
            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" fontWeight={600} mb={2}>Sentiment Distribution</Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={sentiment?.distribution || []} dataKey="count" nameKey="sentiment" cx="50%" cy="50%" outerRadius={100} label>
                    {sentiment?.distribution?.map((_: any, index: number) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
        </Grid>
      )}
      {tab === 1 && (<Paper sx={{ p: 3, borderRadius: 3 }}><Typography variant="h6" fontWeight={600} mb={2}>Top HCPs by Interaction Count</Typography>{topHcps?.top_hcps?.length === 0 ? <Typography color="text.secondary">No data available.</Typography> : <Box>{topHcps?.top_hcps?.map((h: any) => (<Box key={h.hcp_id} py={1.5} borderBottom="1px solid" borderColor="divider" display="flex" justifyContent="space-between"><Box><Typography fontWeight={500}>{h.name}</Typography><Typography variant="caption" color="text.secondary">{h.hospital}</Typography></Box><Chip label={`${h.interaction_count} interactions`} size="small" /></Box>))}</Box>}</Paper>)}
      {tab === 2 && (<Paper sx={{ p: 3, borderRadius: 3 }}><Typography variant="h6" fontWeight={600} mb={2}>Popular Products</Typography>{popularProducts?.products?.length === 0 ? <Typography color="text.secondary">No data available.</Typography> : <Box>{popularProducts?.products?.map((p: any) => (<Box key={p.product_name} py={1.5} borderBottom="1px solid" borderColor="divider" display="flex" justifyContent="space-between"><Typography>{p.product_name}</Typography><Chip label={`${p.count} mentions`} size="small" /></Box>))}</Box>}</Paper>)}
    </Container>
  )
}
