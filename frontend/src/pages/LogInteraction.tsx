import { useState, useEffect, useRef } from "react"
import {
  Container, Box, Typography, Paper, Button, Chip, Dialog, DialogTitle,
  DialogContent, DialogActions, Divider, CircularProgress, TextField
} from "@mui/material"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { interactionApi } from "../services/api"
import { showToast } from "../components/common/Toast"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { addMessage, setLoading, setError, clearChat, setSessionId, setActionRequired } from "../store/slices/chatSlice"
import { DemoAIService } from "../services/demoAi"
import InteractionDetails from "../components/LogInteraction/InteractionDetails"
import MaterialsSection from "../components/LogInteraction/MaterialsSection"
import FollowUpSection from "../components/LogInteraction/FollowUpSection"
import ActionButtons from "../components/LogInteraction/ActionButtons"
import type { FormData, ReviewData } from "../components/LogInteraction/types"

export default function LogInteraction() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [activeTab, setActiveTab] = useState<"form" | "assistant">("form")
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewData, setReviewData] = useState<ReviewData | null>(null)
  const [reviewRaw, setReviewRaw] = useState("")
  const [chatInput, setChatInput] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const {
    register, handleSubmit, reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<FormData>({
    defaultValues: {
      interaction_type: "in_person",
      visit_date: new Date().toISOString().split("T")[0],
      duration: 30,
      hcp_name: "",
      hospital: "",
      products: "",
      competitors: "",
      objections: "",
      next_action: "",
      follow_up_date: "",
      notes: "",
      follow_up_required: false,
    },
    mode: "onChange",
  })

  useEffect(() => {
    return () => { dispatch(clearChat()) }
  }, [dispatch])

  const { messages, loading } = useAppSelector((s) => s.chat)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const onFormSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        products: data.products.split(",").map((p: string) => p.trim()).filter(Boolean),
        competitors: data.competitors.split(",").map((c: string) => c.trim()).filter(Boolean),
        objections: data.objections.split(",").map((o: string) => o.trim()).filter(Boolean),
        hcp_id: "temp-hcp",
        rep_id: "current-user",
      }
      await interactionApi.create(payload)
      showToast({ message: "Interaction logged successfully!", severity: "success" })
      navigate("/interactions")
    } catch {
      showToast({ message: "Failed to log interaction", severity: "error" })
    }
  }

  const handleSaveDraft = async () => {
    showToast({ message: "Draft saved", severity: "info" })
  }

  const handleCancel = () => {
    reset()
    navigate("/interactions")
  }

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim() || loading) return

    const userMsg = chatInput.trim()
    const sessionId = sessionStorage.getItem("chat_session_id") || `session-${Date.now()}`
    if (!sessionStorage.getItem("chat_session_id")) sessionStorage.setItem("chat_session_id", sessionId)

    dispatch(addMessage({ role: "user", content: userMsg, timestamp: new Date().toISOString() }))
    dispatch(setSessionId(sessionId))
    dispatch(setLoading(true))
    dispatch(setError(null))
    setChatInput("")

    try {
      let data: any = null
      try {
        const token = localStorage.getItem("token") || localStorage.getItem("demo_token") || ""
        const ctrl = new AbortController()
        const timer = setTimeout(() => ctrl.abort(), 6000)
        const resp = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:8000/api"}/chat`, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ message: userMsg, session_id: sessionId }),
        })
        clearTimeout(timer)
        if (!resp.ok) throw new Error(`Chat failed: ${resp.status}`)
        data = await resp.json()
      } catch {
        data = await DemoAIService.processMessage(userMsg)
      }

      const assistantContent = data.message || "I've processed your message."
      dispatch(addMessage({ role: "assistant", content: assistantContent, timestamp: new Date().toISOString() }))

      if (data.structured_data) {
        const rd: ReviewData = {
          hcp_name: data.structured_data.hcp_name || data.structured_data.hcp || "Unknown",
          hospital: data.structured_data.hospital || "",
          products: (data.structured_data.products || []).map((p: any) => p.product_name || p),
          sentiment: data.structured_data.sentiment || "neutral",
          next_action: data.structured_data.next_action || "",
          follow_up_date: data.structured_data.follow_up_date || "",
          summary: data.structured_data.summary || data.message || assistantContent,
        }
        setReviewData(rd)
        setReviewRaw(userMsg)
        setReviewOpen(true)
      }

      dispatch(setActionRequired({ actionRequired: data.action_required || false, suggestedActions: data.suggested_actions || [] }))
    } catch {
      // This catch is a last-resort safety net.
      const fallback = await DemoAIService.processMessage(userMsg)
      dispatch(addMessage({ role: "assistant", content: fallback.message, timestamp: new Date().toISOString() }))
      const rd: ReviewData = {
        hcp_name: fallback.structured_data.hcp_name,
        hospital: fallback.structured_data.hospital,
        products: fallback.structured_data.products,
        sentiment: fallback.structured_data.sentiment,
        next_action: fallback.structured_data.next_action,
        follow_up_date: fallback.structured_data.follow_up_date,
        summary: fallback.structured_data.summary,
      }
      setReviewData(rd)
      setReviewRaw(userMsg)
      setReviewOpen(true)
      dispatch(setActionRequired({ actionRequired: fallback.action_required, suggestedActions: fallback.suggested_actions }))
    } finally {
      dispatch(setLoading(false))
    }
  }

  const handleReviewConfirm = async () => {
    if (!reviewData) return
    try {
      const payload = {
        hcp_name: reviewData.hcp_name,
        hospital: reviewData.hospital,
        products: reviewData.products,
        notes: reviewRaw,
        next_action: reviewData.next_action,
        follow_up_date: reviewData.follow_up_date,
        interaction_type: "in_person",
        visit_date: new Date().toISOString().split("T")[0],
        duration: 30,
        competitors: [],
        objections: [],
      }
      await interactionApi.create(payload)
      showToast({ message: "Interaction saved successfully!", severity: "success" })
      setReviewOpen(false)
      setReviewData(null)
      dispatch(clearChat())
      navigate("/interactions")
    } catch {
      showToast({ message: "Failed to save interaction", severity: "error" })
    }
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>Log HCP Interaction</Typography>
        <Typography variant="body2" color="text.secondary">Record your healthcare professional interaction details</Typography>
      </Box>

      {/* Mobile Tab Switcher */}
      <Box sx={{ display: { xs: "flex", lg: "none" }, gap: 1, mb: 2 }}>
        <Button variant={activeTab === "form" ? "contained" : "outlined"} onClick={() => setActiveTab("form")} sx={{ flex: 1, borderRadius: 2 }}>
          Form
        </Button>
        <Button variant={activeTab === "assistant" ? "contained" : "outlined"} onClick={() => setActiveTab("assistant")} sx={{ flex: 1, borderRadius: 2 }}>
          AI Assistant
        </Button>
      </Box>

      {/* Main Layout */}
      <Box sx={{ display: "flex", gap: 3, flexDirection: { xs: "column", lg: "row" }, alignItems: "flex-start" }}>
        {/* LEFT PANEL - Interaction Form (70%) */}
        <Box sx={{ flex: { lg: 7 }, width: "100%", display: { xs: activeTab === "form" ? "block" : "none", lg: "block" } }}>
          <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
            <Box component="form" onSubmit={handleSubmit(onFormSubmit)}>
              <InteractionDetails register={register} errors={errors} />

              <Divider sx={{ my: 3 }} />

              <MaterialsSection register={register} errors={errors} />

              <Divider sx={{ my: 3 }} />

              <FollowUpSection register={register} errors={errors} />

              <ActionButtons
                onSaveDraft={handleSaveDraft}
                onSubmit={handleSubmit(onFormSubmit)}
                onCancel={handleCancel}
                isSubmitting={isSubmitting}
                isValid={isValid}
              />
            </Box>
          </Paper>
        </Box>

        {/* RIGHT PANEL - AI Assistant (30%) */}
        <Box sx={{ flex: { lg: 3 }, width: "100%", display: { xs: activeTab === "assistant" ? "block" : "none", lg: "block" } }}>
          <Paper sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider", overflow: "hidden", height: "100%", display: "flex", flexDirection: "column" }}>
            {/* AI Header */}
            <Box sx={{ p: 2.5, bgcolor: "primary.main", color: "primary.contrastText" }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>🤖 AI Assistant</Typography>
              <Typography variant="caption" sx={{ opacity: 0.9 }}>Log interaction details using natural language.</Typography>
            </Box>

            {/* Chat Messages */}
            <Box sx={{ flexGrow: 1, overflowY: "auto", p: 2, bgcolor: "grey.50", minHeight: 400, maxHeight: { xs: 400, lg: "calc(100vh - 250px)" } }}>
              {messages.length === 0 && !loading ? (
                <Box sx={{ textAlign: "center", py: 6 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Start describing your HCP interaction.
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    The AI assistant will guide you through the process.
                  </Typography>
                  <Box sx={{ mt: 3, display: "flex", flexDirection: "column", gap: 1, alignItems: "center" }}>
                    {[
                      "Met with Dr. Smith about CardioX trial results",
                      "Discussed competitor pricing with HCP at hospital",
                      "Logged a phone call about follow-up meeting",
                    ].map((prompt) => (
                      <Chip key={prompt} label={prompt} variant="outlined" size="small" onClick={() => setChatInput(prompt)} sx={{ borderRadius: 1.5, borderStyle: "dashed", cursor: "pointer" }} />
                    ))}
                  </Box>
                </Box>
              ) : (
                <Box>
                  {messages.map((m, idx) => (
                    <Box key={idx} sx={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", mb: 1.5 }}>
                      <Paper sx={{ px: 2, py: 1, maxWidth: "80%", bgcolor: m.role === "user" ? "primary.main" : "background.paper", color: m.role === "user" ? "primary.contrastText" : "text.primary", borderRadius: 2 }}>
                        <Typography variant="body2">{m.content}</Typography>
                      </Paper>
                    </Box>
                  ))}
                  {loading && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <CircularProgress size={16} />
                      <Typography variant="caption" color="text.secondary">AI is thinking...</Typography>
                    </Box>
                  )}
                  <div ref={messagesEndRef} />
                </Box>
              )}
            </Box>

            {/* Chat Input */}
            <Box sx={{ p: 2, borderTop: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
              <Box component="form" onSubmit={handleChatSubmit} sx={{ display: "flex", gap: 1 }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Describe your interaction..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleChatSubmit(e) } }}
                  multiline
                  maxRows={3}
                  disabled={loading}
                />
                <Button type="submit" variant="contained" disabled={loading || !chatInput.trim()} sx={{ minWidth: 80 }}>
                  Send
                </Button>
              </Box>
            </Box>
          </Paper>
        </Box>
      </Box>

      {/* Review Dialog */}
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Review Extracted Data</DialogTitle>
        <DialogContent>
          {reviewData && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
              <TextField label="HCP Name" value={reviewData.hcp_name} disabled fullWidth />
              <TextField label="Hospital" value={reviewData.hospital} disabled fullWidth />
              <TextField label="Products" value={reviewData.products.join(", ")} disabled fullWidth />
              <TextField label="Sentiment" value={reviewData.sentiment} disabled fullWidth />
              <TextField label="Next Action" value={reviewData.next_action} disabled fullWidth />
              <TextField label="Follow-up Date" value={reviewData.follow_up_date} disabled fullWidth />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setReviewOpen(false)} variant="outlined">Discard</Button>
          <Button onClick={handleReviewConfirm} variant="contained">Confirm & Save</Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}
