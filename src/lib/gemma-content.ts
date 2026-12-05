import { supabase } from "@/integrations/supabase/client";
import type { GemmaErrorCode } from "@/lib/gemma-core";

const p = (en: string, te: string) => ({ en, te });
export const gemmaUi = {
  readBtn: p("Read with Gemma AI (optional)", "Gemma AI తో చదవండి (ఐచ్ఛికం)"),
  disclosure: p(
    "Optional cloud reading: the saved photos of this draft leave this phone and go to Google's free Gemma service. Google may use free-tier inputs to improve its products. Use only for medicine packs and business invoices — never prescriptions or patient/customer details. Results are suggestions only; you check every field.",
    "ఐచ్ఛిక క్లౌడ్ చదవడం: ఈ డ్రాఫ్ట్ ఫోటోలు ఈ ఫోన్ నుండి Google ఉచిత Gemma సేవకు వెళ్తాయి. ఉచిత సేవలో పంపిన వాటిని Google తన ఉత్పత్తుల మెరుగుదలకు వాడవచ్చు. మందుల ప్యాక్‌లు, వ్యాపార ఇన్వాయిస్‌లకు మాత్రమే వాడండి — ప్రిస్క్రిప్షన్లు, రోగి/కస్టమర్ వివరాలు ఎప్పుడూ కాదు. ఫలితాలు సూచనలు మాత్రమే; ప్రతి వివరం మీరే తనిఖీ చేయాలి.",
  ),
  agree: p("Send these saved photos to Google and automatically fill empty fields for my review.", "ఈ సేవ్ చేసిన ఫోటోలను Google కు పంపి, నేను తనిఖీ చేయడానికి ఖాళీ వివరాలను ఆటోమేటిక్‌గా నింపండి."),
  consentNeeded: p("Automatic AI reading needs your cloud consent below. Photo storage consent alone does not send photos to Google.", "ఆటోమేటిక్ AI చదవడానికి కింద క్లౌడ్ అనుమతి అవసరం. ఫోటోలు సేవ్ చేయడానికి ఇచ్చిన అనుమతితో మాత్రమే Google కు పంపము."),
  reading: p("Gemma AI is reading… you can keep typing.", "Gemma AI చదువుతోంది… మీరు టైప్ చేస్తూ ఉండవచ్చు."),
  done: p("Gemma suggestions filled only empty fields. Check each one, then tick the confirm box.", "Gemma సూచనలు ఖాళీ వివరాలను మాత్రమే నింపాయి. ప్రతిదీ తనిఖీ చేసి, నిర్ధారణ పెట్టె టిక్ చేయండి."),
  stopBtn: p("Stop AI and type myself", "AI ఆపి నేనే టైప్ చేస్తాను"),
  stopped: p("Gemma reading stopped. Nothing was filled; type the details.", "Gemma చదవడం ఆపాము. ఏమీ నింపలేదు; వివరాలు టైప్ చేయండి."),
  saleManual: p("Sales bills may contain customer details, so they are typed by hand only.", "అమ్మకాల బిల్లుల్లో కస్టమర్ వివరాలు ఉండవచ్చు, కాబట్టి వాటిని చేతితో మాత్రమే టైప్ చేయాలి."),
  explainBtn: p("Explain this report (optional, Gemma AI)", "ఈ నివేదికను వివరించండి (ఐచ్ఛికం, Gemma AI)"),
  explainNote: p("Only totals and counts with codes like I1 are sent — no names, batches, photos or contacts. Google may use free-tier inputs to improve its products.", "మొత్తాలు, లెక్కలు, I1 వంటి కోడ్‌లు మాత్రమే పంపబడతాయి — పేర్లు, బ్యాచ్‌లు, ఫోటోలు, సంప్రదింపులు కాదు. ఉచిత సేవలో పంపిన వాటిని Google వాడవచ్చు."),
  generated: p("Generated explanation — may be wrong. The numbers in the table above are the record.", "AI రాసిన వివరణ — తప్పు కావచ్చు. పై పట్టికలోని సంఖ్యలే అసలు రికార్డు."),
  subset: p("Explanation covers only the first {n} of {total} items with movements.", "వివరణ కదలికలు ఉన్న {total} వస్తువుల్లో మొదటి {n} మాత్రమే కవర్ చేస్తుంది."),
};
export const gemmaErrors: Record<GemmaErrorCode, { en: string; te: string }> = {
  not_configured: p("Photo reading failed: this app's Google reader key is missing or was rejected. A key saved only in Supabase is not available to this reader. Your original photos are saved; no Google suggestions were filled and this draft is not stock. The owner must connect the existing Google key to this app's reader.", "ఫోటో చదవడం విఫలమైంది: ఈ యాప్ Google రీడర్ కీ లేదు లేదా తిరస్కరించబడింది. Supabase లో మాత్రమే సేవ్ చేసిన కీ ఈ రీడర్‌కు అందదు. అసలు ఫోటోలు సేవ్ అయ్యాయి; Google సూచనలు నింపలేదు, ఈ డ్రాఫ్ట్ స్టాక్ కాదు. యజమాని ఇప్పటికే ఉన్న Google కీని ఈ యాప్ రీడర్‌కు కలపాలి."),
  quota: p("Gemma's free daily limit is used up. Try later, or type the details.", "Gemma ఉచిత రోజువారీ పరిమితి అయిపోయింది. తర్వాత ప్రయత్నించండి లేదా టైప్ చేయండి."),
  unauthorized: p("Please sign in again.", "దయచేసి మళ్ళీ సైన్ ఇన్ చేయండి."),
  forbidden: p("These photos are not available to you for reading.", "ఈ ఫోటోలు మీకు చదవడానికి అందుబాటులో లేవు."),
  bad_input: p("Only JPG/PNG/WebP photos up to 4 MB each can be read. Type the details instead.", "ఒక్కొక్కటి 4 MB వరకు JPG/PNG/WebP ఫోటోలు మాత్రమే చదవగలం. వివరాలు టైప్ చేయండి."),
  blocked: p("Gemma declined to read this. Type the details.", "Gemma దీనిని చదవలేదు. వివరాలు టైప్ చేయండి."),
  truncated: p("Gemma's answer was cut off, so nothing was filled. Type the details.", "Gemma జవాబు అసంపూర్తిగా ఉంది, ఏమీ నింపలేదు. వివరాలు టైప్ చేయండి."),
  bad_response: p("Gemma's answer was not usable, so nothing was filled.", "Gemma జవాబు ఉపయోగపడలేదు, ఏమీ నింపలేదు."),
  timeout: p("Gemma took too long. Try again or type the details.", "Gemma చాలా సమయం తీసుకుంది. మళ్ళీ ప్రయత్నించండి లేదా టైప్ చేయండి."),
  unchecked_numbers: p("The explanation used numbers that are not in this report, so it was not shown. Use the report above, or try again.", "వివరణలో ఈ నివేదికలో లేని సంఖ్యలు ఉన్నాయి, అందుకే చూపలేదు. పై నివేదికనే వాడండి, లేదా మళ్ళీ ప్రయత్నించండి."),
  shop_limit: p("This shop's monthly share of paid AI reading is used up. Choose Gemma (free) or the Meta AI app for the rest.", "ఈ షాప్ నెలవారీ చెల్లింపు AI చదవడం వాటా అయిపోయింది. మిగతావాటికి Gemma (ఉచితం) లేదా Meta AI యాప్ ఎంచుకోండి."),
  provider_error: p("Gemma is not reachable now. Type the details.", "Gemma ఇప్పుడు అందుబాటులో లేదు. వివరాలు టైప్ చేయండి."),
};

export type GemmaResult<T> = { ok: true; data: T } | { ok: false; error: GemmaErrorCode };
const CODES = new Set(Object.keys(gemmaErrors));
/** Calls our own server route with the signed-in user's token. */
export async function postGemma<T>(path: "/api/gemma-read" | "/api/gemma-explain" | "/api/claude-read" | "/api/openai-read" | "/api/vision-read" | "/api/vault-bill-read" | "/api/vault-ask" | "/api/companion" | "/api/voice-understand" | "/api/drug-science" | "/api/consult-match", body: unknown, signal?: AbortSignal): Promise<GemmaResult<T>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: "unauthorized" };
  try {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body), ...(signal ? { signal } : {}) });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (res.ok && json?.ok) return { ok: true, data: json as T };
    const code = json?.error && CODES.has(json.error) ? (json.error as GemmaErrorCode) : "provider_error";
    return { ok: false, error: code };
  } catch {
    return { ok: false, error: "provider_error" };
  }
}
