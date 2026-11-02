import { BILL_MAX_BYTES, BILL_TYPES } from "./orders";
import { uploadExtension } from "./document-upload";

const p = (en: string, te: string) => ({ en, te });

/** Same file types and 10 MB limit as bills; the order-files bucket and attach_order_file enforce them too. */
export const ORDER_FILE_TYPES = BILL_TYPES;
export const ORDER_FILE_MAX_BYTES = BILL_MAX_BYTES;
export const ORDER_FILE_LIMIT = 5;

export function checkOrderFile(f: { type: string; size: number }): "type" | "size" | null {
  if (!ORDER_FILE_TYPES.includes(f.type)) return "type";
  if (f.size <= 0 || f.size > ORDER_FILE_MAX_BYTES) return "size";
  return null;
}

/** Storage path <chemist>/<order>/<attachment id>.<ext>; the storage rule and RPC check every part. */
export function orderFilePath(chemistId: string, orderId: string, attachmentId: string, type: string): string {
  return `${chemistId}/${orderId}/${attachmentId}.${uploadExtension(type)}`;
}

/** Display name only: drop folders and control characters, keep it short. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const clean = base.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return (clean || "order").slice(0, 120);
}

export const orderFileUi = {
  title: p("Original order file", "అసలు ఆర్డర్ ఫైల్"),
  attach: p("Attach order photo or PDF", "ఆర్డర్ ఫోటో లేదా PDF జోడించండి"),
  camera: p("Take photo of order", "ఆర్డర్ ఫోటో తీయండి"),
  hint: p(
    "The distributor sees this file next to your typed items. It is not read automatically, so still type the items.",
    "మీరు టైప్ చేసిన వస్తువులతో పాటు డిస్ట్రిబ్యూటర్‌కు ఈ ఫైల్ కనిపిస్తుంది. ఇది ఆటోమేటిక్‌గా చదవబడదు, కాబట్టి వస్తువులను టైప్ చేయండి.",
  ),
  distributorHint: p(
    "Compare the original with the typed items before confirming quantities.",
    "పరిమాణాలు నిర్ధారించే ముందు అసలు ఫైల్‌ను టైప్ చేసిన వస్తువులతో పోల్చండి.",
  ),
  open: p("Open", "తెరవండి"),
  uploading: p("Uploading…", "అప్‌లోడ్ అవుతోంది…"),
  retry: p("Try again", "మళ్ళీ ప్రయత్నించండి"),
  failed: p("Upload failed. Your file is kept here; tap Try again.", "అప్‌లోడ్ విఫలమైంది. మీ ఫైల్ ఇక్కడే ఉంది; మళ్ళీ ప్రయత్నించండి నొక్కండి."),
  openFailed: p("Could not open the file. Check your connection and try again.", "ఫైల్ తెరవలేకపోయాం. నెట్ కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి."),
  type: p("Use a photo, PDF, Word, Excel or CSV file.", "ఫోటో, PDF, Word, Excel లేదా CSV ఫైల్ వాడండి."),
  size: p("File is larger than 10 MB.", "ఫైల్ 10 MB కంటే పెద్దది."),
  tooMany: p("An order can have at most 5 files.", "ఒక ఆర్డర్‌కు గరిష్టంగా 5 ఫైళ్ళు."),
  closed: p("This order is cancelled; files cannot be added.", "ఈ ఆర్డర్ రద్దయింది; ఫైళ్ళు జోడించలేరు."),
  none: p("No original file attached.", "అసలు ఫైల్ జోడించలేదు."),
};

/** Maps an RPC/storage error to the message key the screen shows. */
export function orderFileError(message: string): keyof typeof orderFileUi {
  if (message.includes("too_many_files")) return "tooMany";
  if (message.includes("order_closed")) return "closed";
  return "failed";
}
