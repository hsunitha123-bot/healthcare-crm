import { createSlice, PayloadAction } from "@reduxjs/toolkit"

interface ChatMessage { role: "user" | "assistant"; content: string; timestamp: string }
interface ChatState { messages: ChatMessage[]; sessionId: string | null; loading: boolean; error: string | null; actionRequired: boolean; suggestedActions: string[] }
const initialState: ChatState = { messages: [], sessionId: null, loading: false, error: null, actionRequired: false, suggestedActions: [] }

const chatSlice = createSlice({ name: "chat", initialState, reducers: { addMessage(state, action: PayloadAction<ChatMessage>) { state.messages.push(action.payload) }, setMessages(state, action: PayloadAction<ChatMessage[]>) { state.messages = action.payload }, setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload }, setSessionId(state, action: PayloadAction<string>) { state.sessionId = action.payload }, setError(state, action: PayloadAction<string | null>) { state.error = action.payload }, setActionRequired(state, action: PayloadAction<{ actionRequired: boolean; suggestedActions: string[] }>) { state.actionRequired = action.payload.actionRequired; state.suggestedActions = action.payload.suggestedActions }, clearChat(state) { state.messages = []; state.sessionId = null; state.actionRequired = false; state.suggestedActions = [] } } })
export const { addMessage, setMessages, setLoading, setSessionId, setError, setActionRequired, clearChat } = chatSlice.actions
export default chatSlice.reducer
