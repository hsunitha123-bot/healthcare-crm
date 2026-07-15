import { useState, useEffect } from "react"
import { useDebounce } from "../hooks/useDebounce"
import { Container, Typography, Box, TextField, InputAdornment, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Pagination, Chip, Button, FormControl, InputLabel, Select, MenuItem, Stack } from "@mui/material"
import { Search as SearchIcon, Add } from "@mui/icons-material"
import { Link } from "react-router-dom"
import { interactionApi } from "../services/api"
import { TableRowSkeleton } from "../components/common/Loading"
import { formatDate, getSentimentColor } from "../utils/formatters"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { setItems } from "../store/slices/interactionSlice"

export default function Interactions() {
  const dispatch = useAppDispatch()
  const { items, totalPages } = useAppSelector(s => s.interactions)
  const [pageSize] = useState(20)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [loading, setLoading] = useState(true)
  const debouncedSearch = useDebounce(search, 300)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => { let mounted = true; const fetch = async () => { setLoading(true); try { const params: any = { page: currentPage, page_size: pageSize }; if (debouncedSearch) params.search = debouncedSearch; if (typeFilter) params.interaction_type = typeFilter; const data = await interactionApi.list(params); if (mounted) { dispatch(setItems(data)); setLoading(false) } } catch { if (mounted) setLoading(false) } }; fetch(); return () => { mounted = false } }, [debouncedSearch, typeFilter, currentPage])

  const handlePageChange = (_: React.ChangeEvent<unknown>, value: number) => setCurrentPage(value)

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box><Typography variant="h4" fontWeight={700}>Interactions</Typography><Typography color="text.secondary" variant="body2">Manage your HCP interaction records</Typography></Box>
        <Button variant="contained" component={Link} to="/interactions/log" startIcon={<Add />}>Log Interaction</Button>
      </Box>
      <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField placeholder="Search interactions..." size="small" value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }} InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon /></InputAdornment>) }} sx={{ minWidth: 300, flexGrow: 1 }} />
          <FormControl size="small" sx={{ minWidth: 150 }}><InputLabel>Type</InputLabel><Select value={typeFilter} label="Type" onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1) }}><MenuItem value="">All</MenuItem><MenuItem value="in_person">In Person</MenuItem><MenuItem value="phone_call">Phone Call</MenuItem><MenuItem value="video_call">Video Call</MenuItem><MenuItem value="email">Email</MenuItem><MenuItem value="conference">Conference</MenuItem></Select></FormControl>
        </Stack>
      </Paper>
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        <Table><TableHead><TableRow><TableCell>HCP</TableCell><TableCell>Type</TableCell><TableCell>Date</TableCell><TableCell>Duration</TableCell><TableCell>Sentiment</TableCell><TableCell>Summary</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
          <TableBody>{loading ? <TableRowSkeleton rows={5} cols={7} /> : items.length === 0 ? (<TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No interactions found.</Typography></TableCell></TableRow>) : items.map((i) => (<TableRow key={i.id} hover><TableCell><Typography fontWeight={500}>{(i as any).hcp_name || "Unknown"}</Typography><Typography variant="caption" color="text.secondary">{(i as any).hospital || ""}</Typography></TableCell><TableCell sx={{ textTransform: "capitalize" }}>{i.interaction_type?.replace("_", " ")}</TableCell><TableCell>{formatDate(i.visit_date)}</TableCell><TableCell>{i.duration} min</TableCell><TableCell><Chip label={i.sentiment || "N/A"} size="small" color={getSentimentColor(i.sentiment) as any} /></TableCell><TableCell sx={{ maxWidth: 250, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.ai_summary || i.raw_notes?.slice(0, 100) || "No summary"}</TableCell><TableCell align="right"><Button variant="text" size="small" component={Link} to={`/interactions/${i.id}`}>View</Button></TableCell></TableRow>))}</TableBody>
        </Table></TableContainer>
      <Box display="flex" justifyContent="center" mt={3}><Pagination count={totalPages || 1} page={currentPage} onChange={handlePageChange} color="primary" /></Box>
    </Container>
  )
}
