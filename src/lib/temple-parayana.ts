import gitaSource from "../../supabase/library/gita/verses.json";
import { devaToTelugu } from "./deva-telugu";
export const CATEGORIES = { mantra: "మంత్రాలు", shloka: "శ్లోకాలు", stotra: "స్తోత్రాలు", ashtaka: "అష్టకాలు", ashtottara: "అష్టోత్తర నామావళులు", sahasranama: "సహస్రనామాలు", mangala: "మంగళాశాసనాలు", suprabhata: "సుప్రభాతాలు" } as const;
export type Category = keyof typeof CATEGORIES;
export type Reading = { id: string; category: Category; deity: string; title: string; aliases: string; text: string; meaning: string; occasion: string; source: string; review: "draft" | "approved"; scope?: string | undefined; reference?: string | undefined; original?: string | undefined };
// Short traditional texts for developer preview. Do not expose drafts in a production reader.
// Full owner collection remains separate pending source, rights and scholarly review.
export const READINGS: Reading[] = [
  {id:"shiva-panchakshari",category:"mantra",deity:"శివుడు",title:"శివ పంచాక్షరీ",aliases:"shiva siva namah shivaya",text:"నమః శివాయ",meaning:"శివునికి నమస్కారం.",occasion:"శివారాధన",source:"ప్రచలిత నామస్మరణ సంప్రదాయం; పాఠశుద్ధి పెండింగ్.",review:"draft"},
  {id:"ganapati-prayer",category:"shloka",deity:"గణపతి",title:"వక్రతుండ మహాకాయ",aliases:"ganesha ganapati vakratunda",text:"వక్రతుండ మహాకాయ సూర్యకోటి సమప్రభ ।\nనిర్విఘ్నం కురు మే దేవ సర్వకార్యేషు సర్వదా ॥",meaning:"గణపతీ! నా కార్యాలు నిర్విఘ్నంగా సాగాలని ప్రార్థిస్తున్నాను.",occasion:"పూజ ప్రారంభం, శుభకార్యం",source:"ప్రచలిత ప్రార్థన; నిర్దిష్ట గ్రంథం పరిశీలించాలి.",review:"draft"},
  {id:"sarasvati-prayer",category:"shloka",deity:"సరస్వతి",title:"సరస్వతి నమస్తుభ్యం",aliases:"saraswati sarasvati education",text:"సరస్వతి నమస్తుభ్యం వరదే కామరూపిణి ।\nవిద్యారంభం కరిష్యామి సిద్ధిర్భవతు మే సదా ॥",meaning:"విద్య ప్రారంభిస్తున్న నాకు అనుగ్రహం కలగాలని సరస్వతిని ప్రార్థించడం.",occasion:"విద్యారంభం",source:"ప్రచలిత విద్యా ప్రార్థన; గ్రంథ సూచన పెండింగ్.",review:"draft"},
  {id:"narayana",category:"mantra",deity:"విష్ణువు",title:"నారాయణ అష్టాక్షరీ",aliases:"vishnu narayana ashtakshari",text:"ఓం నమో నారాయణాయ",meaning:"నారాయణునికి నమస్కారం.",occasion:"విష్ణు ఆరాధన",source:"నారాయణ ఉపనిషత్ సంప్రదాయం; పాఠశుద్ధి పెండింగ్.",review:"draft"},
  {id:"gita-2-47",category:"shloka",deity:"శ్రీకృష్ణుడు",title:"కర్మణ్యేవాధికారస్తే",aliases:"krishna gita karma",text:"కర్మణ్యేవాధికారస్తే మా ఫలేషు కదాచన ।\nమా కర్మఫలహేతుర్భూర్మా తే సంగోఽస్త్వకర్మణి ॥",meaning:"కర్మ చేయడంపై అధికారం ఉంది; ఫలంపై కాదు. కర్మ చేయకపోవడంపైనా ఆసక్తి వద్దు.",occasion:"గీతా పారాయణం",source:"భగవద్గీత 2.47; తెలుగు లిప్యంతరణ పరిశీలించాలి.",review:"draft"},
];
const norm=(s:string)=>s.normalize("NFC").toLocaleLowerCase().trim();
export function searchReadings(query:string,category:Category|"all",deity:string,preview=false, collection: Reading[]=READINGS): Reading[] {
  const terms=norm(query).split(/\s+/).filter(Boolean);
  return collection.filter(r=>(preview||r.review==="approved")&&(category==="all"||r.category===category)&&(!deity||r.deity===deity)&&terms.every(t=>norm([r.title,r.deity,r.aliases,r.text,r.occasion,CATEGORIES[r.category]].join(" ")).includes(t)));
}

export const MAX_COLLECTION_BYTES=20*1024*1024;
export function parseCollection(raw: string): Reading[] {
  if (new TextEncoder().encode(raw).length>MAX_COLLECTION_BYTES) throw new Error("collection_too_large");
  const parsed: unknown=JSON.parse(raw);
  if (!parsed||typeof parsed!=="object"||!("records" in parsed)||!Array.isArray(parsed["records"])||parsed["records"].length===0||parsed["records"].length>50000) throw new Error("invalid_collection");
  const seen=new Set<string>();
  return parsed["records"].map((r: unknown): Reading=>{
    if(!r||typeof r!=="object") throw new Error("invalid_record");
    const x=r as Record<string,unknown>;
    const required=(k:string)=>{const v=x[k];if(typeof v!=="string"||!v.trim())throw new Error("missing_"+k);return v;};
    const id=required("id"),category=required("category");
    if(seen.has(id)||!Object.prototype.hasOwnProperty.call(CATEGORIES,category))throw new Error("duplicate_or_unknown_category");
    seen.add(id);
    const reference=typeof x["reference_url"]==="string"&&/^https:\/\//i.test(x["reference_url"])?x["reference_url"]:undefined;
    return {id,category:category as Category,title:required("title_te"),deity:required("deity_te"),text:required("text_te"),meaning:required("summary_te"),occasion:required("occasion_te"),source:required("source"),aliases:id.replace(/-/g," "),review:"draft",scope:typeof x["scope_te"]==="string"?x["scope_te"]:undefined,reference};
  });
}

// Reuse the project's existing source; 701 numbered entries in this edition, not 701 new discoveries.
// Mechanical Telugu transliteration only, not commentary. All remain draft.
export const GITA_READINGS: Reading[] = gitaSource.map(pair=>{
  const [ref,original]=pair;
  if(!ref||!original||!/^\d+\.\d+$/.test(ref))throw new Error("invalid_gita_source");
  const converted=devaToTelugu(original);
  return {id:"gita-"+ref.replace(".","-"),category:"shloka",deity:"శ్రీకృష్ణుడు",title:"భగవద్గీత "+ref,aliases:"gita bhagavad geeta krishna "+ref,text:converted.text,original,meaning:"ఈ శ్లోకానికి తెలుగు భావార్థం ఇంకా జోడించలేదు.",occasion:"గీతా పారాయణం",source:"భగవద్గీత "+ref+" · ప్రాజెక్టులోని మూల సంస్కృత పాఠం",reference:"https://github.com/gita/gita",scope:"లిప్యంతరణ మాత్రమే; పాఠశుద్ధి పెండింగ్"+(converted.dropped?" · మూలంలో నుక్తా గుర్తు తొలగించబడింది":"")+(converted.unmapped.length?" · కొన్ని అక్షరాలు పరిశీలించాలి":""),review:"draft"};
});
export function mergeGita(collection: Reading[]): Reading[] {
  const byId=new Map(GITA_READINGS.map(r=>[r.id,r]));
  // Owner collection takes precedence for duplicate verses with a Telugu meaning.
  for(const r of collection)byId.set(r.id,r);
  return [...byId.values()];
}
