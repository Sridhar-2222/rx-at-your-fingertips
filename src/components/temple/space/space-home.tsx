// Sanatana AI — Temple Space home, built to the owner's Final Design Pack (page 1, 3 Dec 2026): a maroon plate with ఓం and
// సనాతన only; the letter A (apex ఆలయాలు, then ప్రత్యక్ష దర్శనం · నిత్య కార్యక్రమాలు, ప్రత్యేక కార్యక్రమాలు · తీర్థయాత్రల
// సహాయం) and the letter I (Family Space, స్నేహ వలయం, జ్ఞానం, ఇతర సేవలు) are real buttons; the priest sits at the left,
// beside the blocks and never over them; the membership strip is at the foot. Stone / maroon / teal / green, little glow,
// no photo backdrop (loads fast on slow phones; the priest picture is 14 KB).
export type HomeView =
  | "temples"
  | "live"
  | "daily"
  | "special"
  | "help"
  | "family"
  | "friends"
  | "knowledge"
  | "others";

const BASE =
  "flex w-full flex-col items-center justify-center rounded-xl border px-2 py-3 text-center font-semibold leading-snug text-white shadow-md active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900";
const MAROON = "border-amber-900/40 bg-[#6e1a26]";
const TEAL = "border-teal-900/40 bg-[#0f4a55]";
const GREEN = "border-emerald-900/40 bg-[#1d5a37]";

function Block({
  id,
  icon,
  te,
  sub,
  tone = MAROON,
  go,
}: {
  id: HomeView;
  icon: string;
  te: string;
  sub?: string;
  tone?: string;
  go: (v: HomeView) => void;
}) {
  return (
    <button type="button" className={`${BASE} ${tone} min-h-[4.25rem]`} onClick={() => go(id)}>
      <span aria-hidden className="text-xl">
        {icon}
      </span>
      <span className="text-sm sm:text-base">{te}</span>
      {sub && <span className="text-[0.65rem] font-normal opacity-90">{sub}</span>}
    </button>
  );
}

export function SpaceHome({ go }: { go: (v: HomeView) => void }) {
  return (
    <section aria-label="సనాతన" className="space-y-3">
      <div className="rounded-3xl border border-stone-300 bg-gradient-to-b from-stone-200 to-stone-100 p-2.5 shadow-inner">
        <div className="grid grid-cols-[1.45fr_1fr] items-stretch gap-2.5">
          {/* the letter A */}
          <div className="space-y-2" aria-label="A">
            <div className="mx-auto w-[62%]">
              <Block id="temples" icon="🛕" te="ఆలయాలు" go={go} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Block id="live" icon="📺" te="ప్రత్యక్ష దర్శనం" go={go} />
              <Block id="daily" icon="🗓️" te="నిత్య కార్యక్రమాలు" tone={GREEN} go={go} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Block id="special" icon="🙏" te="ప్రత్యేక కార్యక్రమాలు" sub="భిక్ష · సేవ · మాల · దీక్ష" go={go} />
              <Block id="help" icon="📍" te="తీర్థయాత్రల సహాయం" go={go} />
            </div>
          </div>
          {/* the letter I */}
          <div className="space-y-2" aria-label="I">
            <Block id="family" icon="👪" te="Family Space" go={go} />
            <Block id="friends" icon="🤝" te="స్నేహ వలయం" sub="విశ్వాసులు" tone={TEAL} go={go} />
            <Block id="knowledge" icon="📖" te="జ్ఞానం" sub="జ్యోతిష్యం · కథలు" go={go} />
            <Block id="others" icon="✨" te="ఇతర సేవలు" sub="Jobs · Auto · Health" go={go} />
          </div>
        </div>
        {/* the priest: beside the blocks, below them, never over a control */}
        <img
          src="/sanatana-priest.webp"
          alt="నమస్కారం చేస్తున్న పూజారి"
          width={190}
          height={395}
          loading="lazy"
          className="pointer-events-none -mb-1 mt-1 h-28 w-auto select-none [mask-image:linear-gradient(to_right,black_70%,transparent)]"
        />
      </div>
    </section>
  );
}

export const MEMBERSHIP = {
  free: "100 రోజులు ఉచిత పరిచయ కాలం · Demo Period",
  paid: "₹100 ఒక్కసారి మాత్రమే — జీవితకాల సభ్యత్వం",
  scope: "సనాతన AI ప్రాథమిక సేవలకు మాత్రమే వర్తిస్తుంది",
};

export function MembershipStrip() {
  return (
    <footer className="rounded-2xl border border-amber-900/30 bg-[#6e1a26] px-3 py-3 text-center text-white shadow-md">
      <p className="text-sm font-semibold">🎁 {MEMBERSHIP.free}</p>
      <p className="text-sm font-semibold">👑 {MEMBERSHIP.paid}</p>
      <p className="mt-1 text-[0.7rem] opacity-90">{MEMBERSHIP.scope}</p>
    </footer>
  );
}
