// Text for business setup (departments, staff pause, web address). {en, te} pairs like content.ts.
import type { TenantError } from "./tenant-admin";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const tenantUi = {
  pageTitle: p("Business setup", "వ్యాపార సెటప్"),
  pageIntro: p(
    "Departments and your own web address. Only the owner and admins can change these.",
    "విభాగాలు, మీ స్వంత వెబ్ చిరునామా. యజమాని, అడ్మిన్‌లు మాత్రమే వీటిని మార్చగలరు.",
  ),
  openSetup: p("Departments and web address", "విభాగాలు, వెబ్ చిరునామా"),
  notManager: p(
    "Only the owner or an admin of this business can open business setup.",
    "ఈ వ్యాపార యజమాని లేదా అడ్మిన్ మాత్రమే వ్యాపార సెటప్ తెరవగలరు.",
  ),
  notLive: p(
    "Not switched on yet. This needs a database update that the owner has to approve first. Nothing has been saved.",
    "ఇంకా ఆన్ చేయలేదు. దీనికి డేటాబేస్ అప్‌డేట్ కావాలి, ముందు యజమాని అనుమతి ఇవ్వాలి. ఏదీ సేవ్ కాలేదు.",
  ),

  // Departments
  deptTitle: p("Departments", "విభాగాలు"),
  deptIntro: p(
    "Group your team, for example Billing, Stores or Lab. Tick the people who work in each department.",
    "మీ బృందాన్ని విభజించండి, ఉదా: బిల్లింగ్, స్టోర్స్, ల్యాబ్. ప్రతి విభాగంలో పనిచేసే వారిని టిక్ చేయండి.",
  ),
  deptNone: p("No departments yet.", "ఇంకా విభాగాలు లేవు."),
  deptName: p("Department name", "విభాగం పేరు"),
  deptAdd: p("Add department", "విభాగం జోడించండి"),
  deptRename: p("Rename", "పేరు మార్చండి"),
  deptSave: p("Save", "సేవ్ చేయండి"),
  deptCancel: p("Cancel", "రద్దు"),
  deptOff: p("Switch off", "ఆఫ్ చేయండి"),
  deptOn: p("Switch on", "ఆన్ చేయండి"),
  deptIsOff: p("Switched off", "ఆఫ్‌లో ఉంది"),
  deptPeople: p("People in this department", "ఈ విభాగంలోని వ్యక్తులు"),
  deptNoPeople: p(
    "No team members yet. Add staff in My pharmacy → Team.",
    "ఇంకా బృంద సభ్యులు లేరు. నా ఫార్మసీ → బృందంలో సిబ్బందిని జోడించండి.",
  ),

  // Staff pause
  suspended: p("Paused", "నిలిపివేశారు"),
  suspend: p("Pause access", "ప్రవేశం నిలిపివేయండి"),
  restore: p("Restore access", "ప్రవేశం మళ్ళీ ఇవ్వండి"),
  confirmSuspend: p(
    "Pause this person's access? They stay on the list and you can restore them any time.",
    "ఈ వ్యక్తి ప్రవేశం నిలిపివేయాలా? వారు జాబితాలోనే ఉంటారు, ఎప్పుడైనా మళ్ళీ ఇవ్వవచ్చు.",
  ),

  // Web address
  domainTitle: p("Your web address", "మీ వెబ్ చిరునామా"),
  domainIntro: p(
    "Customers can open Fingertip at your own address, for example shop.yourname.in. A web address only shows your business name; people still need to sign in, and they see only what they are allowed to.",
    "కస్టమర్లు మీ స్వంత చిరునామాలో Fingertip తెరవవచ్చు, ఉదా: shop.yourname.in. వెబ్ చిరునామా మీ వ్యాపారం పేరు మాత్రమే చూపిస్తుంది; ఇంకా సైన్ ఇన్ చేయాలి, అనుమతి ఉన్నదే చూస్తారు.",
  ),
  domainNone: p("No web address added.", "వెబ్ చిరునామా జోడించలేదు."),
  domainLabel: p("Web address", "వెబ్ చిరునామా"),
  domainAdd: p("Request this address", "ఈ చిరునామా అడగండి"),
  domainRemove: p("Remove", "తొలగించండి"),
  confirmDomainRemove: p("Remove this web address?", "ఈ వెబ్ చిరునామా తొలగించాలా?"),
  domainPending: p("Waiting for check", "తనిఖీ కోసం వేచి ఉంది"),
  domainVerified: p("Working", "పనిచేస్తోంది"),
  domainFailed: p("Check failed", "తనిఖీ విఫలమైంది"),
  domainNext: p(
    'Next: the Fingertip team will tell you which DNS record to add at your domain seller, check it, and switch the address on. Until then it shows "Waiting for check".',
    'తర్వాత: మీ డొమైన్ అమ్మిన చోట ఏ DNS రికార్డు జోడించాలో Fingertip బృందం చెబుతుంది, తనిఖీ చేసి చిరునామాను ఆన్ చేస్తుంది. అప్పటివరకు "తనిఖీ కోసం వేచి ఉంది" అని చూపిస్తుంది.',
  ),
  domainInvalid: p(
    "Type an address like shop.example.com (no https://).",
    "shop.example.com లాంటి చిరునామా టైప్ చేయండి (https:// లేకుండా).",
  ),
} satisfies Record<string, T>;

export const tenantErrorText: Record<TenantError, T> = {
  not_allowed: p("You are not allowed to do this.", "మీకు ఈ అనుమతి లేదు."),
  bad_name: p("Type a name of 1 to 60 letters.", "1 నుండి 60 అక్షరాల పేరు టైప్ చేయండి."),
  duplicate_name: p(
    "A department with this name already exists.",
    "ఈ పేరుతో విభాగం ఇప్పటికే ఉంది.",
  ),
  too_many: p(
    "The limit is reached (50 departments or 5 web addresses).",
    "పరిమితి చేరింది (50 విభాగాలు లేదా 5 వెబ్ చిరునామాలు).",
  ),
  not_found: p(
    "Not found. It may have been removed. Reload the page.",
    "కనబడలేదు. తొలగించి ఉండవచ్చు. పేజీ మళ్ళీ లోడ్ చేయండి.",
  ),
  not_member: p("This person is not in the business.", "ఈ వ్యక్తి వ్యాపారంలో లేరు."),
  inactive_department: p(
    "Switch the department on before adding people.",
    "వ్యక్తులను జోడించే ముందు విభాగాన్ని ఆన్ చేయండి.",
  ),
  bad_domain: tenantUi.domainInvalid,
  domain_taken: p(
    "This web address is already used by another business.",
    "ఈ వెబ్ చిరునామాను ఇంకో వ్యాపారం వాడుతోంది.",
  ),
  bad_status: p("Invalid choice.", "తప్పు ఎంపిక."),
  not_live: tenantUi.notLive,
  generic: p(
    "Could not save. Check your internet and try again.",
    "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
};

export function domainStatusText(status: string): T {
  if (status === "verified") return tenantUi.domainVerified;
  if (status === "failed") return tenantUi.domainFailed;
  return tenantUi.domainPending;
}
