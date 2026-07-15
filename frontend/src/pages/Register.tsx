import { Container, Box, Typography, TextField, Button, Link, Paper } from "@mui/material"
import { useNavigate, Link as RouterLink } from "react-router-dom"
import { useForm } from "react-hook-form"
import { useAppDispatch } from "../store/hooks"
import { setCredentials } from "../store/slices/authSlice"
import { authApi } from "../services/api"
import { showToast } from "../components/common/Toast"

interface RegisterForm { name: string; email: string; territory: string; password: string; confirmPassword: string }

export default function Register() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<RegisterForm>()
  const password = watch("password")

  const onSubmit = async (data: RegisterForm) => {
    try { const response = await authApi.register({ name: data.name, email: data.email, territory: data.territory, password: data.password }); dispatch(setCredentials({ user: response, token: response.access_token || "mock" })); showToast({ message: "Registration successful!", severity: "success" }); navigate("/dashboard") }
    catch { showToast({ message: "Registration failed", severity: "error" }) }
  }

  return (
    <Container component="main" maxWidth="xs" sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Paper elevation={3} sx={{ p: 4, width: "100%", borderRadius: 3 }}>
        <Box textAlign="center" mb={4}>
          <Typography variant="h4" fontWeight={700} color="primary.main" gutterBottom>Healthcare CRM</Typography>
          <Typography variant="body2" color="text.secondary">Create your account</Typography>
        </Box>
        <Box component="form" onSubmit={handleSubmit(onSubmit)} display="flex" flexDirection="column" gap={2.5}>
          <TextField label="Full Name" fullWidth error={!!errors.name} helperText={errors.name?.message} {...register("name", { required: "Name is required" })} />
          <TextField label="Email" type="email" fullWidth error={!!errors.email} helperText={errors.email?.message} {...register("email", { required: "Email is required" })} />
          <TextField label="Territory" fullWidth error={!!errors.territory} helperText={errors.territory?.message} {...register("territory", { required: "Territory is required" })} />
          <TextField label="Password" type="password" fullWidth error={!!errors.password} helperText={errors.password?.message} {...register("password", { required: "Password is required", minLength: { value: 6, message: "Min 6 characters" } })} />
          <TextField label="Confirm Password" type="password" fullWidth error={!!errors.confirmPassword} helperText={errors.confirmPassword?.message} {...register("confirmPassword", { required: "Please confirm password", validate: v => v === password || "Passwords do not match" })} />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={isSubmitting} sx={{ py: 1.2 }}>{isSubmitting ? "Creating account..." : "Create Account"}</Button>
          <Typography textAlign="center" variant="body2">Already have an account? <Link component={RouterLink} to="/login">Sign in</Link></Typography>
        </Box>
      </Paper>
    </Container>
  )
}
