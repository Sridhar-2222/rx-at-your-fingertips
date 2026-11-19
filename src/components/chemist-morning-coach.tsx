import { useEffect, useRef, useState } from "react";
import { Check, Mic, Volume2 } from "lucide-react";
import { useLang } from "@/lib/i18n";

type Lang = "en" | "te";
type Copy = { en: string; te: string };
type Track = {
  id: string;
  title: Copy;
  benefit: Copy;
  prompt: Copy;
  starter: Copy;
};
type SavedPlan = { trackId: string; text: string; updatedAt: string };

const KEY = "rxf-chemist-morning-plans-v1";
const copy = (en: string, te: string): Copy => ({ en, te });
const TRACKS: Track[] = [
  {
    id: "team",
    title: copy("Staff and motivation", "సిబ్బంది మరియు ప్రోత్సాహం"),
    benefit: copy("Start the day with clear, fair responsibilities.", "స్పష్టమైన, న్యాయమైన బాధ్యతలతో రోజును ప్రారంభించండి."),
    prompt: copy("Who is working today, and what are the three priorities?", "ఈరోజు ఎవరు పని చేస్తున్నారు? మూడు ముఖ్య పనులు ఏమిటి?"),
    starter: copy("Today's huddle\n1. First priority: ____ — owner: ____\n2. Second priority: ____ — owner: ____\n3. Customer handover: ____\nThank someone for one helpful action.", "ఈరోజు చిన్న సమావేశం\n1. మొదటి పని: ____ — బాధ్యత: ____\n2. రెండో పని: ____ — బాధ్యత: ____\n3. కస్టమర్ హ్యాండోవర్: ____\nసహాయం చేసిన ఒకరికి ధన్యవాదాలు చెప్పండి."),
  },
  {
    id: "customers",
    title: copy("Customer follow-up", "కస్టమర్ ఫాలో-అప్"),
    benefit: copy("Give clear updates to people who asked to be contacted.", "సంప్రదించమని అడిగిన వారికి స్పష్టమైన సమాచారం ఇవ్వండి."),
    prompt: copy("Which customer update is due, and what can you honestly confirm?", "ఏ కస్టమర్‌కు సమాచారం ఇవ్వాలి? నిజంగా ఏది నిర్ధారించగలరు?"),
    starter: copy("Customer follow-up\nRequest: ____\nWhat I have checked: ____\nNext honest update and time: ____\nContact only with the person's permission.", "కస్టమర్ ఫాలో-అప్\nఅభ్యర్థన: ____\nనేను తనిఖీ చేసింది: ____\nతదుపరి నిజమైన సమాచారం, సమయం: ____\nఆ వ్యక్తి అనుమతితోనే సంప్రదించండి."),
  },
  {
    id: "accounts",
    title: copy("Daily accounts", "రోజువారీ ఖాతాలు"),
    benefit: copy("Separate sales, money received and bills still due.", "అమ్మకాలు, అందిన డబ్బు, చెల్లించాల్సిన బిల్లులను వేరుగా చూడండి."),
    prompt: copy("What records will you check before closing the day?", "రోజు ముగించే ముందు ఏ రికార్డులు తనిఖీ చేస్తారు?"),
    starter: copy("Daily check\nDate: ____\nSales recorded: ____\nCash received: ____\nUPI/bank received: ____\nBills or payments to verify: ____\nDo not call sales profit.", "రోజువారీ తనిఖీ\nతేదీ: ____\nనమోదైన అమ్మకాలు: ____\nఅందిన నగదు: ____\nUPI/బ్యాంక్‌లో అందినది: ____\nతనిఖీ చేయాల్సిన బిల్లులు/చెల్లింపులు: ____\nఅమ్మకాలనే లాభం అనుకోకండి."),
  },
  {
    id: "inventory",
    title: copy("Shortages and expiry", "కొరతలు మరియు గడువు"),
    benefit: copy("Check known shortages and batches using recorded details.", "నమోదైన వివరాలతో తెలిసిన కొరతలు, బ్యాచ్‌లను తనిఖీ చేయండి."),
    prompt: copy("Which recorded shortage or batch needs a human check today?", "ఈరోజు ఏ నమోదైన కొరత లేదా బ్యాచ్‌ను మనిషి తనిఖీ చేయాలి?"),
    starter: copy("Stock check\nShort item / requested quantity: ____\nSource and checked time: ____\nBatch / expiry / quantity to verify: ____\nNext step: count / ask distributor / review.\nNever dispense expired stock.", "స్టాక్ తనిఖీ\nతక్కువ వస్తువు / కావలసిన పరిమాణం: ____\nమూలం, తనిఖీ సమయం: ____\nతనిఖీ చేయాల్సిన బ్యాచ్ / గడువు / పరిమాణం: ____\nతదుపరి పని: లెక్కించండి / డిస్ట్రిబ్యూటర్‌ను అడగండి / సమీక్షించండి.\nగడువు ముగిసిన స్టాక్‌ను ఇవ్వకండి."),
  },
  {
    id: "marketing",
    title: copy("Local awareness", "స్థానిక పరిచయం"),
    benefit: copy("Help people find accurate shop services and timings.", "షాప్ సేవలు, సమయాల నిజమైన వివరాలు ప్రజలకు తెలియజేయండి."),
    prompt: copy("What useful service or shop information should local people know?", "స్థానికులకు ఏ ఉపయోగకరమైన సేవ లేదా షాప్ సమాచారం తెలియాలి?"),
    starter: copy("Local information draft\nService or shop detail: ____\nWho it helps: ____\nVerified phone and hours: ____\nReview for accuracy before sharing. No medicine claims or patient details.", "స్థానిక సమాచారం డ్రాఫ్ట్\nసేవ లేదా షాప్ వివరాలు: ____\nఎవరికి ఉపయోగం: ____\nతనిఖీ చేసిన ఫోన్, సమయాలు: ____\nపంచుకునే ముందు నిజమో చూడండి. మందుల హామీలు లేదా రోగి వివరాలు వద్దు."),
  },
  {
    id: "administration",
    title: copy("Shop administration", "షాప్ నిర్వహణ"),
    benefit: copy("Make opening, handover and closing tasks easier to remember.", "షాప్ తెరవడం, హ్యాండోవర్, మూసే పనులు గుర్తుంచుకోండి."),
    prompt: copy("What must be completed before the next shift or closing?", "తదుపరి షిఫ్ట్ లేదా షాప్ మూసే ముందు ఏమి పూర్తి చేయాలి?"),
    starter: copy("Shop checklist\nOpening: ____\nShift handover: ____\nBills/files to put away: ____\nPending order or delivery: ____\nClosing task and owner: ____", "షాప్ చెక్‌లిస్ట్\nతెరవడం: ____\nషిఫ్ట్ హ్యాండోవర్: ____\nభద్రపరచాల్సిన బిల్లులు/ఫైళ్లు: ____\nపెండింగ్ ఆర్డర్ లేదా డెలివరీ: ____\nముగింపు పని, బాధ్యత: ____"),
  },
];

function readPlans(): SavedPlan[] {
  try {
    const value = localStorage.getItem(KEY);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SavedPlan =>
      !!item &&
      typeof item === "object" &&
      typeof (item as SavedPlan).trackId === "string" &&
      typeof (item as SavedPlan).text === "string" &&
      typeof (item as SavedPlan).updatedAt === "string",
    );
  } catch {
    return [];
  }
}

/** Public no-sign-in planner. It never reads shop records; guest drafts stay on this phone. */
export function ChemistMorningCoach() {
  const { t, lang } = useLang();
  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const selected = TRACKS.find((track) => track.id === activeId) ?? null;

  useEffect(() => {
    setPlans(readPlans());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(plans));
    } catch {
      setNotice(t(copy("This phone could not save the plan. Keep a copy before leaving.", "ఈ ఫోన్ ప్లాన్‌ను సేవ్ చేయలేకపోయింది. బయటకు వెళ్లే ముందు కాపీ ఉంచండి.")));
    }
  }, [loaded, plans, t]);

  function choose(track: Track) {
    setActiveId(track.id);
    setDraft(plans.find((plan) => plan.trackId === track.id)?.text ?? track.starter[lang]);
    setNotice("");
  }

  function save() {
    if (!selected || !draft.trim()) return;
    const next = plans.filter((plan) => plan.trackId !== selected.id);
    next.unshift({ trackId: selected.id, text: draft.trim(), updatedAt: new Date().toISOString() });
    setPlans(next);
    setNotice(t(copy("Plan saved on this phone.", "ప్లాన్ ఈ ఫోన్‌లో సేవ్ అయింది.")));
  }

  function speak(text: string) {
    if (!text.trim() || typeof window === "undefined" || !("speechSynthesis" in window)) {
      setNotice(t(copy("Read-aloud is not available on this phone. The text is still here.", "ఈ ఫోన్‌లో చదివి వినిపించడం అందుబాటులో లేదు. టెక్స్ట్ ఇక్కడే ఉంది.")));
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === "te" ? "te-IN" : "en-IN";
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
      setNotice(t(copy("Reading aloud. Tap again to stop.", "చదివి వినిపిస్తోంది. ఆపడానికి మళ్లీ నొక్కండి.")));
    } catch {
      setNotice(t(copy("Read-aloud is not available on this phone. The text is still here.", "ఈ ఫోన్‌లో చదివి వినిపించడం అందుబాటులో లేదు. టెక్స్ట్ ఇక్కడే ఉంది.")));
    }
  }

  function remove(trackId: string) {
    const title = TRACKS.find((track) => track.id === trackId)?.title;
    setPlans((current) => current.filter((plan) => plan.trackId !== trackId));
    if (activeId === trackId) {
      setDraft("");
      setActiveId(null);
    }
    setNotice(t(copy("Plan removed from this phone.", "ఈ ఫోన్‌ నుండి ప్లాన్ తొలగించబడింది.")));
    if (title) window.speechSynthesis?.cancel();
  }

  return (
    <section className="space-y-4 rounded-2xl border-2 border-primary/20 bg-card p-4">
      <div>
        <h1 className="text-2xl font-bold text-primary">{t(copy("Chemist morning coach", "కెమిస్ట్ ఉదయపు కోచ్"))}</h1>
        <p className="mt-2 rounded-xl border border-accent bg-accent/20 p-3 text-sm font-semibold">
          {t(copy("No sign-in. These are planning templates, not shop-data insights. Plans stay in this phone's browser and do not sync to your shop account. Do not enter patient names or health details here.", "సైన్ ఇన్ అవసరం లేదు. ఇవి ప్లానింగ్ నమూనాలు మాత్రమే; షాప్ డేటా విశ్లేషణ కాదు. ప్లాన్లు ఈ ఫోన్ బ్రౌజర్‌లోనే ఉంటాయి, షాప్ ఖాతాకు సింక్ కావు. రోగుల పేర్లు లేదా ఆరోగ్య వివరాలు ఇక్కడ నమోదు చేయవద్దు."))}
        </p>
      </div>

      <p className="text-base font-medium">
        {t(copy("Choose one area. Tap the writing box and use your phone keyboard's microphone to speak, or type. Save it here, then tap Read aloud.", "ఒక విభాగం ఎంచుకోండి. రాయడానికి బాక్స్ నొక్కి ఫోన్ కీబోర్డ్ మైక్‌తో మాట్లాడండి లేదా టైప్ చేయండి. ఇక్కడ సేవ్ చేసి, చదివి వినిపించండి."))}
      </p>

      <div className="grid grid-cols-2 gap-2">
        {TRACKS.map((track) => (
          <button
            key={track.id}
            type="button"
            onClick={() => choose(track)}
            aria-pressed={activeId === track.id}
            className={`min-h-16 rounded-xl border-2 px-3 py-2 text-left font-semibold ${activeId === track.id ? "border-primary bg-primary/10 text-primary" : "border-border bg-background"}`}
          >
            {t(track.title)}
          </button>
        ))}
      </div>

      {selected && (
        <div className="space-y-3 rounded-xl border bg-background p-3">
          <div>
            <h2 className="text-lg font-bold">{t(selected.prompt)}</h2>
            <p className="text-sm text-muted-foreground">{t(selected.benefit)}</p>
          </div>
          <textarea
            ref={editor}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={7}
            aria-label={t(copy("Speak or type your plan", "మీ ప్లాన్ మాట్లాడండి లేదా టైప్ చేయండి"))}
            className="w-full rounded-xl border-2 border-input bg-card p-3 text-base leading-relaxed"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => editor.current?.focus()} className="inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-primary px-3 font-semibold text-primary">
              <Mic className="h-4 w-4" aria-hidden /> {t(copy("Speak or type", "మాట్లాడండి లేదా టైప్ చేయండి"))}
            </button>
            <button type="button" onClick={() => speak(draft)} className="inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-primary px-3 font-semibold text-primary">
              <Volume2 className="h-4 w-4" aria-hidden /> {t(copy("Read aloud", "చదివి వినిపించండి"))}
            </button>
            <button type="button" onClick={save} disabled={!draft.trim()} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50">
              <Check className="h-4 w-4" aria-hidden /> {t(copy("Save plan", "ప్లాన్ సేవ్ చేయండి"))}
            </button>
          </div>
        </div>
      )}

      {plans.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-lg font-bold">{t(copy("Plans on this phone", "ఈ ఫోన్‌లోని ప్లాన్లు"))}</h2>
          {plans.map((plan) => {
            const track = TRACKS.find((item) => item.id === plan.trackId);
            if (!track) return null;
            return (
              <article key={plan.trackId} className="rounded-xl border bg-background p-3">
                <h3 className="font-bold">{t(track.title)}</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm">{plan.text}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t(copy("Saved on this phone · ", "ఈ ఫోన్‌లో సేవ్ అయింది · "))}{new Date(plan.updatedAt).toLocaleString(lang === "te" ? "te-IN" : "en-IN")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setActiveId(track.id); setDraft(plan.text); }} className="min-h-11 rounded-lg border px-3 font-semibold">{t(copy("Edit", "సవరించండి"))}</button>
                  <button type="button" onClick={() => speak(plan.text)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 font-semibold"><Volume2 className="h-4 w-4" aria-hidden />{t(copy("Read aloud", "చదివి వినిపించండి"))}</button>
                  <button type="button" onClick={() => remove(track.id)} className="min-h-11 rounded-lg border px-3 font-semibold text-destructive">{t(copy("Delete", "తొలగించండి"))}</button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p role="status" aria-live="polite" className="min-h-6 text-sm font-semibold text-primary">{notice}</p>
    </section>
  );
}
