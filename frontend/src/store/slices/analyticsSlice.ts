import { createSlice, PayloadAction } from "@reduxjs/toolkit"

interface AnalyticsState { dashboard: any; loading: boolean; error: string | null }
const initialState: AnalyticsState = { dashboard: null, loading: false, error: null }

const analyticsSlice = createSlice({ name: "analytics", initialState, reducers: { setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload }, setDashboard(state, action: PayloadAction<any>) { state.dashboard = action.payload }, setError(state, action: PayloadAction<string | null>) { state.error = action.payload } } })
export const { setLoading, setDashboard, setError } = analyticsSlice.actions
export default analyticsSlice.reducer
