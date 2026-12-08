// Provider-neutral model adapter for the supervisor pilot. Every provider has ONE method:
//   ask(system, prompt) -> Promise<string>   (the model's raw text; the caller validates it with core.validateDecision)
// and may throw an Error whose .kind is "config" | "rate_limited" | "unavailable". A provider gets no tool, no shell and no
// state; what it returns is untrusted text and goes through the same schema check, gate rules and neutralising as any other.
// Order is Gemini free tier first; a local model is only a fallback when the owner sets LOCAL_SUPERVISOR_URL, and only on
// hardware the owner already has (no download, purchase or hosting is done by this code).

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

/** Groq (OpenAI-compatible). Free plan only: runs only when the owner has set GROQ_FREE_PLAN_CONFIRMED=true. No paid fallback, no redirects, key only in the Authorization header. */
export function groqProvider({ apiKey, model, freeConfirmed, fetchFn = fetch }) {
  return {
    name: "groq",
    model,
    async ask(system, prompt) {
      if (freeConfirmed !== "true") throw fail("config", "free_plan_not_confirmed");
      if (!model || !/^[A-Za-z0-9._:/-]+$/.test(model)) throw fail("config", "model_not_set");
      if (!apiKey) throw fail("config", "key_not_set");
      let r;
      try {
        r = await fetchFn("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model,
            messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
            response_format: { type: "json_object" },
            temperature: 0,
            max_tokens: 600,
            stream: false,
          }),
          redirect: "error",
          signal: AbortSignal.timeout(25000),
        });
      } catch { throw fail("unavailable", "groq_network"); }
      if (r.status === 429) throw fail("rate_limited", "groq_429");
      if (!r.ok) throw fail("unavailable", `groq_${r.status}`);
      const j = await r.json().catch(() => null);
      const t = j?.choices?.[0]?.message?.content;
      if (typeof t !== "string") throw fail("unavailable", "groq_empty");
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
