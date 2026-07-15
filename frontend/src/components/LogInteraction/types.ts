export interface FormData {
  interaction_type: string
  visit_date: string
  duration: number
  hcp_name: string
  hospital: string
  products: string
  competitors: string
  objections: string
  next_action: string
  follow_up_date: string
  notes: string
  follow_up_required: boolean
}

export interface ReviewData {
  hcp_name: string
  hospital: string
  products: string[]
  sentiment: string
  next_action: string
  follow_up_date: string
  summary: string
}
