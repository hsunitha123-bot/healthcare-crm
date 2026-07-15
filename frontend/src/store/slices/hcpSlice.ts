import { createSlice, PayloadAction } from "@reduxjs/toolkit"
import type { HCP } from "../../types"

interface HCPState { items: HCP[]; selected: HCP | null; loading: boolean; error: string | null; searchQuery: string }
const initialState: HCPState = { items: [], selected: null, loading: false, error: null, searchQuery: "" }

const hcpSlice = createSlice({ name: "hcp", initialState, reducers: { setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload }, setItems(state, action: PayloadAction<HCP[]>) { state.items = action.payload }, setSelected(state, action: PayloadAction<HCP | null>) { state.selected = action.payload }, addItem(state, action: PayloadAction<HCP>) { state.items.push(action.payload) }, updateItem(state, action: PayloadAction<HCP>) { const idx = state.items.findIndex(i => i.id === action.payload.id); if (idx >= 0) state.items[idx] = action.payload; if (state.selected?.id === action.payload.id) state.selected = action.payload }, removeItem(state, action: PayloadAction<string>) { state.items = state.items.filter(i => i.id !== action.payload) }, setSearchQuery(state, action: PayloadAction<string>) { state.searchQuery = action.payload }, setError(state, action: PayloadAction<string | null>) { state.error = action.payload } } })
export const { setLoading, setItems, setSelected, addItem, updateItem, removeItem, setSearchQuery, setError } = hcpSlice.actions
export default hcpSlice.reducer
