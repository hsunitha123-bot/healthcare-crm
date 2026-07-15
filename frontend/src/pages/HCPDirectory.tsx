import { useState, useEffect } from "react"
import { Container, Typography, Box, TextField, InputAdornment, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Pagination, Avatar, IconButton, Tooltip } from "@mui/material"
import { Search as SearchIcon, Visibility } from "@mui/icons-material"
import { Link } from "react-router-dom"
import { hcpApi } from "../services/api"
import { TableRowSkeleton } from "../components/common/Loading"

export default function HCPDirectory() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  useEffect(() => { let mounted = true; hcpApi.list().then((data: any) => { if (mounted) { setItems(data); setLoading(false) } }).catch(() => setLoading(false)); return () => { mounted = false } }, [])
  const filtered = items.filter((h: any) => !search || `${h.first_name} ${h.last_name}`.toLowerCase().includes(search.toLowerCase()) || h.hospital.toLowerCase().includes(search.toLowerCase()) || h.speciality.toLowerCase().includes(search.toLowerCase()))
  const pageSize = 10
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}><Box><Typography variant="h4" fontWeight={700}>HCP Directory</Typography><Typography color="text.secondary" variant="body2">Browse and manage healthcare professionals</Typography></Box></Box>
      <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}><TextField placeholder="Search by name, hospital, or speciality..." size="small" fullWidth value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>) }} /></Paper>
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}><Table><TableHead><TableRow><TableCell>HCP</TableCell><TableCell>Speciality</TableCell><TableCell>Hospital</TableCell><TableCell>City</TableCell><TableCell>Contact</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>{loading ? <TableRowSkeleton rows={5} cols={6} /> : pageItems.length === 0 ? (<TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No HCPs found.</Typography></TableCell></TableRow>) : pageItems.map((h: any) => (<TableRow key={h.id} hover><TableCell><Box display="flex" alignItems="center" gap={1.5}><Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: "0.875rem" }}>{`${h.first_name?.[0] || ""}${h.last_name?.[0] || ""}`}</Avatar><Typography fontWeight={500}>Dr. {h.last_name}, {h.first_name}</Typography></Box></TableCell><TableCell>{h.speciality}</TableCell><TableCell>{h.hospital}</TableCell><TableCell>{h.city}</TableCell><TableCell><Typography variant="body2">{h.email || "—"}</Typography><Typography variant="caption" color="text.secondary">{h.phone || ""}</Typography></TableCell><TableCell align="right"><Tooltip title="View Interactions"><IconButton component={Link} to={`/interactions?hcp_id=${h.id}`} size="small"><Visibility /></IconButton></Tooltip></TableCell></TableRow>))}</TableBody></Table></TableContainer>
      {totalPages > 1 && <Box display="flex" justifyContent="center" mt={3}><Pagination count={totalPages} page={page} onChange={(_, v) => setPage(v)} color="primary" /></Box>}
    </Container>
  )
}
