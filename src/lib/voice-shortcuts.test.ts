import {test,expect} from "bun:test";
import {voiceShortcut} from "./voice-shortcuts";
test("mail opening never guesses a provider or exposes an email address",()=>{
 const generic=voiceShortcut("Open my mail");
 expect(generic?.kind).toBe("mail");
 if(generic?.kind==="mail") expect(generic.links.length).toBe(3);
 const gmail=voiceShortcut("Open Gmail");
 if(gmail?.kind==="mail") expect(gmail.links[0]!.href).toBe("https://mail.google.com/");
 expect(voiceShortcut("Open mail ID")).toEqual({kind:"email-field"});
 expect(voiceShortcut("నా మెయిల్ తెరవండి")?.kind).toBe("mail");
});
test("only named pages produce destinations, never arbitrary spoken URLs",()=>{
 const page=voiceShortcut("Open purchase bill page");
 if(page?.kind==="page") expect(page.links[0]!.href).toBe("/purchase-invoice");
 expect(voiceShortcut("Open https://evil.example")).toBeNull();
 expect(voiceShortcut("Delete my email")).toBeNull();
 expect(voiceShortcut("Send my code to Gmail")).toBeNull();
 expect(voiceShortcut("open the page for me")).toBeNull();
});
