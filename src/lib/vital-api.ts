import { supabase } from '@/integrations/supabase/client';
import type { VitalReading } from './vital-check';
// Kept separate from generated project types until the additive migration is applied.
import type { SupabaseClient } from '@supabase/supabase-js';
const db: SupabaseClient = supabase;
export interface VitalPreferences { enabled: boolean; share_workflow: boolean; whatsapp_daily: boolean }
export interface DailyVital { metric: VitalReading['metric']; method: VitalReading['method']; source: VitalReading['source']; unit: string; reading_count: number; minimum: number; maximum: number; latest: number; day: string; channel?: VitalReading['channel']; review_status?: VitalReading['review_status']; latest_secondary?: number | null; last_observed_at?: string | null }
export async function loadVitalPreferences(userId: string): Promise<VitalPreferences> {
 const { data,error } = await db.from('vital_preferences').select('enabled,share_workflow,whatsapp_daily').eq('user_id',userId).maybeSingle();
 if(error) throw error;
 return data ?? {enabled:false,share_workflow:false,whatsapp_daily:false};
}
export async function saveVitalPreferences(userId: string,p: VitalPreferences) {
 const {error}=await db.from('vital_preferences').upsert({user_id:userId,...p,consent_version:'vital-v1'}); if(error)throw error;
}
export async function saveVitalReading(userId: string,r: Omit<VitalReading,'id'>,id: string) {
 // Stable per attempt id makes a retry safe after an uncertain response.
 const {error}=await db.from('vital_readings').insert({id,user_id:userId,...r});
 if(error && error.code!=='23505')throw error;
}
export async function loadVitalReport(userId: string,day: string): Promise<DailyVital[]> {
 const {data,error}=await db.from('vital_daily_reports').select('metric,method,source,unit,reading_count,minimum,maximum,latest,day,channel,review_status,latest_secondary,last_observed_at').eq('user_id',userId).eq('day',day).order('metric').order('source'); if(error)throw error; return data??[];
}
export async function deleteVitalData(userId: string) {
 // First stop ingestion/delivery. Keep this stop even if deletion needs retry.
 await saveVitalPreferences(userId,{enabled:false,share_workflow:false,whatsapp_daily:false});
 const {error}=await db.from('vital_readings').delete().eq('user_id',userId); if(error)throw error;
 const {error:p}=await db.from('vital_preferences').delete().eq('user_id',userId); if(p)throw p;
}
