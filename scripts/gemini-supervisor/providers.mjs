// Provider-neutral model adapter for the supervisor pilot. Every provider has ONE method:
//   ask(system, prompt) -> Promise<string>   (the model's raw text; the caller validates it with core.validateDecision)
// and may throw an Error whose .kind is "config" | "rate_limited" | "unavailable". A provider gets no tool, no shell and no
// state; what it returns is untrusted text and goes through the same schema check, gate rules and neutralising as any other.
// Order in hosted runs: Groq free plan (openai/gpt-oss-20b) first, then Gemini free tier; a local model only in a manual
// loopback evaluation on hardware the owner already has (no download, purchase or hosting is done by this code).

const fail = (kind, msg) => Object.assign(new Error(msg), { kind });

/** A local model server must be on this machine or the owner's private network (loopback or RFC 1918), never the internet. */
export function isLocalUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;
  if (u.username || u.password) return false;
  const h = u.hostname.replace(/^\[|\]$/g, "");
  if (h === "localhost" || h === "::1") return true;
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (m.slice(1).some((x) => Number(x) > 255)) return false;
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

export function geminiProvider({ apiKey, model, fetchFn = fetch }) {
  return {
    name: "gemini",
    model,
    async ask(system, prompt) {
      if (!model || !/^[A-Za-z0-9._-]+$/.test(model)) throw fail("config", "model_not_set");
      if (!apiKey) throw fail("config", "key_not_set");
      let r;
      try {
        r = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0, maxOutputTokens: 600 },
          }),
          redirect: "error",
          signal: AbortSignal.timeout(25000),
        });
      } catch { throw fail("unavailable", "gemini_network"); }
      if (r.status === 429) throw fail("rate_limited", "gemini_429");
      if (!r.ok) throw fail("unavailable", `gemini_${r.status}`);
      const j = await r.json().catch(() => null);
      const t = j?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof t !== "string") throw fail("unavailable", "gemini_empty");
      return t;
    },
  };
}

/** Groq's OpenAI-compatible endpoint (owner, 8 Dec 2026). Fixed: never taken from a report, a variable or a reply. */
export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
/** Preferred free-plan reasoning model (owner: "preferably gpt-oss-20b"). GROQ_SUPERVISOR_MODEL may override it. */
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
/** gpt-oss models think before answering; their reasoning tokens count against max_completion_tokens. */
export const isGroqReasoningModel = (model) => /^openai\/gpt-oss-/.test(String(model));

/** The exact request body sent to Groq (exported so tests and the smoke check can see it is minimal). */
export function groqBody(model, system, prompt) {
  const body = {
    model,
    messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0,
    stream: false,
  };
  if (isGroqReasoningModel(model)) {
    body.reasoning_effort = "low"; // short thinking keeps tokens (and free-plan quota) small
    body.include_reasoning = false; // the model's chain of thought is never returned, logged or posted
    body.max_completion_tokens = 2000; // room for low-effort reasoning + the short JSON answer
  } else {
    body.max_completion_tokens = 600;
  }
  return body;
}

/** Groq (OpenAI-compatible). Free plan only: runs only when the owner has set GROQ_FREE_PLAN_CONFIRMED=true. No paid fallback, no redirects, key only in the Authorization header. */
export function groqProvider({ apiKey, model, freeConfirmed, fetchFn = fetch }) {
  model = model || DEFAULT_GROQ_MODEL;
  return {
    name: "groq",
    model,
    lastUsage: null,
    async ask(system, prompt) {
      if (freeConfirmed !== "true") throw fail("config", "free_plan_not_confirmed");
      if (!/^[A-Za-z0-9._:/-]+$/.test(model) || model.includes("..")) throw fail("config", "model_not_set");
      if (!apiKey) throw fail("config", "key_not_set");
      let r;
      try {
        r = await fetchFn(`${GROQ_BASE_URL}/chat/completions`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
          body: JSON.stringify(groqBody(model, system, prompt)),
          redirect: "error",
          signal: AbortSignal.timeout(25000),
        });
      } catch { throw fail("unavailable", "groq_network"); }
      if (r.status === 429) throw fail("rate_limited", "groq_429");
      if (r.status === 401 || r.status === 403) throw fail("config", `groq_${r.status}`);
      if (!r.ok) throw fail("unavailable", `groq_${r.status}`);
      const j = await r.json().catch(() => null);
      const u = j?.usage;
      // Numbers only, for quota accounting; never any text from the reply.
      this.lastUsage = u ? { prompt: Number(u.prompt_tokens) || 0, completion: Number(u.completion_tokens) || 0, total: Number(u.total_tokens) || 0 } : null;
      const choice = j?.choices?.[0];
      if (choice?.finish_reason === "length") throw fail("unavailable", "groq_truncated");
      const t = choice?.message?.content;
      if (typeof t !== "string" || !t.trim()) throw fail("unavailable", "groq_empty");
      return t;
    },
  };
}

/** Any OpenAI-compatible local server (Ollama, llama.cpp server, LM Studio) on this machine or the private network. */
export function localProvider({ baseUrl, model, fetchFn = fetch }) {
  return {
    name: "local",
    model,
    async ask(system, prompt) {
      if (!baseUrl || !isLocalUrl(baseUrl)) throw fail("config", "local_url_not_private");
      if (!model || !/^[A-Za-z0-9._:/-]+$/.test(model)) throw fail("config", "local_model_not_set");
      let r;
      try {
        r = await fetchFn(`${baseUrl.replace(/\/+$/, "")}/v1/chat/completions`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            model,
            messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
            response_format: { type: "json_object" },
            temperature: 0,
            max_tokens: 600,
            stream: false,
          }),
          redirect: "error", // never follow a redirect off the private endpoint; no credentials are ever sent
          signal: AbortSignal.timeout(120000), // CPU-only inference is slow
        });
      } catch { throw fail("unavailable", "local_network"); }
      if (!r.ok) throw fail("unavailable", `local_${r.status}`);
      const j = await r.json().catch(() => null);
      const t = j?.choices?.[0]?.message?.content;
      if (typeof t !== "string") throw fail("unavailable", "local_empty");
      return t;
    },
  };
}

/** Test/dry-run provider: returns a fixed reply (or throws a chosen kind). Never touches the network. */
export function mockProvider({ reply, throwKind, name = "mock" }) {
  return {
    name,
    model: "mock",
    async ask() {
      if (throwKind) throw fail(throwKind, `mock_${throwKind}`);
      return reply;
    },
  };
}

/** Try providers in order; move on only when one is unavailable, rate-limited or not configured. One request per provider. */
export async function askChain(providers, system, prompt) {
  const tried = [];
  for (const p of providers) {
    try {
      const text = await p.ask(system, prompt);
      return { ok: true, text, provider: p.name, model: p.model, tried };
    } catch (e) {
      tried.push(`${p.name}:${e.kind ?? "error"}`);
    }
  }
  return { ok: false, tried };
}
