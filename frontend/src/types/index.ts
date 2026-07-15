export interface Interaction { id: string; hcp_id: string; rep_id: string; interaction_type: string; visit_date: string; duration: number; raw_notes: string; ai_summary: string | null; sentiment: string | null; next_action: string | null; follow_up_date: string | null; created_at: string; updated_at: string; products: InteractionProduct[]; entities: InteractionEntity[] }
export interface InteractionProduct { id: string; interaction_id: string; product_name: string; discussion_type: string; created_at: string }
export interface InteractionEntity { id: string; interaction_id: string; entity_type: string; entity_value: string; confidence: number; created_at: string }
export interface HCP { id: string; first_name: string; last_name: string; speciality: string; hospital: string; city: string; email: string | null; phone: string | null; created_at: string; updated_at: string }
export interface AnalyticsDashboard { summary: { total_interactions: number; total_hcps: number; today_count: number; week_count: number; month_count: number }; recent_interactions: any[] }
export interface ChatMessage { role: "user" | "assistant"; content: string; timestamp?: string }
export interface ChatRequest { message: string; session_id?: string | null; context?: Record<string, any>; rep_id: string }
export interface ChatResponse { message: string; session_id: string; state?: string; structured_data?: Record<string, any>; action_required: boolean; suggested_actions: string[]; created_at: string }
