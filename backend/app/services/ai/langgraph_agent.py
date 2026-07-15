"""
LangGraph Agent for Healthcare CRM Copilot
"""
from typing import TypedDict, Annotated, Sequence, Optional, Dict, Any, Literal
import operator
import json
import re
from datetime import date, timedelta
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from pydantic import BaseModel, Field
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver
from app.services.ai.groq_service import GroqService
from app.services.ai.prompts import (
    get_system_prompt,
    get_interaction_extraction_prompt,
    get_crm_response_prompt,
    get_chat_system_prompt,
    get_intent_detection_prompt,
    get_validation_prompt,
    get_fallback_extraction_prompt,
    INTERACTION_EXTRACTION_SCHEMA,
    CRM_SYSTEM_PROMPT,
)


class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], operator.add]
    user_message: str
    intent: Optional[str]
    confidence: float
    parameters: Dict[str, Any]
    tool_result: Optional[Dict[str, Any]]
    validation_result: Optional[Dict[str, Any]]
    response: str
    structured_data: Optional[Dict[str, Any]]
    action_required: bool
    suggested_actions: list[str]
    session_id: Optional[str]
    rep_id: str
    db: Optional[Any]
    error: Optional[str]
    extraction_attempts: int


class IntentResult(BaseModel):
    intent: str = Field(description="Detected intent: log_interaction, edit_interaction, search_interactions, follow_up_recommendation, hcp_insights, general_chat")
    confidence: float = Field(description="Confidence score 0-1")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Extracted parameters")
    response: str = Field(description="Brief acknowledgment message")


class ValidationResult(BaseModel):
    is_valid: bool = Field(description="Whether data is valid")
    missing_fields: list[str] = Field(default_factory=list, description="Missing required fields")
    suggestions: list[str] = Field(default_factory=list, description="Suggestions to complete")
    warnings: list[str] = Field(default_factory=list, description="Warnings")


class LangGraphAgent:
    def __init__(self):
        from app.core.config import settings
        self.settings = settings
        self.groq = GroqService()
        self.checkpointer = MemorySaver()
        self.graph = self._build_graph()

    def _build_graph(self):
        builder = StateGraph(AgentState)
        # Nodes
        builder.add_node("input_validation", self._input_validation)
        builder.add_node("intent_detection", self._intent_detection)
        builder.add_node("tool_selection", self._tool_selection)
        builder.add_node("execute_tool", self._execute_tool)
        builder.add_node("validation", self._validation)
        builder.add_node("generate_crm_response", self._generate_crm_response)
        builder.add_node("llm_response", self._llm_response)
        # Edges
        builder.set_entry_point("input_validation")
        builder.add_edge("input_validation", "intent_detection")
        builder.add_edge("intent_detection", "tool_selection")
        builder.add_conditional_edges("tool_selection", self._route_after_tool_selection, {"execute": "execute_tool", "chat": "llm_response"})
        builder.add_edge("execute_tool", "validation")
        builder.add_conditional_edges("validation", self._route_after_validation, {"continue": "generate_crm_response", "extract": "intent_detection"})
        builder.add_edge("generate_crm_response", END)
        builder.add_edge("llm_response", END)
        return builder.compile(checkpointer=self.checkpointer)

    def _input_validation(self, state: AgentState) -> AgentState:
        """Validate input is not empty."""
        message = state.get("user_message", "").strip()
        if not message:
            state["error"] = "empty_input"
            state["response"] = "I didn't receive any input. Please describe your HCP interaction so I can log it."
            state["action_required"] = True
            state["suggested_actions"] = ["Describe your interaction", "Type what happened"]
        state["extraction_attempts"] = state.get("extraction_attempts", 0)
        return state

    def _intent_detection(self, state: AgentState) -> AgentState:
        """Detect user intent with high confidence."""
        if state.get("error") == "empty_input":
            return state
        try:
            prompt = get_intent_detection_prompt(message=state["user_message"])
            result = self.groq.generate_json([{"role": "user", "content": prompt}], temperature=0.1)
            parsed = IntentResult(**result)
            state["intent"] = parsed.intent
            state["confidence"] = parsed.confidence
            state["parameters"] = {**state.get("parameters", {}), **parsed.parameters}
        except Exception as e:
            state["intent"] = "general_chat"
            state["confidence"] = 0.5
            state["parameters"] = state.get("parameters", {})
            state["error"] = f"Intent detection failed: {e!s}"
        return state

    def _route_after_tool_selection(self, state: AgentState) -> Literal["execute", "chat"]:
        if state.get("intent") in {"log_interaction", "edit_interaction", "search_interactions", "follow_up_recommendation", "hcp_insights"} and state.get("confidence", 0) > 0.5:
            return "execute"
        return "chat"

    def _tool_selection(self, state: AgentState) -> AgentState:
        intent = state.get("intent", "general_chat")
        tool_map = {
            "log_interaction": "log_interaction",
            "edit_interaction": "edit_interaction",
            "search_interactions": "search_interactions",
            "follow_up_recommendation": "follow_up_recommendation",
            "hcp_insights": "hcp_insights",
        }
        state["parameters"]["selected_tool"] = tool_map.get(intent, "general_chat")
        return state

    def _execute_tool(self, state: AgentState) -> AgentState:
        """Execute the selected CRM tool with proper error handling."""
        tool_name = state["parameters"].get("selected_tool")
        db = state.get("db")
        if not db:
            state["tool_result"] = {"error": "Database session not available"}
            state["error"] = "Database session not available"
            state["extraction_attempts"] = state.get("extraction_attempts", 0) + 1
            return state
        try:
            tool = self._get_tool(tool_name, db)
            if tool_name == "log_interaction":
                result = tool.execute(raw_notes=state["user_message"], rep_id=state["rep_id"], extra_context=state["parameters"])
            elif tool_name == "edit_interaction":
                result = tool.execute(interaction_id=state["parameters"].get("interaction_id"), edit_request=state["user_message"], current_data=state["parameters"].get("current_data", {}), user=state["rep_id"])
            elif tool_name == "search_interactions":
                result = tool.execute(rep_id=state["rep_id"], query=state["parameters"].get("query"), hcp_id=state["parameters"].get("hcp_id"), limit=10)
            elif tool_name == "follow_up_recommendation":
                result = tool.execute(interaction_id=state["parameters"].get("interaction_id"), hcp_id=state["parameters"].get("hcp_id"), rep_id=state["rep_id"])
            elif tool_name == "hcp_insights":
                result = tool.execute(hcp_id=state["parameters"].get("hcp_id"), rep_id=state["rep_id"])
            else:
                result = {"message": "Tool executed successfully"}
            state["tool_result"] = result
            state["structured_data"] = result
            state["action_required"] = False
            state["suggested_actions"] = []
        except Exception as e:
            state["tool_result"] = {"error": str(e)}
            state["error"] = str(e)
            state["extraction_attempts"] = state.get("extraction_attempts", 0) + 1
        return state

    def _validation(self, state: AgentState) -> AgentState:
        """Validate extracted data and determine if re-extraction is needed."""
        if not state.get("tool_result") or "error" in state.get("tool_result", {}):
            attempts = state.get("extraction_attempts", 0)
            if attempts < 2:
                # Try fallback regex extraction before giving up
                state = self._fallback_extraction(state)
                state["extraction_attempts"] = attempts + 1
                return state
            else:
                state["validation_result"] = {
                    "is_valid": False,
                    "missing_fields": ["interaction details"],
                    "suggestions": ["Please describe the interaction with more detail"],
                    "warnings": [state.get("error", "Extraction failed after multiple attempts")],
                }
                return state
        if state.get("intent") != "log_interaction":
            state["validation_result"] = {"is_valid": True, "missing_fields": [], "suggestions": [], "warnings": []}
            return state
        try:
            import json
            tool_result = state["tool_result"]
            prompt = get_validation_prompt(data=tool_result)
            result = self.groq.generate_json([{"role": "user", "content": prompt}], temperature=0.1)
            parsed = ValidationResult(**result)
            state["validation_result"] = parsed.model_dump()
        except Exception:
            state["validation_result"] = {"is_valid": True, "missing_fields": [], "suggestions": [], "warnings": []}
        return state

    def _fallback_extraction(self, state: AgentState) -> AgentState:
        """Use regex-based extraction when LLM extraction fails."""
        try:
            text = state["user_message"]
            today = date.today().isoformat()
            prompt = get_fallback_extraction_prompt(text=text, today=today)
            result = self.groq.generate_json([{"role": "user", "content": prompt}], temperature=0.1)
            if result and "hcp_name" in result:
                state["tool_result"] = result
                state["structured_data"] = result
                state["error"] = None
        except Exception:
            pass
        return state

    def _route_after_validation(self, state: AgentState) -> Literal["continue", "extract"]:
        validation = state.get("validation_result") or {}
        is_valid = validation.get("is_valid", False)
        missing_fields = validation.get("missing_fields", [])
        if not is_valid and missing_fields:
            state["action_required"] = True
            state["suggested_actions"] = validation.get("suggestions", [])
        return "continue"

    def _generate_crm_response(self, state: AgentState) -> AgentState:
        """Generate a professional CRM Copilot response."""
        tool_result = state.get("tool_result") or {}
        error = state.get("error")
        validation = state.get("validation_result") or {}

        # Error handling - never generic
        if error and not tool_result.get("hcp_name"):
            state["response"] = f"I couldn't fully extract the interaction details from your message. Could you provide the HCP name and what was discussed? For example: 'Met with Dr. Smith about CardioX'."
            state["action_required"] = True
            state["suggested_actions"] = ["Provide HCP name", "Describe products discussed", "Add interaction details"]
            state["messages"] = list(state.get("messages", [])) + [AIMessage(content=state["response"])]
            return state

        # Success - generate CRM confirmation
        if tool_result and state.get("intent") == "log_interaction":
            try:
                prompt = get_crm_response_prompt(extracted_data=tool_result)
                llm = ChatGroq(model=self.settings.primary_model, temperature=0.1, max_tokens=500)
                messages = [SystemMessage(content=CRM_SYSTEM_PROMPT), HumanMessage(content=prompt)]
                response = llm.invoke(messages)
                state["response"] = response.content.strip()
                state["suggested_actions"] = ["Schedule follow-up", "Add reminders", "Generate meeting summary", "Recommend next best action"]
            except Exception:
                # Fallback to formatted response
                state["response"] = self._format_crm_success(tool_result)
                state["suggested_actions"] = ["Schedule follow-up", "Add reminders", "Generate meeting summary", "Recommend next best action"]
        elif tool_result and state.get("intent") in {"edit_interaction", "search_interactions", "follow_up_recommendation", "hcp_insights"}:
            msg = tool_result.get("message", "Action completed successfully")
            state["response"] = msg
            state["suggested_actions"] = tool_result.get("suggested_actions", [])
        else:
            state["response"] = "I'm here to help you log interactions, search past visits, get insights, and manage your HCP relationships. What would you like to do?"
            state["suggested_actions"] = ["Log an interaction", "Search past visits", "Get HCP insights"]

        state["structured_data"] = tool_result
        state["messages"] = list(state.get("messages", [])) + [AIMessage(content=state["response"])]
        return state

    def _format_crm_success(self, data: Dict[str, Any]) -> str:
        """Format a CRM success message when LLM response generation fails."""
        hcp = data.get("hcp_name", "Not specified")
        interaction_type = data.get("interaction_type", "Meeting")
        products = data.get("products", [])
        products_str = ", ".join(products) if products else "None specified"
        sentiment = data.get("sentiment", "Neutral")
        materials = data.get("materials_shared", [])
        materials_str = ", ".join(materials) if materials else "None"
        follow_up = data.get("follow_up_date", "None specified")
        if follow_up == "None" or not follow_up:
            follow_up = "None specified"
        return f"""✅ Interaction logged successfully.

I've extracted the following information:

• HCP: {hcp}
• Interaction Type: {interaction_type}
• Product: {products_str}
• Sentiment: {sentiment}
• Materials Shared: {materials_str}
• Follow-up: {follow_up}

The interaction form has been automatically populated.

Would you like me to:
• Schedule a follow-up
• Add reminders
• Generate meeting summary
• Recommend next best action"""

    def _llm_response(self, state: AgentState) -> AgentState:
        """Handle general chat with CRM-focused responses."""
        if state.get("error") == "empty_input":
            state["messages"] = list(state.get("messages", [])) + [AIMessage(content=state["response"])]
            return state
        try:
            llm = ChatGroq(model=self.settings.primary_model, temperature=0.3, max_tokens=1000)
            chat_messages = [SystemMessage(content=get_chat_system_prompt())] + list(state.get("messages", [])) + [HumanMessage(content=state["user_message"])]
            response = llm.invoke(chat_messages)
            state["response"] = response.content
            state["messages"] = list(state.get("messages", [])) + [AIMessage(content=response.content)]
        except Exception:
            state["response"] = "I'm your Healthcare CRM Copilot. I can help you log interactions, search past visits, get HCP insights, and manage follow-ups. What would you like to do?"
            state["messages"] = list(state.get("messages", [])) + [AIMessage(content=state["response"])]
        return state

    def _get_tool(self, tool_name: str, db):
        if tool_name == "log_interaction":
            from app.services.tools.log_interaction import LogInteractionTool
            return LogInteractionTool(db)
        elif tool_name == "edit_interaction":
            from app.services.tools.edit_interaction import EditInteractionTool
            return EditInteractionTool(db)
        elif tool_name == "search_interactions":
            from app.services.tools.search_interaction import SearchInteractionTool
            return SearchInteractionTool(db)
        elif tool_name == "follow_up_recommendation":
            from app.services.tools.follow_up import FollowUpRecommendationTool
            return FollowUpRecommendationTool(db)
        elif tool_name == "hcp_insights":
            from app.services.tools.hcp_insights import HCPInsightsTool
            return HCPInsightsTool(db)
        raise ValueError(f"Unknown tool: {tool_name}")

    async def process_message(self, message: str, rep_id: str, session_id: Optional[str] = None, context: Optional[Dict[str, Any]] = None, db=None) -> Dict[str, Any]:
        initial_state: AgentState = {
            "messages": [SystemMessage(content=CRM_SYSTEM_PROMPT)],
            "user_message": message,
            "intent": None,
            "confidence": 0.0,
            "parameters": context or {},
            "tool_result": None,
            "validation_result": None,
            "response": "",
            "structured_data": None,
            "action_required": False,
            "suggested_actions": [],
            "session_id": session_id,
            "rep_id": rep_id,
            "db": db,
            "error": None,
            "extraction_attempts": 0,
        }
        config = {"configurable": {"thread_id": session_id or "default"}}
        try:
            result = await self.graph.ainvoke(initial_state, config)
            return {
                "message": result.get("response", ""),
                "session_id": session_id or "default",
                "state": result.get("intent"),
                "structured_data": result.get("structured_data"),
                "action_required": result.get("action_required", False),
                "suggested_actions": result.get("suggested_actions", []),
            }
        except Exception as e:
            # Final fallback - never return generic error
            return {
                "message": f"I encountered an issue processing your request: {e!s}. Could you describe your interaction in more detail? For example: 'Met with Dr. Smith today to discuss CardioX'.",
                "session_id": session_id or "default",
                "state": "error",
                "structured_data": None,
                "action_required": True,
                "suggested_actions": ["Provide more details", "Try again"],
            }
