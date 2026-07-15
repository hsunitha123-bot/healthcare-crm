import { Box, Typography, TextField, MenuItem, InputAdornment } from "@mui/material"
import { School, Business } from "@mui/icons-material"
import { UseFormRegister, FieldErrors } from "react-hook-form"
import type { FormData } from "./types"

interface InteractionDetailsProps {
  register: UseFormRegister<FormData>
  errors: FieldErrors<FormData>
}

export default function InteractionDetails({ register, errors }: InteractionDetailsProps) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        📋 Interaction Details
      </Typography>

      {/* HCP Name */}
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>HCP Name</Typography>
        <TextField
          {...register("hcp_name", { required: "HCP Name is required" })}
          fullWidth
          placeholder="Search by name or hospital..."
          error={!!errors.hcp_name}
          helperText={errors.hcp_name?.message}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <School sx={{ fontSize: 20, color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      {/* Hospital */}
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Hospital / Location</Typography>
        <TextField
          {...register("hospital", { required: "Hospital is required" })}
          fullWidth
          placeholder="Hospital or clinic name"
          error={!!errors.hospital}
          helperText={errors.hospital?.message}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Business sx={{ fontSize: 20, color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      {/* Interaction Type, Date, Duration */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2 }}>
        <TextField
          select
          label="Interaction Type"
          fullWidth
          {...register("interaction_type", { required: true })}
          error={!!errors.interaction_type}
        >
          <MenuItem value="in_person">In Person</MenuItem>
          <MenuItem value="phone_call">Phone Call</MenuItem>
          <MenuItem value="video_call">Video Call</MenuItem>
          <MenuItem value="email">Email</MenuItem>
          <MenuItem value="conference">Conference</MenuItem>
          <MenuItem value="other">Other</MenuItem>
        </TextField>

        <TextField
          label="Visit Date"
          type="date"
          fullWidth
          InputLabelProps={{ shrink: true }}
          {...register("visit_date", { required: true })}
          error={!!errors.visit_date}
        />

        <TextField
          label="Duration (minutes)"
          type="number"
          fullWidth
          {...register("duration", { required: true, min: 1, max: 480 })}
          error={!!errors.duration}
          helperText={errors.duration?.message as string}
        />
      </Box>
    </Box>
  )
}
