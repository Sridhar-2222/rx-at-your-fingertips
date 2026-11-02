import {test,expect} from 'bun:test';
import {estimatePulse,temperatureC,validReading,vitalDay} from './vital-check';
import {vitalUi} from './vital-content';
const time=new Date().toISOString();
test('phone temperature and oxygen cannot be labelled measured',()=>{
 expect(validReading({metric:'temperature',value:37,method:'measured',source:'camera',unit:'C',observed_at:time})).toBe(false);
 expect(validReading({metric:'temperature',value:37,method:'manual',source:'thermometer_entry',unit:'C',observed_at:time})).toBe(true);
 expect(validReading({metric:'pulse',value:70,method:'measured',source:'camera',unit:'bpm',observed_at:time})).toBe(false);
});
test('finite ranges, provenance and units required',()=>{
 expect(validReading({metric:'temperature',value:NaN,method:'manual',source:'thermometer_entry',unit:'C',observed_at:time})).toBe(false);
 expect(validReading({metric:'steps',value:123.5,method:'measured',source:'healthkit',unit:'steps',observed_at:time})).toBe(false);
 expect(validReading({metric:'steps',value:123,method:'measured',source:'healthkit',unit:'steps',observed_at:time})).toBe(true);
 expect(validReading({metric:'temperature',value:98.6,method:'manual',source:'thermometer_entry',unit:'F',observed_at:time})).toBe(false);
 expect(temperatureC(98.6,'F')).toBeCloseTo(37,5);
});
test('reports cross midnight in India time',()=>{
 expect(vitalDay(new Date('2026-11-02T18:29:59Z'))).toBe('2026-11-02');
 expect(vitalDay(new Date('2026-11-02T18:30:00Z'))).toBe('2026-11-03');
});
const signal=(hz:number)=>Array.from({length:901},(_,i)=>({t:i*1000/30,red:150+2*Math.sin(2*Math.PI*hz*i/30)}));
test('pulse estimator resolves a synthetic periodic signal without claiming device accuracy',()=>{expect(estimatePulse(signal(1.2))).toBe(72);});
test('poor, clipped, short, irregular or inconsistent signals yield no pulse',()=>{
 expect(estimatePulse([])).toBeNull();expect(estimatePulse(signal(1.2).slice(0,200))).toBeNull();
 expect(estimatePulse(signal(1.2).map(s=>({...s,red:150})))).toBeNull();
 expect(estimatePulse(signal(1.2).map(s=>({...s,red:255})))).toBeNull();
 const interrupted=signal(1.2);interrupted[500]!.t+=400;expect(estimatePulse(interrupted)).toBeNull();
 const changed=signal(1.2).map((s,i)=>i>450?{...s,red:150+2*Math.sin(2*Math.PI*2*i/30)}:s);expect(estimatePulse(changed)).toBeNull();
});
test('all module labels are bilingual',()=>{for(const p of Object.values(vitalUi)){expect(p.en.length).toBeGreaterThan(0);expect(p.te).toMatch(/[\u0C00-\u0C7F]/);}});
