import { createSlice, PayloadAction, createAsyncThunk } from "@reduxjs/toolkit"
import { authApi } from "../../services/api"

interface User {
  id: string
  name: string
  email: string
  territory: string
  is_active: boolean
}

const DEMO_EMAIL = "demo@healthcarecrm.com"
const DEMO_PASSWORD = "HealthcareCRM@2026!"

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  error: string | null
  isAuthenticated: boolean
  demo: boolean
}

const buildInitialState = (): AuthState => {
  const token = localStorage.getItem("token")
  const demoToken = localStorage.getItem("demo_token")
  const rawUser = localStorage.getItem("demo_user")
  let user: User | null = null
  let isAuthenticated = !!token
  let demo = !!demoToken

  if (demoToken && !token) {
    isAuthenticated = true
  }

  if (demo && rawUser) {
    try { user = JSON.parse(rawUser) as User } catch { user = null }
  }

  return { user, token: token || demoToken || null, loading: false, error: null, isAuthenticated, demo }
}

const initialState: AuthState = buildInitialState()

export const loginThunk = createAsyncThunk(
  "auth/login",
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const data = await authApi.login(email, password)
      localStorage.setItem("token", data.access_token)
      return { user: data.user, token: data.access_token }
    } catch (err: any) {
      return rejectWithValue(err?.response?.data?.message || "Login failed")
    }
  },
)

export const loginDemoThunk = createAsyncThunk(
  "auth/loginDemo",
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    if (email !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
      return rejectWithValue("Invalid demo credentials.")
    }
    const fakeToken = "demo_" + btoa(`${DEMO_EMAIL}:${Date.now()}`)
    const demoUser: User = { id: "demo-001", name: "Demo User", email: DEMO_EMAIL, territory: "Demo Territory", is_active: true }
    localStorage.setItem("demo_token", fakeToken)
    localStorage.setItem("demo_user", JSON.stringify(demoUser))
    return { user: demoUser, token: fakeToken }
  },
)

export const registerThunk = createAsyncThunk(
  "auth/register",
  async (payload: { name: string; email: string; territory: string; password: string }, { rejectWithValue }) => {
    try {
      const data = await authApi.register(payload)
      return data
    } catch (err: any) {
      return rejectWithValue(err?.response?.data?.message || "Registration failed")
    }
  },
)

export const fetchMeThunk = createAsyncThunk("auth/fetchMe", async (_, { rejectWithValue }) => {
  try {
    const data = await authApi.me()
    return data
  } catch (err: any) {
    return rejectWithValue(err?.response?.data?.message || "Failed to fetch user")
  }
})

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      state.user = null
      state.token = null
      state.isAuthenticated = false
      state.demo = false
      localStorage.removeItem("token")
      localStorage.removeItem("demo_token")
      localStorage.removeItem("demo_user")
    },
    setCredentials(state, action: PayloadAction<{ user: User; token: string }>) {
      state.user = action.payload.user
      state.token = action.payload.token
      state.isAuthenticated = true
      state.demo = action.payload.token.startsWith("demo_")
      localStorage.setItem("token", action.payload.token)
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loginThunk.pending, (s) => {
      s.loading = true
      s.error = null
    })
    builder.addCase(loginThunk.fulfilled, (s, a) => {
      s.loading = false
      s.user = a.payload.user
      s.token = a.payload.token
      s.isAuthenticated = true
    })
    builder.addCase(loginThunk.rejected, (s, a) => {
      s.loading = false
      s.error = a.payload as string
    })
    builder.addCase(loginDemoThunk.pending, (s) => {
      s.loading = true
      s.error = null
    })
    builder.addCase(loginDemoThunk.fulfilled, (s, a) => {
      s.loading = false
      s.user = a.payload.user
      s.token = a.payload.token
      s.isAuthenticated = true
      s.demo = true
    })
    builder.addCase(loginDemoThunk.rejected, (s, a) => {
      s.loading = false
      s.error = a.payload as string
    })
    builder.addCase(registerThunk.pending, (s) => {
      s.loading = true
      s.error = null
    })
    builder.addCase(registerThunk.fulfilled, (s) => {
      s.loading = false
    })
    builder.addCase(registerThunk.rejected, (s, a) => {
      s.loading = false
      s.error = a.payload as string
    })
    builder.addCase(fetchMeThunk.fulfilled, (s, a) => {
      s.user = a.payload
    })
    builder.addCase(fetchMeThunk.rejected, (s, a) => {
      // Do NOT clear auth state here. Silently zeroing out isAuthenticated/token/user
      // causes an immediate redirect loop when the backend rejects demo tokens.
      // Auth state should only be cleared by an explicit logout action.
      s.error = a.payload as string
    })
  },
})

export const { logout, setCredentials, setLoading, setError } = authSlice.actions
export const selectIsAuthenticated = (s: { auth: AuthState }) => s.auth.isAuthenticated
export const selectCurrentUser = (s: { auth: AuthState }) => s.auth.user
export const selectAuthLoading = (s: { auth: AuthState }) => s.auth.loading
export const selectAuthError = (s: { auth: AuthState }) => s.auth.error
export const selectDemoMode = (s: { auth: AuthState }) => s.auth.demo
export default authSlice.reducer
