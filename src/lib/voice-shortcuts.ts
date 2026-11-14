type Text={en:string;te:string};
export type VoiceDestination={href:string;label:Text;external?:boolean};
export const mailDestinations: VoiceDestination[]=[
 {href:"https://mail.google.com/",label:{en:"Open Gmail",te:"Gmail తెరవండి"},external:true},
 {href:"https://outlook.live.com/mail/",label:{en:"Open Outlook",te:"Outlook తెరవండి"},external:true},
 {href:"https://mail.yahoo.com/",label:{en:"Open Yahoo Mail",te:"Yahoo Mail తెరవండి"},external:true},
];
const pages: [RegExp,VoiceDestination][]=[
 [/^(?:open |go to )?(?:home|main page)$|^హోమ్ తెరవండి$/, {href:"/apps",label:{en:"Open Home",te:"హోమ్ తెరవండి"}}],
 [/^(?:open |go to )?(?:chemist|pharmacy)(?: page| app)?$|^కెమిస్ట్ తెరవండి$/, {href:"/chemist",label:{en:"Open Chemist",te:"కెమిస్ట్ తెరవండి"}}],
 [/^(?:open |go to )?(?:purchase bill|bill upload|upload bill)(?: page)?$|^బిల్లు అప్‌లోడ్ తెరవండి$/, {href:"/purchase-invoice",label:{en:"Upload purchase bill",te:"కొనుగోలు బిల్లు అప్‌లోడ్"}}],
 [/^(?:open |go to )?(?:stock photos|photo upload)(?: page)?$/, {href:"/photo-pilot",label:{en:"Open stock photos",te:"స్టాక్ ఫోటోలు తెరవండి"}}],
 [/^(?:open |go to )?(?:reports|my reports)(?: page)?$/, {href:"/my-records?task=records",label:{en:"Open my reports",te:"నా రిపోర్టులు తెరవండి"}}],
 [/^(?:open |go to )?(?:sign in|login)(?: page)?$/, {href:"/auth",label:{en:"Open sign-in",te:"లాగిన్ తెరవండి"}}],
 [/^(?:open |go to )?(?:feature checks|testing page)$/, {href:"/feature-checks",label:{en:"Open feature checks",te:"పనుల తనిఖీ తెరవండి"}}],
];
export function voiceShortcut(text:string): {kind:"mail";links:VoiceDestination[]}|{kind:"page";links:VoiceDestination[]}|{kind:"email-field"}|null {
 const s=text.toLowerCase().trim().replace(/[.!?]+$/,"");
 if (/^(?:open |show |enter )?(?:my )?(?:mail id|email id|email address)$|^ఈమెయిల్ నమోదు$/.test(s)) return {kind:"email-field"};
 if (/^(?:open |show |check )?(?:my )?(?:mail|email|inbox|gmail|outlook|yahoo mail)$|^నా మెయిల్ తెరవండి$/.test(s)) {
   const provider=s.includes("gmail")?0:s.includes("outlook")?1:s.includes("yahoo")?2:null;
   return {kind:"mail",links:provider===null?mailDestinations:[mailDestinations[provider]!]};
 }
 const page=pages.find(([pattern])=>pattern.test(s));
 return page?{kind:"page",links:[page[1]]}:null;
}
