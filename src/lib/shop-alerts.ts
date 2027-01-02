// Rx Desk 🔔 button (owner, 17 Dec 2026: "Yes, please" to one bell button on Rx Desk): staff switch on phone alerts
// so a customer's "Is it available?" rings their phone (issue #682 one loop). Function name + symbol only, Telugu first.
export type AlertState = "checking" | "off" | "on" | "unsupported" | "blocked" | "notReady" | "busy";
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const shopAlertUi = {
  turnOn: p("🔔 Alerts on", "🔔 అలర్ట్‌లు ఆన్"),
  isOn: p("🔔 ✓ Alerts on", "🔔 ✓ అలర్ట్‌లు ఆన్‌లో ఉన్నాయి"),
  blocked: p("🔕 Blocked: Chrome ⋮ → Settings → Notifications → allow", "🔕 బ్లాక్: Chrome ⋮ → Settings → Notifications → అనుమతించండి"),
  unsupported: p("🔕 Open in Chrome", "🔕 Chromeలో తెరవండి"),
  failed: p("Try again", "మళ్ళీ ప్రయత్నించండి"),
};

/** What the Rx Desk bell shows for each state. "none" while checking or when the owner has not set up alerts. */
export function shopAlertView(state: AlertState): { kind: "button" | "note" | "none"; text?: T; busy?: boolean } {
  switch (state) {
    case "off": return { kind: "button", text: shopAlertUi.turnOn };
    case "busy": return { kind: "button", text: shopAlertUi.turnOn, busy: true };
    case "on": return { kind: "note", text: shopAlertUi.isOn };
    case "blocked": return { kind: "note", text: shopAlertUi.blocked };
    case "unsupported": return { kind: "note", text: shopAlertUi.unsupported };
    default: return { kind: "none" };
  }
}
