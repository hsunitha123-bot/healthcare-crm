import { Box, Button, Divider } from "@mui/material"
import { Save, Send, Close } from "@mui/icons-material"

interface ActionButtonsProps {
  onSaveDraft: () => void
  onSubmit: () => void
  onCancel: () => void
  isSubmitting: boolean
  isValid: boolean
}

export default function ActionButtons({
  onSaveDraft,
  onSubmit,
  onCancel,
  isSubmitting,
  isValid,
}: ActionButtonsProps) {
  return (
    <Box>
      <Divider sx={{ my: 3 }} />
      <Box sx={{ display: "flex", gap: 1.5, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <Button
          variant="outlined"
          startIcon={<Save />}
          onClick={onSaveDraft}
          disabled={isSubmitting}
          sx={{ borderRadius: 2 }}
        >
          Save Draft
        </Button>
        <Button
          variant="contained"
          startIcon={<Send />}
          onClick={onSubmit}
          disabled={isSubmitting || !isValid}
          sx={{ borderRadius: 2, boxShadow: "0 2px 8px rgba(37, 99, 235, 0.3)" }}
        >
          {isSubmitting ? "Saving..." : "Submit Interaction"}
        </Button>
        <Button
          variant="text"
          startIcon={<Close />}
          onClick={onCancel}
          disabled={isSubmitting}
          sx={{ borderRadius: 2, color: "text.secondary" }}
        >
          Cancel
        </Button>
      </Box>
    </Box>
  )
}
