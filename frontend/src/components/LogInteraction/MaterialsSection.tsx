import { Box, Typography, TextField, InputAdornment } from "@mui/material"
import { ShoppingBag, Phone, Handshake } from "@mui/icons-material"
import { UseFormRegister, FieldErrors } from "react-hook-form"
import type { FormData } from "./types"

interface MaterialsSectionProps {
  register: UseFormRegister<FormData>
  errors: FieldErrors<FormData>
}

export default function MaterialsSection({ register, errors }: MaterialsSectionProps) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        📦 Materials & Products
      </Typography>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Products Discussed</Typography>
        <TextField
          {...register("products")}
          fullWidth
          placeholder="e.g., CardioX, HyperCare (comma-separated)"
          error={!!errors.products}
          helperText={errors.products?.message}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <ShoppingBag sx={{ fontSize: 20, color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Competitors Mentioned</Typography>
        <TextField
          {...register("competitors")}
          fullWidth
          placeholder="e.g., MedCorp, HealthPlus (comma-separated)"
          error={!!errors.competitors}
          helperText={errors.competitors?.message}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Phone sx={{ fontSize: 20, color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Objections / Concerns</Typography>
        <TextField
          {...register("objections")}
          fullWidth
          placeholder="Any objections raised (comma-separated)"
          multiline
          rows={2}
          error={!!errors.objections}
          helperText={errors.objections?.message}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Handshake sx={{ fontSize: 20, color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>
    </Box>
  )
}
