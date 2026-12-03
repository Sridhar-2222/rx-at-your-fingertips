// Sanatana AI — Temple Space home. Header says only సనాతన. The seven service blocks are real buttons laid out inside the
// letter shapes A (apex = live darshan, legs = daily / special, crossbar = devotees) and I (top bar = notices, stem =
// pictures, foot bar = pilgrimage help). A seated priest (original line drawing, no copied artwork) sits diagonally on the
// left, behind the blocks and never over them. Light, no photo: loads fast on slow phones. Stone / ivory / sage palette.
export type HomeView = "devotees" | "live" | "daily" | "special" | "notices" | "gallery" | "help";

const BLOCK =
  "flex min-h-[3.5rem] items-center justify-center rounded-xl border border-stone-300 bg-white/90 px-3 py-3 text-center text-base font-semibold text-stone-800 shadow-sm active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700";
const SAGE = "bg-emerald-50 border-emerald-200";

function Block({
  id,
  icon,
  te,
  go,
  extra = "",
}: {
  id: HomeView;
  icon: string;
  te: string;
  go: (v: HomeView) => void;
  extra?: string;
}) {
  return (
    <button type="button" className={`${BLOCK} ${extra}`} onClick={() => go(id)}>
      <span aria-hidden className="mr-1.5">
        {icon}
      </span>
      {te}
    </button>
  );
}

/** Seated priest, simple original outline, facing right (towards the blocks). */
function Priest() {
  return (
    <svg
      viewBox="0 0 120 150"
      aria-hidden
      className="pointer-events-none absolute -left-3 bottom-0 h-44 w-36 -rotate-6 text-stone-400/70"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="58" cy="26" r="13" />
      <path d="M45 22c4-9 22-9 26 0" />
      <path d="M50 40c-9 10-14 28-14 44 0 8 6 14 14 14h28c8 0 14-6 14-14 0-14-5-30-14-44" />
      <path d="M36 98c-10 4-20 10-22 20h92c-2-10-12-16-22-20" />
      <path d="M52 62c6 6 12 6 18 0" />
      <path d="M74 56c8 2 14 8 16 18" />
      <path d="M44 118c10 6 36 6 46 0" />
    </svg>
  );
}

export function SpaceHome({ go }: { go: (v: HomeView) => void }) {
  return (
    <section aria-label="సనాతన" className="relative overflow-hidden rounded-3xl border border-stone-200 bg-stone-50 px-3 pb-6 pt-4">
      <Priest />
      <div className="relative z-10 ml-16 sm:ml-24">
        {/* A: apex, two legs, crossbar */}
        <div className="mx-auto w-full max-w-sm space-y-2">
          <p aria-hidden className="text-center font-display text-2xl font-bold tracking-widest text-emerald-800">
            A
          </p>
          <div className="mx-auto w-2/3">
            <Block id="live" icon="📺" te="ప్రత్యక్ష దర్శనం" go={go} extra={SAGE} />
          </div>
          <div className="mx-auto grid w-[88%] grid-cols-2 gap-2">
            <Block id="daily" icon="🔔" te="నిత్య కార్యక్రమాలు" go={go} />
            <Block id="special" icon="🪔" te="ప్రత్యేక కార్యక్రమాలు" go={go} />
          </div>
          <div className="mx-auto w-[88%]">
            <Block id="devotees" icon="🙏" te="భక్తులు" go={go} extra={SAGE} />
          </div>

          {/* I: top bar, stem, foot bar */}
          <p aria-hidden className="pt-3 text-center font-display text-2xl font-bold tracking-widest text-emerald-800">
            I
          </p>
          <Block id="notices" icon="📢" te="ప్రకటనలు" go={go} />
          <div className="mx-auto w-1/2">
            <Block id="gallery" icon="🖼️" te="చిత్రాలు, వీడియోలు" go={go} extra={SAGE} />
          </div>
          <Block id="help" icon="🛕" te="తీర్థ యాత్రల సహాయం" go={go} />
        </div>
      </div>
    </section>
  );
}

export const MEMBERSHIP_LINES = [
  "100 రోజులు ఉచితం · Demo Period",
  "ఆ తర్వాత ₹100 ఒక్కసారి మాత్రమే — జీవితకాల సభ్యత్వం",
  "సనాతన AI ప్రాథమిక సేవలకు మాత్రమే వర్తిస్తుంది",
];
