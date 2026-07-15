import { createSelector } from "@reduxjs/toolkit"

// Auth selectors
export const selectIsAuthenticated = (s: any) => s.auth?.isAuthenticated ?? false
export const selectCurrentUser = (s: any) => s.auth?.user ?? null
export const selectAuthLoading = (s: any) => s.auth?.loading ?? false
export const selectAuthError = (s: any) => s.auth?.error ?? null

// HCP selectors with memoization
export const selectHcpList = (s: any) => s.hcp?.items ?? []
export const selectHcpLoading = (s: any) => s.hcp?.loading ?? false
export const selectHcpError = (s: any) => s.hcp?.error ?? null
export const selectHcpById = (id: string) => createSelector([selectHcpList], (items) => items.find((h: any) => h.id === id))
export const selectFilteredHcps = createSelector([selectHcpList, (s: any) => s.hcp?.filters ?? {}], (items, filters) => {
  return items.filter((h: any) => {
    if (filters.speciality && h.speciality !== filters.speciality) return false
    if (filters.city && h.city !== filters.city) return false
    if (filters.search && !`${h.first_name} ${h.last_name} ${h.hospital}`.toLowerCase().includes(filters.search.toLowerCase())) return false
    return true
  })
})

// Interaction selectors
export const selectInteractions = (s: any) => s.interaction?.items ?? []
export const selectInteractionsLoading = (s: any) => s.interaction?.loading ?? false
export const selectInteractionById = (id: string) => createSelector([selectInteractions], (items) => items.find((i: any) => i.id === id))
export const selectInteractionsByHcp = (hcpId: string) => createSelector([selectInteractions], (items) => items.filter((i: any) => i.hcp_id === hcpId))

// Chat selectors
export const selectChatMessages = (s: any) => s.chat?.messages ?? []
export const selectChatLoading = (s: any) => s.chat?.loading ?? false
export const selectChatSessionId = (s: any) => s.chat?.sessionId ?? null
export const selectActionRequired = (s: any) => s.chat?.actionRequired ?? false
export const selectSuggestedActions = (s: any) => s.chat?.suggestedActions ?? []

// Analytics selectors
export const selectAnalyticsDashboard = (s: any) => s.analytics?.dashboard ?? null
export const selectAnalyticsLoading = (s: any) => s.analytics?.loading ?? false
