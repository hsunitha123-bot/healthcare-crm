import { configureStore } from "@reduxjs/toolkit"
import authReducer from "./slices/authSlice"
import interactionsReducer from "./slices/interactionSlice"
import hcpReducer from "./slices/hcpSlice"
import analyticsReducer from "./slices/analyticsSlice"
import chatReducer from "./slices/chatSlice"

export const store = configureStore({ reducer: { auth: authReducer, interactions: interactionsReducer, hcp: hcpReducer, analytics: analyticsReducer, chat: chatReducer }, devTools: true })
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
