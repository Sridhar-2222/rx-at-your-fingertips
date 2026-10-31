// Switches for features held back until launch. Each one is a single place to flip at launch.

/**
 * Joining a chemist shop by QR code. Owner decision, 31 Oct 2026: no QR code for joining until launch.
 * While false, patients join only with the shop's 8-letter code (typed in, or via the WhatsApp join link),
 * the QR image and counter poster are hidden, and no screen mentions a QR code.
 * Set to true at launch to bring back the QR image, the printable poster and the QR wording.
 */
export const QR_JOIN_ENABLED: boolean = false;
