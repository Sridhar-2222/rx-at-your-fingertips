// WhatsApp onboarding by share link: the user's own WhatsApp opens with a ready message.
// Free (no Cloud API message, no template), works on any phone, and needs no Meta verification.
// Messages carry only a link or code, never health or price details.

export function waShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Shop → patients: join this shop in the app (join link). Telugu first, then English. */
export function patientJoinMessage(shopName: string, joinLink: string): string {
  return [
    `${shopName} — Rx Fingertip`,
    `మా షాప్‌లో చేరడానికి ఈ లింక్ తెరవండి. మందులు ముందుగా ఆర్డర్ చేయవచ్చు:`,
    joinLink,
    "",
    `Open this link to join our shop and pre-order medicines:`,
    joinLink,
  ].join("\n");
}

/** Distributor → chemist: one-time invite code to link in the app. */
export function distributorInviteMessage(
  distributorName: string,
  code: string,
  appOrigin: string,
): string {
  const link = `${appOrigin.replace(/\/$/, "")}/orders`;
  return [
    `${distributorName} — Rx Fingertip`,
    `మాతో లింక్ కావడానికి Rx Fingertip తెరిచి, ఆర్డర్లు పేజీలో ఈ కోడ్ ఇవ్వండి: ${code}`,
    link,
    "",
    `To link with us, open Rx Fingertip, go to Orders and enter this code: ${code}`,
    link,
    "",
    `(14 రోజులు / valid 14 days)`,
  ].join("\n");
}
