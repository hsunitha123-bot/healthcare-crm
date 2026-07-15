import { format, parseISO } from "date-fns"

export function formatDate(dateStr: string): string { if (!dateStr) return "N/A"; try { return format(parseISO(dateStr), "MMM dd, yyyy") } catch { return dateStr } }
export function formatDateTime(dateStr: string): string { if (!dateStr) return "N/A"; try { return format(parseISO(dateStr), "MMM dd, yyyy hh:mm a") } catch { return dateStr } }
export function formatCurrency(value: number): string { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value) }
export function getSentimentColor(sentiment: string | null): string { if (!sentiment) return "default"; switch (sentiment) { case "very_positive": return "success"; case "positive": return "success"; case "neutral": return "default"; case "negative": return "warning"; case "very_negative": return "error"; default: return "default" } }
