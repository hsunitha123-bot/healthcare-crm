import { Container, Typography, Box } from "@mui/material"

export default function NotFound() {
  return (<Container maxWidth="sm" sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}><Box textAlign="center"><Typography variant="h1" fontWeight={700} color="primary.main">404</Typography><Typography variant="h5" gutterBottom>Page Not Found</Typography><Typography color="text.secondary">The page you are looking for does not exist.</Typography></Box></Container>)
}
