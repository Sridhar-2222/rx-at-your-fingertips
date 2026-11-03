import { expect, test } from 'bun:test';
import { formatSleep, pendingSleepStart, sleepMinutes, sleepStartKey } from './vital-sleep';
import { validReading, type VitalReading } from './vital-check';
const now = new Date('2026-11-03T04:00:00Z');
const wake = new Date('2026-11-03T02:00:00Z');
const bed = new Date('2026-11-02T18:30:00Z');
test('sleep rounds to whole minutes and crosses midnight', () => {
 expect(sleepMinutes(bed, wake, now)).toBe(450);
 expect(sleepMinutes(new Date(bed.getTime() - 31_000), wake, now)).toBe(451);
 expect(sleepMinutes(new Date(bed.getTime() - 29_000), wake, now)).toBe(450);
});
test('wake before or equal to bedtime is refused', () => {
 expect(() => sleepMinutes(wake, bed, now)).toThrow('wake_before_bed');
 expect(() => sleepMinutes(wake, wake, now)).toThrow('wake_before_bed');
});
test('sleep under 30 minutes is refused', () => { expect(() => sleepMinutes(new Date(wake.getTime()-29*60_000), wake, now)).toThrow('too_short'); });
test('sleep over 18 hours is refused', () => { expect(() => sleepMinutes(new Date(wake.getTime()-1081*60_000), wake, now)).toThrow('too_long'); });
test('wake more than one minute ahead is refused', () => { expect(() => sleepMinutes(bed, new Date(now.getTime()+60_001), now)).toThrow('wake_in_future'); });
test('wake older than two days is refused', () => {
 const old = new Date(now.getTime()-2*86_400_000-1);
 expect(() => sleepMinutes(new Date(old.getTime()-60*60_000), old, now)).toThrow('too_old');
});
test('sleep inclusive duration and wake limits', () => {
 expect(sleepMinutes(new Date(wake.getTime()-30*60_000), wake, now)).toBe(30);
 expect(sleepMinutes(new Date(wake.getTime()-1080*60_000), wake, now)).toBe(1080);
 expect(sleepMinutes(bed, new Date(now.getTime()+60_000), now)).toBe(571);
 const oldest = new Date(now.getTime()-2*86_400_000);
 expect(sleepMinutes(new Date(oldest.getTime()-60*60_000), oldest, now)).toBe(60);
});
test('format duration in English and Telugu without averaging', () => {
 expect(formatSleep(450,'en')).toBe('7 h 30 min'); expect(formatSleep(450,'te')).toBe('7 గం 30 నిమి');
});
const row = (): Omit<VitalReading,'id'> => ({metric:'sleep',source:'sleep_log',method:'manual',origin:'manual',channel:'typed',unit:'min',value:450,observed_at:new Date().toISOString()});
test('good sleep row accepted', () => { expect(validReading(row())).toBe(true); });
test('sleep cannot be measured', () => { expect(validReading({...row(),method:'measured'})).toBe(false); });
test('sleep requires diary source', () => { expect(validReading({...row(),source:'thermometer_entry'})).toBe(false); });
test('sleep requires an integer', () => { expect(validReading({...row(),value:450.5})).toBe(false); });
test('sleep 20 minutes refused', () => { expect(validReading({...row(),value:20})).toBe(false); });
test('sleep 1100 minutes refused', () => { expect(validReading({...row(),value:1100})).toBe(false); });
test('sleep requires manual origin, typed channel and min units', () => {
 expect(validReading({...row(),origin:'device'})).toBe(false);
 expect(validReading({...row(),channel:'photo_ocr'})).toBe(false);
 expect(validReading({...row(),unit:'h'})).toBe(false);
});
test('sleep validation rejects invalid, old and future wake dates', () => {
 expect(validReading({...row(),observed_at:'invalid'})).toBe(false);
 expect(validReading({...row(),observed_at:new Date(Date.now()-2*86_400_000-1000).toISOString()})).toBe(false);
 expect(validReading({...row(),observed_at:new Date(Date.now()+61_000).toISOString()})).toBe(false);
});
test('overnight start is account-scoped and expires after two days', () => {
 expect(sleepStartKey('a')).not.toBe(sleepStartKey('b'));
 expect(pendingSleepStart(bed.toISOString(),now)).toBe(bed.toISOString());
 expect(pendingSleepStart(new Date(now.getTime()-2*86_400_000-1).toISOString(),now)).toBeNull();
 expect(pendingSleepStart(new Date(now.getTime()+1).toISOString(),now)).toBeNull();
 expect(pendingSleepStart('invalid',now)).toBeNull();
});