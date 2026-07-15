import { useParams, useNavigate } from "react-router-dom"
import { Container, Typography, Box, Paper, Grid, Button } from "@mui/material"
import { ArrowBack } from "@mui/icons-material"
import { useAppSelector } from "../store/hooks"
import { useEffect, useState } from "react"

interface HCPDetail {
  id: string
  first_name: string
  last_name: string
  speciality: string
  hospital: string
  city: string
  email: string | null
  phone: string | null
  created_at: string
}

export default function HCPDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const token = useAppSelector(s => s.auth.token)
  const [hcp, setHcp] = useState<HCPDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!id || !token) return
    setLoading(true)
    fetch(`http://localhost:8000/api/v1/hcp/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => { if (!r.ok) throw new Error("Failed"); return r.json() })
      .then(d => { setHcp(d); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [id, token])

  if (loading) return <Container maxWidth="lg" sx={{ py: 3 }}><Typography>Loading...</Typography></Container>
  if (error || !hcp) return <Container maxWidth="lg" sx={{ py: 3 }}><Typography color="error">{error || "HCP not found"}</Typography></Container>

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Box display="flex" alignItems="center" gap={2} mb={3}>
        <Button startIcon={<ArrowBack />} onClick={() => navigate("/hcp")}>Back</Button>
        <Typography variant="h4" fontWeight={700}>{hcp.first_name} {hcp.last_name}</Typography>
      </Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, borderRadius: 2, mb: 3 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>Professional Details</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}><Typography variant="body2" color="text.secondary">Speciality</Typography><Typography variant="body1">{hcp.speciality}</Typography></Grid>
              <Grid item xs={12} md={6}><Typography variant="body2" color="text.secondary">Hospital</Typography><Typography variant="body1">{hcp.hospital}</Typography></Grid>
              <Grid item xs={12} md={6}><Typography variant="body2" color="text.secondary">City</Typography><Typography variant="body1">{hcp.city}</Typography></Grid>
              <Grid item xs={12} md={6}><Typography variant="body2" color="text.secondary">Email</Typography><Typography variant="body1">{hcp.email || "—"}</Typography></Grid>
              <Grid item xs={12} md={6}><Typography variant="body2" color="text.secondary">Phone</Typography><Typography variant="body1">{hcp.phone || "—"}</Typography></Grid>
            </Grid>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>Actions</Typography>
            <Button fullWidth variant="outlined" sx={{ mb: 1 }} onClick={() => navigate(`/interactions/log`)}>Log Interaction</Button>
            <Button fullWidth variant="outlined" onClick={() => navigate("/interactions")}>View History</Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  )
}
