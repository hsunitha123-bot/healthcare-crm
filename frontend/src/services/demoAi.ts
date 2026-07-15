// Demo AI Service — rule-based, zero network, zero failures.
// Used automatically when backend is unreachable or DEMO_MODE is on.

const PRODUCTS = ["CardioX", "NeuroX", "OncoX", "PainAway", "BreatheEZ", "ImmunoX", "DermaHeal", "VitaBoost"]
const COMPETITORS = ["MediComp", "PharmaB", "HealthRival", "CareMax", "BioGen"]
const SENTIMENTS: { pattern: RegExp; value: string; label: string }[] = [
  { pattern: /(excited|very positive|love|great|fantastic|excellent|outstanding|impressed|best|amazing|thank)/i, value: "very_positive", label: "Very Positive" },
  { pattern: /(good|positive|happy|satisfied|helpful|useful|better|interested|like|nice|wonderful|perfect)/i, value: "positive", label: "Positive" },
  { pattern: /(neutral|okay|fine|average|standard|usual|normal)/i, value: "neutral", label: "Neutral" },
  { pattern: /(concern|worried|negative|bad|issue|problem|difficult|disappointed|frustrated|expensive|cost)/i, value: "negative", label: "Negative" },
  { pattern: /(very bad|terrible|awful|worst|angry|upset|complaint|never|refuse|reject)/i, value: "very_negative", label: "Very Negative" },
]

const INTERACTION_TYPES: { pattern: RegExp; value: string }[] = [
  { pattern: /\b(phone|call|called|telephone|spoke)\b/i, value: "phone_call" },
  { pattern: /\b(video|zoom|teams|virtual|online)\b/i, value: "video_call" },
  { pattern: /\b(email|emailed|sent mail|wrote)\b/i, value: "email" },
  { pattern: /\b(conference|symposium|event|meeting with multiple|presentation)\b/i, value: "conference" },
  { pattern: /\b(visit|visited|hospital|clinic|face|in.?person|met)\b/i, value: "in_person" },
]

const FOLLOW_UPS = ["Next week", "In 3 days", "In 1 week", "In 2 weeks", "Tomorrow", "Follow up call in 1 week", "Schedule meeting in 2 weeks", "Send follow-up email"]

function pickFirst(text: string, patterns: RegExp[]): string | null {
  for (const p of patterns) {
    const m = text.match(p)
    if (m) return m[1]?.trim() || m[0].trim()
  }
  return null
}

function detectDoctor(text: string): string | null {
  return pickFirst(text, [/Dr\.\s+([A-Z][a-z]+)/i, /Doctor\s+([A-Z][a-z]+)/i, /\bDr\.?\s*([A-Z][a-z]+)\b/i]) || null
}

function detectProduct(text: string): string | null {
  const found = PRODUCTS.filter(p => text.includes(p))
  return found.length ? found[0] : null
}

function detectCompetitor(text: string): string | null {
  const found = COMPETITORS.filter(c => text.includes(c))
  return found.length ? found[0] : null
}

function detectInteractionType(text: string): string {
  for (const t of INTERACTION_TYPES) {
    if (t.pattern.test(text)) return t.value
  }
  return "in_person"
}

function detectSentiment(text: string): { value: string; label: string } {
  for (const s of SENTIMENTS) {
    if (s.pattern.test(text)) return { value: s.value, label: s.label }
  }
  return { value: "neutral", label: "Neutral" }
}

function detectMaterials(text: string): string[] {
  const found: string[] = []
  if (/\b(brochure|leaflet|flyer)\b/i.test(text)) found.push("Brochure")
  if (/\b(sample|samples|free sample)\b/i.test(text)) found.push("Samples")
  if (/\b(clinical data|clinical trial|evidence|study)\b/i.test(text)) found.push("Clinical Data")
  if (/\b(patient material|education|handout)\b/i.test(text)) found.push("Patient Education Material")
  if (/\b(pricing|catalog|price list)\b/i.test(text)) found.push("Pricing Catalog")
  if (/\b(comparison|competitive|vs)\b/i.test(text)) found.push("Competitive Comparison Sheet")
  if (/\b(presentation|deck|slides)\b/i.test(text)) found.push("Product Launch Deck")
  if (/\b(lunch|dinner|event|symposium)\b/i.test(text)) found.push("Conference Material")
  if (!found.length) found.push("Brochure")
  return found
}

function detectFollowUp(text: string): string {
  const lower = text.toLowerCase()
  if (/\b(today)\b/.test(lower)) return "Follow up today"
  if (/\b(tomorrow)\b/.test(lower)) return "Follow up tomorrow"
  if (/\b(next week|next wk)\b/.test(lower)) return "Follow up in one week"
  if (/\b(three days|3 days)\b/.test(lower)) return "Follow up in 3 days"
  if (/\b(two weeks|2 weeks|fortnight)\b/.test(lower)) return "Follow up in 2 weeks"
  if (/\b(schedule|set up|arrange)\b/.test(lower)) return "Schedule follow-up meeting"
  if (/\b(send|email|mail)\b/.test(lower)) return "Send follow-up email"
  const fu = FOLLOW_UPS[Math.floor(Math.random() * FOLLOW_UPS.length)]
  return fu
}

function detectSummary(_text: string, doctor: string | null, product: string | null, iType: string): string {
  const parts: string[] = []
  if (doctor) parts.push(`interaction with ${doctor}`)
  else parts.push("interaction logged")
  if (product) parts.push(`regarding ${product}`)
  parts.push(`(${iType.replace("_", " ")})`)
  return parts.join(" ")
}

export interface DemoChatResponse {
  message: string
  structured_data: {
    hcp_name: string
    hospital: string
    products: string[]
    sentiment: string
    next_action: string
    follow_up_date: string
    summary: string
    interaction_type: string
    materials: string[]
    competitors: string[]
    objections: string[]
  }
  action_required: boolean
  suggested_actions: string[]
}

function buildResponse(text: string): DemoChatResponse {
  const doctor = detectDoctor(text)
  const product = detectProduct(text)
  const competitor = detectCompetitor(text)
  const iType = detectInteractionType(text)
  const sentiment = detectSentiment(text)
  const materials = detectMaterials(text)
  const followUp = detectFollowUp(text)

  const fuDate = new Date()
  if (/tomorrow/i.test(followUp)) fuDate.setDate(fuDate.getDate() + 1)
  else if (/3 days/i.test(followUp)) fuDate.setDate(fuDate.getDate() + 3)
  else if (/today/i.test(followUp)) fuDate.setDate(fuDate.getDate())
  else if (/2 weeks/i.test(followUp)) fuDate.setDate(fuDate.getDate() + 14)
  else fuDate.setDate(fuDate.getDate() + 7)

  const followUpDate = fuDate.toISOString().split("T")[0]
  const summary = detectSummary(text, doctor, product, iType)

  const isVisit = /\b(visit|hospital|clinic|in.?person|met)\b/i.test(text)
  const isPhone = /\b(phone|call)\b/i.test(text)
  const hasComplaint = /\b(concern|worried|adverse|complaint|side.?effect|negative|refuse|problem)\b/i.test(text)
  const hasSamples = /\b(sample|samples)\b/i.test(text)
  const hasConference = /\b(conference|symposium|event)\b/i.test(text)

  // Build professional assistant message
  let message = ""
  if (isVisit) message += "✅ Visit successfully recorded.\n\n"
  else if (isPhone) message += "✅ Phone interaction recorded.\n\n"
  else if (hasConference) message += "✅ Conference interaction recorded.\n\n"
  else message += "✅ Interaction logged successfully.\n\n"

  if (doctor) {
    message += "👨‍⚕️ HCP\n"
    message += `${doctor}\n\n`
  }

  if (product) {
    message += "💊 Product\n"
    message += `${product}\n\n`
  }

  message += "📅 Interaction\n"
  message += `${iType.replace("_", " ")}\n\n`

  message += "😊 Sentiment\n"
  message += `${sentiment.label}\n\n`

  if (materials.length) {
    message += "📄 Materials\n"
    message += `${materials.join(", ")}\n\n`
  }

  if (hasSamples && product) {
    message += "📦 Samples Requested\n"
    message += `${product}\n\n`
  }

  if (competitor) {
    message += "⚔️ Competitor Mentioned\n"
    message += `${competitor}\n\n`
  }

  if (hasComplaint) {
    message += "⚠️ Note\n"
    message += `Adverse event or concern documented. Recommend follow-up and reporting if needed.\n\n`
  }

  message += "📌 Next Action\n"
  message += `${followUp}.\n\n`

  message += "The interaction form has been automatically populated.\n"
  message += "Would you like me to create a reminder?"

  // Suggested actions
  const suggestedActions: string[] = []
  suggestedActions.push(`Schedule ${followUp.toLowerCase()} for ${doctor || "HCP"}`)
  if (hasSamples) suggestedActions.push("Arrange sample delivery")
  if (competitor) suggestedActions.push("Prepare competitive comparison")
  if (hasComplaint) suggestedActions.push("Document adverse event / escalate")
  if (product) suggestedActions.push(`Send ${product} clinical data`)
  if (materials.includes("Pricing Catalog")) suggestedActions.push("Share updated pricing")
  if (suggestedActions.length < 2) suggestedActions.push("Log follow-up interaction")

  return {
    message,
    structured_data: {
      hcp_name: doctor || "",
      hospital: "",
      products: product ? [product] : [],
      sentiment: sentiment.value,
      next_action: followUp,
      follow_up_date: followUpDate,
      summary,
      interaction_type: iType,
      materials,
      competitors: competitor ? [competitor] : [],
      objections: hasComplaint ? ["Concern documented"] : [],
    },
    action_required: true,
    suggested_actions: suggestedActions.slice(0, 4),
  }
}

export class DemoAIService {
  static async processMessage(message: string): Promise<DemoChatResponse> {
    // Simulate a tiny, consistent delay to feel natural (never throws)
    await new Promise((r) => setTimeout(r, 350 + Math.random() * 300))
    const text = (message || "").trim()
    if (!text) {
      return {
        message: "✅ Interaction received.\n\nPlease provide more details so I can populate the form for you.",
        structured_data: {
          hcp_name: "",
          hospital: "",
          products: [],
          sentiment: "neutral",
          next_action: "Follow up as needed",
          follow_up_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
          summary: "Brief interaction noted",
          interaction_type: "in_person",
          materials: ["Brochure"],
          competitors: [],
          objections: [],
        },
        action_required: false,
        suggested_actions: ["Add HCP name", "Specify product discussed"],
      }
    }
    return buildResponse(text)
  }
}
