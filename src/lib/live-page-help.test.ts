import { test, expect } from "bun:test";
import { captureVoiceState, liveGuidance, voiceState, helpIntent, uploadAction } from "./live-page-help";
const fallback={en:"General",te:"సాధారణ"};
const base={signedOut:false,error:false,busy:false,recorded:false,step:"photos",hasFiles:false,consent:false,pending:false,verified:false,missing:false,readyToUpload:true};
test("capture guidance follows actual upload and confirmation states",()=>{
 expect(captureVoiceState(base)).toBe("choose-file");
 expect(captureVoiceState({...base,hasFiles:true,readyToUpload:false})).toBe("missing-photo");
 expect(captureVoiceState({...base,hasFiles:true})).toBe("consent");
 expect(captureVoiceState({...base,hasFiles:true,consent:true})).toBe("upload-ready");
 expect(captureVoiceState({...base,step:"details",pending:true})).toBe("review");
 expect(captureVoiceState({...base,step:"details",missing:true,verified:true})).toBe("review");
 expect(captureVoiceState({...base,step:"details"})).toBe("verify");
 expect(captureVoiceState({...base,step:"details",verified:true})).toBe("confirm-ready");
 expect(captureVoiceState({...base,recorded:true})).toBe("saved");
 expect(captureVoiceState({...base,recorded:true,error:true})).toBe("error");
 expect(captureVoiceState({...base,busy:true})).toBe("busy");
 expect(captureVoiceState({...base,signedOut:true,recorded:true})).toBe("signed-out");
});
test("offline and unknown states never claim success",()=>{
 expect(voiceState("invented")).toBeUndefined();
 expect(voiceState("saved")).toBe("saved");
 expect(liveGuidance({online:false,state:"saved",hasAlert:false,requiredMissing:false},fallback).en).toContain("no internet");
 expect(liveGuidance({online:true,hasAlert:true,requiredMissing:false},fallback).en).toContain("cannot assume");
 expect(liveGuidance({online:true,hasAlert:false,requiredMissing:true},fallback).en).toContain("required");
 expect(liveGuidance({online:true,hasAlert:false,requiredMissing:false},fallback)).toEqual(fallback);
});
test("help supports English and Telugu enquiries without broad action guessing",()=>{
 for(const s of ["What next?","Why is upload blocked?","How do I upload from WhatsApp?","తర్వాత ఏం చేయాలి?","ఎందుకు ఆగింది?"]) expect(helpIntent(s)).toBe("next");
 expect(helpIntent("open gallery")).toBe("gallery");
 expect(helpIntent("గ్యాలరీ తెరవండి")).toBe("gallery");
 expect(helpIntent("PDF from WhatsApp")).toBe("file");
 expect(helpIntent("unknown question")).toBeNull();
 expect(uploadAction("gallery",["Gallery","Save"])).toBe(0);
 expect(uploadAction("camera",["front camera","back camera"])).toBeNull();
 expect(uploadAction("file",["Save","Continue"])).toBeNull();
 expect(uploadAction("gallery",["గ్యాలరీ"])).toBe(0);
});

test("generic live status is quoted as a page report, never a backend guarantee",()=>{
 const reply=liveGuidance({online:true,hasAlert:false,requiredMissing:false,statusText:"Waiting for upload"},fallback);
 expect(reply.en).toBe("The page currently reports: Waiting for upload");
 expect(liveGuidance({online:true,hasAlert:false,requiredMissing:false,statusText:"x".repeat(500)},fallback).en.length).toBeLessThan(350);
});
