import { Box, Typography, TextField, InputAdornment, Divider } from "@mui/material"
import { Note, Schedule } from "@mui/icons-material"
import { UseFormRegister, FieldErrors } from "react-hook-form"
import type { FormData } from "./types"

interface FollowUpSectionProps {
  register: UseFormRegister<FormData>
  errors: FieldErrors<FormData>
}

export default function FollowUpSection({ register, errors }: FollowUpSectionProps) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
        📝 Notes & Follow-up
      </Typography>

      {/* Notes */}
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Interaction Notes</Typography>
        <TextField
          {...register("notes", {
            required: "Notes are required",
            minLength: { value: 10, message: "Min 10 characters" },
          })}
          fullWidth
          placeholder="Describe the key points of your discussion..."
          multiline
          rows={4}
          error={!!errors.notes}
          helperText={errors.notes?.message}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Note sx={{ fontSize: 20, color: "text.secondary", mt: 3 }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <Divider sx={{ my: 1 }} />

      {/* Next Action & Follow-up Date */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 2 }}>
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Next Action</Typography>
          <TextField
            {...register("next_action")}
            fullWidth
            placeholder="What needs to be done next?"
          />
        </Box>
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Follow-up Date</Typography>
          <TextField
            label="Follow-up Date"
            type="date"
            fullWidth
            InputLabelProps={{ shrink: true }}
            {...register("follow_up_date")}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Schedule sx={{ fontSize: 20, color: "text.secondary" }} />
                </InputAdornment>
              ),
            }}
          />
        </Box>
      </Box>
    </Box>
  )
}
