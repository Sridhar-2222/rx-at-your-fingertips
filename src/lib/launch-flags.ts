// Switches for features held back until launch. Each one is a single place to flip at launch.

/**
 * Joining a chemist shop by QR code. Owner decision, 31 Oct 2026: no QR code for joining until launch.
 * While false, patients join only with the shop's 8-letter code (typed in, or via the WhatsApp join link),
 * the QR image and counter poster are hidden, and no screen mentions a QR code.
 * Set to true at launch to bring back the QR image, the printable poster and the QR wording.
 */
export const QR_JOIN_ENABLED: boolean = false;

/**
 * WhatsApp number of the Fingertip bot (digits only, with country code) used by "Link my WhatsApp".
 * Now: the Meta TEST number from the owner's setup (Phone Number ID 1242742535598163), which only reaches
 * allow-listed recipients. At launch: change to the verified business number.
 */
export const WHATSAPP_BOT_NUMBER: string = "15551455973";
