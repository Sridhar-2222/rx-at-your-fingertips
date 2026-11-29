// Switches for features held back until launch. Each one is a single place to flip at launch.

/**
 * Joining a chemist shop by QR code. Owner decision, 31 Oct 2026: no QR code for joining until launch.
 * While false, patients join only with the shop's 8-letter code (typed in, or via the WhatsApp join link),
 * the QR image and counter poster are hidden, and no screen mentions a QR code.
 * Set to true at launch to bring back the QR image, the printable poster and the QR wording.
 */
export const QR_JOIN_ENABLED: boolean = false;

/**
 * WhatsApp number of the Bharose AI bot (digits only, with country code) used by "Link my WhatsApp".
 * Live business number since 28 Nov 2026 (same as role-vault BOT_NUMBER and wa-go BOT_NUMBER; a test keeps them equal).
 * Was the Meta TEST number 15551455973 until owner phone test 29 Nov 2026 showed link codes going there.
 */
export const WHATSAPP_BOT_NUMBER: string = "917842449808";
