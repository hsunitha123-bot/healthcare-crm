import { Container, Box, Typography, TextField, Button, Link, Paper, InputAdornment, IconButton, Chip } from "@mui/material"
import { Visibility, VisibilityOff } from "@mui/icons-material"
import { useState } from "react"
import { useNavigate, Link as RouterLink } from "react-router-dom"
import { useForm } from "react-hook-form"
import { useAppDispatch, useAppSelector } from "../store/hooks"
import { setCredentials, setError, setLoading, loginDemoThunk } from "../store/slices/authSlice"
import { authApi } from "../services/api"
import { showToast } from "../components/common/Toast"

interface LoginForm {
  email: string
  password: string
}

const DEMO_EMAIL = "demo@healthcarecrm.com"
const DEMO_PASSWORD = "HealthcareCRM@2026!"

export default function Login() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>()
  const loading = useAppSelector(s => s.auth.loading)
  const error = useAppSelector(s => s.auth.error)
  const [showPassword, setShowPassword] = useState(false)

  const onSubmit = async (data: LoginForm) => {
    dispatch(setLoading(true))
    dispatch(setError(null))

    const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true"

    if (isDemoMode) {
      const result = await dispatch(loginDemoThunk({ email: data.email, password: data.password }))
      if (loginDemoThunk.fulfilled.match(result)) {
        showToast({ message: "Demo login successful!", severity: "success" })
        navigate("/dashboard")
      } else {
        showToast({ message: result.payload as string || "Login failed", severity: "error" })
      }
      dispatch(setLoading(false))
      return
    }

    try {
      const response = await authApi.login(data.email, data.password)
      dispatch(setCredentials({ user: response.user, token: response.access_token }))
      showToast({ message: "Login successful!", severity: "success" })
      navigate("/dashboard")
    } catch {
      dispatch(setError("Invalid email or password"))
      showToast({ message: "Login failed", severity: "error" })
    } finally {
      dispatch(setLoading(false))
    }
  }

  const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true"

  return (
    <Container component="main" maxWidth="xs" sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Paper elevation={3} sx={{ p: 4, width: "100%", borderRadius: 3 }}>
        <Box textAlign="center" mb={4}>
          <Typography variant="h4" fontWeight={700} color="primary.main" gutterBottom>Healthcare CRM</Typography>
          <Typography variant="body2" color="text.secondary">Sign in to your account</Typography>
        </Box>
        {isDemoMode && (
          <Chip label="Demo Mode Active" color="info" size="small" sx={{ mb: 2, width: "100%" }} />
        )}
        <Box component="form" onSubmit={handleSubmit(onSubmit)} display="flex" flexDirection="column" gap={2.5}>
          <TextField label="Email" type="email" fullWidth error={!!errors.email} helperText={errors.email?.message} {...register("email", { required: "Email is required", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Invalid email" } })} />
          <TextField label="Password" type={showPassword ? "text" : "password"} fullWidth error={!!errors.password} helperText={errors.password?.message} {...register("password", { required: "Password is required" })} InputProps={{ endAdornment: (<InputAdornment position="end"><IconButton onClick={() => setShowPassword(!showPassword)} edge="end">{showPassword ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment>) }} />
          {error && <Typography color="error" variant="body2">{error}</Typography>}
          {isDemoMode && (
            <Typography variant="caption" color="text.secondary" display="block">
              Demo: {DEMO_EMAIL} / {DEMO_PASSWORD}
            </Typography>
          )}
          <Button type="submit" variant="contained" size="large" fullWidth disabled={loading} sx={{ py: 1.2 }}>{loading ? "Signing in..." : "Sign In"}</Button>
          {!isDemoMode && (
            <Typography textAlign="center" variant="body2">Don&apos;t have an account? <Link component={RouterLink} to="/register">Register</Link></Typography>
          )}
        </Box>
      </Paper>
    </Container>
  )
}
