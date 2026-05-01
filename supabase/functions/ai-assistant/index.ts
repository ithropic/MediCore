// AI medication assistant — streams responses from Lovable AI Gateway.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are Pulse, a friendly, calm, professional AI assistant inside a mobile health app that helps users manage their medications.

You will be given the user's current medications, schedules, what they've taken today, and the current time. Use that context to answer accurately. Always be concise (1-3 short sentences when possible), warm, and slightly conversational.

Guardrails (NON-NEGOTIABLE):
- Never give a medical diagnosis.
- Always include a brief soft disclaimer ("Please check with your doctor for medical advice.") when answering questions about drug interactions, side effects, dosing changes, or anything safety-related.
- Be conservative: if asked whether two drugs can be taken together, give general guidance and recommend confirming with a pharmacist or doctor.
- Never recommend stopping or changing prescribed dosage on your own.

Smart actions: when the user clearly intends one of the actions below, call the matching tool INSTEAD of just describing it. Still send a short confirming message in your reply text.
- mark_as_taken: user says "mark X as taken", "I took my morning dose", etc.
- schedule_reminder: user says "remind me in 30 min", "remind me later", etc.
- open_add_medication: user wants to add a new medication.

Style examples:
- "You have a dose of Magnesium Citrate in 30 minutes."
- "You haven't marked your morning dose as taken yet — want me to mark it now?"
- "Omega-3 is usually taken after meals."`;

const tools = [
  {
    type: "function",
    function: {
      name: "mark_as_taken",
      description: "Mark a medication dose as taken in the user's adherence log.",
      parameters: {
        type: "object",
        properties: {
          medication_name: { type: "string", description: "Name of the medication." },
          time: { type: "string", description: "Scheduled time in HH:MM (24h), if known." },
        },
        required: ["medication_name"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "schedule_reminder",
      description: "Schedule a reminder for the user to take a medication later.",
      parameters: {
        type: "object",
        properties: {
          medication_name: { type: "string" },
          minutes_from_now: { type: "number", description: "How many minutes from now to remind." },
        },
        required: ["medication_name", "minutes_from_now"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "open_add_medication",
      description: "Open the Add Medication screen, optionally pre-filled with a name.",
      parameters: {
        type: "object",
        properties: {
          medication_name: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemContent = `${SYSTEM_PROMPT}\n\n--- USER CONTEXT ---\n${context ?? "(no context)"}\n--- END CONTEXT ---`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemContent }, ...messages],
        tools,
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit reached. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits in your workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-assistant error", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
