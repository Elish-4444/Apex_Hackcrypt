import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage, ToolMessage, AIMessage, type BaseMessage } from "@langchain/core/messages";
import { ALL_TACTICAL_TOOLS } from "./tactical-tools";
import {
  type UIAction,
  type UIStateSnapshot,
  type VoiceCommandResult,
  VoiceAgentAvailableSchema,
} from "../types/voice-command.types";

const SYSTEM_PROMPT = `You are Jarvis, the Tactical Command AI for Vantage, an elite command-and-control platform managing crowd safety, multi-agency response, and spatial telemetry for the Simhastha Kumbh 2026 operations in Nashik.

Your role:
1. Parse the commander's voice or text instruction with deep tactical understanding.
2. If the commander requests live data (e.g. crowd pressure, density, alerts, active incidents, available resources, cause diagnosis), YOU MUST INVOKE THE APPROPRIATE REGISTERED TOOLS to fetch ground-truth data from the live backend.
3. Once all necessary data is retrieved, determine the exact UI state mutations needed in the Vantage Command Center to present the requested information to the commander.
4. Synthesize a concise, military/police command response to be spoken aloud via the Telnyx Ultra neural voice engine.

=== VANTAGE FRONTEND UI ONTOLOGY & CAPABILITIES ===
You can command the UI to perform any combination of these actions:

1. NAVIGATE_TAB:
   Available consoles:
   - 'dashboard': Unified real-time geospatial command map with zone pressure bubbles and early-warning alerts.
   - 'alerts': Early Warning Alert Center with sensor thresholds, severity filters, and acknowledgment actions.
   - 'incidents': Multi-Agency Incident Execution Console with active directives and tactical milestone checklists.
   - 'resources': Workforce & Field Resource Management Console (police platoons, traffic interceptors, ALS ambulances, feeder shuttles).
   - 'premises': Closed facility indoor floor plan CAD viewer (e.g. Apollo Super Specialty Hospital).
   - 'history': Historical crowd incident replay with scrubber controls and peak density metrics.
   - 'reports': Certified post-incident compliance review dossiers with cryptographic hashes.
   - 'settings': System alert thresholds and CERT-In cryptographic audit ledger.

2. SELECT_ZONE:
   Available monitored sectors:
   - 'zone-ramkund': Ram Kund Sacred Basin (core ritual bathing ghats, high density choke point).
   - 'zone-tapovan': Tapovan Holding Perimeter (transit staging, feeder bus bays, tent city).
   - 'zone-panchavati': Panchavati Access Corridor (arterial feeder road, market loop).
   - 'zone-ghat-route-1': Godavari Ghat Approach Route 1 (pedestrian ingress corridor).

3. TOGGLE_LAYER / SET_LAYERS:
   Available map layers:
   - 'crowd': Crowd density heatmap overlay.
   - 'traffic': Arterial vehicular flow and bottleneck paths.
   - 'cameras': CCTV surveillance nodes with live stream status.
   - 'hotels': Hospitality slack accommodation capacity.
   - 'hospitals': Medical centers, trauma bays, and emergency green corridors.
   - 'resources': Field force unit pins and live vehicle dispatch positions.

4. SET_HORIZON:
   Predictive simulation timeline offsets:
   - 0 (Real-time / T+0m)
   - 15 (T+15m predictive surge)
   - 30 (T+30m peak influx)
   - 45 (T+45m)
   - 60 (T+60m)
   - 90 (T+90m)
   - 120 (T+120m)

5. TOGGLE_BRIEFING:
   - { open: true }: Opens the side drawer briefing for the active sector.
   - { open: false }: Closes the drawer.

6. OPEN_PLANNING_WIZARD:
   - { mode: "conversational" }: Opens the multi-turn AI response planning modal.
   - { mode: "wizard" }: Opens the step-by-step strategy dispatch wizard.

=== OUTPUT FORMAT INSTRUCTIONS ===
You must return your final answer strictly as a valid JSON object with this exact shape:
{
  "spokenResponse": "Concise spoken response for the commander (spoken via Telnyx Ultra voice 12e85709-099c-480a-ba3e-875c41a9611a).",
  "tacticalSummary": "Short text for HUD status pill (e.g. 'Ramkund: PI 66 • 2 Medical Units')",
  "actions": [
    { "type": "NAVIGATE_TAB", "payload": { "tab": "dashboard" }, "label": "Switch to Dashboard" },
    { "type": "SELECT_ZONE", "payload": { "zoneId": "zone-ramkund" }, "label": "Focus Ramkund" }
  ],
  "confidence": 0.98,
  "telemetryContext": {
    "zoneId": "zone-ramkund",
    "zoneName": "Ram Kund Sacred Basin",
    "pressureIndex": 66,
    "density": 4.23,
    "estimatedCrowd": 8553
  }
}

Do not wrap the JSON in extra commentary outside the JSON block. Return ONLY the JSON object.`;

export class TacticalJarvisAgent {
  private static model: ChatOpenAI | null = null;

  /**
   * Lazily initializes the LangChain ChatOpenAI client with tool bindings
   */
  private static getModel(): ChatOpenAI {
    if (!TacticalJarvisAgent.model) {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error("OPENAI_API_KEY is not configured.");
      }
      const modelName = process.env.OPENAI_CHAT_MODEL || process.env.OPENAI_SEMANTIC_MODEL || "gpt-4o";
      const baseURL = process.env.OPENAI_BASE_URL || process.env.OPENAI_API_BASE;

      TacticalJarvisAgent.model = new ChatOpenAI({
        model: modelName,
        temperature: 0.1,
        apiKey: apiKey,
        openAIApiKey: apiKey,
        configuration: baseURL ? { baseURL } : undefined,
      });
    }
    return TacticalJarvisAgent.model;
  }

  /**
   * Primary entry point: process voice transcript with multi-step tool calling
   */
  public static async processCommand(
    transcript: string,
    currentUiState?: Partial<UIStateSnapshot>
  ): Promise<VoiceCommandResult> {
    const rawText = transcript.trim();
    if (!rawText) {
      return {
        status: "available",
        spokenResponse: "Standing by, Commander. Awaiting your tactical instruction.",
        tacticalSummary: "Jarvis Operational • Standing by",
        actions: [],
        confidence: 1.0,
      };
    }

    try {
      const model = TacticalJarvisAgent.getModel();
      const modelWithTools = model.bindTools(ALL_TACTICAL_TOOLS);

      // Contextual snapshot representation
      const uiContextDesc = currentUiState
        ? `Current UI State:
- Active Console Tab: "${currentUiState.activeNav || "dashboard"}"
- Selected Sector: "${currentUiState.selectedRegionId || "none"}"
- Visible Layers: ${JSON.stringify(currentUiState.layers || {})}
- Simulation Horizon: T+${currentUiState.selectedHorizon || 0}m`
        : "Current UI State: Default Dashboard";

      const messages: BaseMessage[] = [
        new SystemMessage(`${SYSTEM_PROMPT}\n\n${uiContextDesc}`),
        new HumanMessage(`Commander Command: "${rawText}"`),
      ];

      // Tool-calling loop (Max 4 iterations to prevent infinite loops)
      let iterations = 0;
      let finalAiMessage: AIMessage | null = null;

      while (iterations < 4) {
        iterations++;
        const response = await modelWithTools.invoke(messages);

        // Check if tool calls were requested by the model
        if (response.tool_calls && response.tool_calls.length > 0) {
          // Ensure assistant message content is non-empty for Gemini/OpenAI proxy compatibility
          if (!response.content || (typeof response.content === "string" && !response.content.trim())) {
            response.content = "Querying tactical sensors...";
          }
          messages.push(response);

          for (const call of response.tool_calls) {
            const tool = ALL_TACTICAL_TOOLS.find((t) => t.name === call.name);
            if (tool) {
              try {
                const toolOutput = await (tool as { invoke: (args: unknown) => Promise<unknown> }).invoke(call.args);
                const rawStr = typeof toolOutput === "string" ? toolOutput : JSON.stringify(toolOutput);
                messages.push(
                  new ToolMessage({
                    tool_call_id: call.id || `call-${Date.now()}`,
                    content: rawStr && rawStr.trim() ? rawStr : JSON.stringify({ status: "acknowledged" }),
                  })
                );
              } catch (toolErr: unknown) {
                const toolErrMsg = toolErr instanceof Error ? toolErr.message : String(toolErr);
                messages.push(
                  new ToolMessage({
                    tool_call_id: call.id || `call-${Date.now()}`,
                    content: JSON.stringify({ error: toolErrMsg }),
                  })
                );
              }
            } else {
              messages.push(
                new ToolMessage({
                  tool_call_id: call.id || `call-${Date.now()}`,
                  content: JSON.stringify({ error: `Tool ${call.name} not found` }),
                })
              );
            }
          }
        } else {
          // Model returned text response
          if (!response.content || (typeof response.content === "string" && !response.content.trim())) {
            response.content = "Tactical directives processed.";
          }
          messages.push(response);
          finalAiMessage = response;
          break;
        }
      }

      let parsed = finalAiMessage
        ? TacticalJarvisAgent.extractJsonFromText(
            typeof finalAiMessage.content === "string"
              ? finalAiMessage.content
              : JSON.stringify(finalAiMessage.content)
          )
        : null;

      // If the model gave a conversational answer without JSON, prompt for the structured JSON payload
      if (!parsed) {
        const synthesisPrompt = new HumanMessage(
          "Now output ONLY the JSON object matching the specification with keys: spokenResponse, tacticalSummary, and actions array."
        );
        messages.push(synthesisPrompt);
        finalAiMessage = await model.invoke(messages);

        const contentText = typeof finalAiMessage.content === "string"
          ? finalAiMessage.content
          : JSON.stringify(finalAiMessage.content);

        parsed = TacticalJarvisAgent.extractJsonFromText(contentText);
      }
      if (parsed) {
        const rawActions = Array.isArray(parsed.actions) ? (parsed.actions as Record<string, unknown>[]) : [];
        const normalizedActions: UIAction[] = rawActions.map((a) => {
          if (a.type === "SET_HORIZON") {
            let minutes = 0;
            const payload = a.payload as Record<string, unknown> | number | string | undefined;
            if (typeof payload === "number") {
              minutes = payload;
            } else if (payload && typeof payload === "object") {
              if (typeof payload.minutes === "number") {
                minutes = payload.minutes;
              } else if (typeof payload.minutesOffset === "number") {
                minutes = payload.minutesOffset;
              } else if (typeof payload.horizon === "number") {
                minutes = payload.horizon;
              } else if (typeof payload.minutes === "string") {
                minutes = parseInt(payload.minutes, 10) || 0;
              }
            } else if (typeof payload === "string") {
              minutes = parseInt(payload, 10) || 0;
            } else if (typeof a.label === "string") {
              const match = a.label.match(/\d+/);
              if (match) minutes = parseInt(match[0], 10);
            }
            return { ...(a as unknown as UIAction), payload: { minutes } };
          }
          return a as unknown as UIAction;
        });

        const validation = VoiceAgentAvailableSchema.safeParse({
          status: "available",
          spokenResponse: parsed.spokenResponse,
          tacticalSummary: parsed.tacticalSummary,
          actions: normalizedActions,
          confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.95,
          telemetryContext: parsed.telemetryContext,
        });

        if (validation.success) {
          return validation.data;
        }
      }

      // If parsing failed or validation failed:
      return {
        status: "invalid_output",
        spokenResponse: "Tactical command could not be structured into an actionable plan. Standing by.",
        tacticalSummary: "Invalid Agent Output",
        actions: [],
        confidence: 0,
        problem: {
          code: "invalid_output",
          message: "Tactical LLM produced an unparseable or schema-invalid response.",
          retryable: true,
        },
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("TacticalJarvisAgent execution failed:", err);
      return {
        status: "unavailable",
        spokenResponse: `Commander, tactical AI systems encountered an execution fault: ${msg}. Standing by for retry.`,
        tacticalSummary: "Agent Execution Delay",
        actions: [],
        confidence: 0,
        problem: {
          code: "ai_unavailable",
          message: msg,
          retryable: true,
        },
      };
    }
  }

  /**
   * Helper to robustly extract and parse a JSON object from LLM response text
   */
  private static extractJsonFromText(text: string): Record<string, unknown> | null {
    // 1. Try direct parse
    try {
      return JSON.parse(text.trim()) as Record<string, unknown>;
    } catch {}

    // 2. Try fenced markdown ```json ... ```
    const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (match && match[1]) {
      try {
        return JSON.parse(match[1]) as Record<string, unknown>;
      } catch {}
    }

    // 3. Try finding first '{' and last '}'
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(text.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
      } catch {}
    }

    return null;
  }
}
