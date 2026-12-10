// Full-screen WhatsApp pages (Flows) for jobs and activities (owner, 1 Dec 2026: "full screen for jobs and activities …
// full size of WhatsApp screen, whole screen"). Static flows (no endpoint, no encryption), same pattern as the Temple
// Doorway flows (temple-doorway repo flows/build.mjs): every word comes from the message's flow_action_payload data, so
// one flow serves Telugu and English. Field names are a-z and _ only (bot.ts flowReply keeps only those).
// Run: node build.mjs → bharose_*.json. Create / publish through temple-whatsapp-router (see README.md).
import { writeFileSync } from "node:fs";
const S = (ex) => ({ type: "string", __example__: ex });
const OPTS = (ex) => ({ type: "array", items: { type: "object", properties: { id: { type: "string" }, title: { type: "string" }, description: { type: "string" } } }, __example__: ex });
const footer = (payload) => ({ type: "Footer", label: "${data.cta}", "on-click-action": { name: "complete", payload } });
const screen = (id, data, children) => ({ version: "6.0", screens: [{ id, title: "${data.title}", terminal: true, success: true,
  data: { title: S("Bharose AI"), cta: S("Send"), ...data }, layout: { type: "SingleColumnLayout", children } }] });
const input = (name, label, req, min, max, extra = {}) => ({ type: "TextInput", name, label: `\${data.${label}}`, "input-type": "text", required: req,
  ...(min ? { "min-chars": min } : {}), "max-chars": max, ...extra });
const area = (name, label, req, max) => ({ type: "TextArea", name, label: `\${data.${label}}`, required: req, "max-length": max });
const radio = (name, label, src, init) => ({ type: "RadioButtonsGroup", name, label: `\${data.${label}}`, required: true, "data-source": `\${data.${src}}`, ...(init ? { "init-value": init } : {}) });
const drop = (name, label, src, req = true) => ({ type: "Dropdown", name, label: `\${data.${label}}`, required: req, "data-source": `\${data.${src}}` });
const p = (...names) => Object.fromEntries(names.map((n) => [n, `\${form.${n}}`]));

const flows = {
  // 1. Job seeker profile — one page instead of job → education → experience → details questions.
  bharose_job_profile: screen("PROFILE", {
    intro: S("Fill your job card. Employers see it, never your number."), l_name: S("Your name"), name: S("Ravi"),
    l_job: S("Which job do you want?"), job: S("Staff nurse"), l_edu: S("Education"), edus: OPTS([{ id: "10th", title: "10th" }]),
    l_exp: S("Experience"), exps: OPTS([{ id: "0", title: "New" }]), l_town: S("Your town"), l_pay: S("Pay you expect (optional)"),
    l_lang: S("Languages (optional)"), l_work: S("Past work and skills (optional)"),
  }, [
    { type: "TextBody", text: "${data.intro}" },
    input("name", "l_name", true, 2, 40, { "init-value": "${data.name}" }),
    input("job", "l_job", true, 2, 60, { "init-value": "${data.job}" }),
    drop("edu", "l_edu", "edus"),
    drop("exp", "l_exp", "exps"),
    input("town", "l_town", true, 2, 40),
    input("pay", "l_pay", false, 0, 30),
    input("langs", "l_lang", false, 0, 60),
    area("work", "l_work", false, 300),
    footer(p("name", "job", "edu", "exp", "town", "pay", "langs", "work")),
  ]),
  // 2. Post a job — role, place, pay, details on one page; the chat then shows it for 1 Post / 2 Cancel.
  bharose_job_post: screen("POST_JOB", {
    intro: S("Post a job. No fees, links or phone numbers in the post."), l_role: S("Job / role"), l_place: S("Town / area"),
    l_pay: S("Pay per month"), l_note: S("Shop / firm name, timings, education (optional)"),
  }, [
    { type: "TextBody", text: "${data.intro}" },
    input("role", "l_role", true, 2, 60), input("place", "l_place", true, 2, 40), input("pay", "l_pay", true, 1, 30),
    area("note", "l_note", false, 300),
    footer(p("role", "place", "pay", "note")),
  ]),
  // 3. Kids' game — a riddle or counting puzzle with big tap answers.
  bharose_kids_play: screen("PLAY", {
    head: S("🧩 Riddle"), question: S("What has hands but cannot clap?"), l_pick: S("Your answer"),
    options: OPTS([{ id: "r0", title: "⏰ A clock" }, { id: "r1", title: "🌳 A tree" }, { id: "r2", title: "🐟 A fish" }]),
  }, [
    { type: "TextHeading", text: "${data.head}" },
    { type: "TextBody", text: "${data.question}" },
    radio("pick", "l_pick", "options"),
    footer(p("pick")),
  ]),
  // 4a. Circle post — words and an optional video link (photos / clips / voice notes still go in the chat).
  bharose_circle_post: screen("CIRCLE_POST", {
    intro: S("Post to your circle. No phone numbers."), challenge: S("🎯 Today's challenge"), l_words: S("Your post"),
    l_link: S("YouTube / Instagram link (optional)"),
  }, [
    { type: "TextBody", text: "${data.intro}" },
    { type: "TextSubheading", text: "${data.challenge}" },
    area("words", "l_words", true, 500),
    input("link", "l_link", false, 0, 200),
    footer(p("words", "link")),
  ]),
  // 4b. Ask to join a class.
  bharose_class_ask: screen("CLASS_ASK", {
    klass: S("Keyboard class · Sat 5 PM"), intro: S("For a child: your name + the child's first name."), l_name: S("Your name"), name: S("Ravi"),
    l_share: S("If the teacher says yes, share your WhatsApp number?"), shares: OPTS([{ id: "yes", title: "Yes, share" }, { id: "no", title: "No" }]),
  }, [
    { type: "TextSubheading", text: "${data.klass}" },
    { type: "TextBody", text: "${data.intro}" },
    input("name", "l_name", true, 2, 40, { "init-value": "${data.name}" }),
    radio("share", "l_share", "shares", "yes"),
    footer(p("name", "share")),
  ]),
  // 4c. Teacher card — name, kind, subjects, town, children's promise, share number.
  bharose_teach_card: screen("TEACH_CARD", {
    intro: S("Your teacher card in one page."), l_name: S("Your name as learners see it"), name: S("Lalitha Madam"),
    l_kind: S("What kind of teaching?"), kinds: OPTS([{ id: "music", title: "Music" }]), l_subj: S("What do you teach? (several, with commas)"),
    l_town: S("Town / area (optional)"), promise: S("Promise for children's classes"), l_kids: S("Do you teach children too?"),
    kidss: OPTS([{ id: "yes", title: "Yes, I promise" }, { id: "no", title: "Adults only" }]),
    l_share: S("Share your number with learners you say yes to?"), shares: OPTS([{ id: "yes", title: "Yes, share" }, { id: "no", title: "No" }]),
  }, [
    { type: "TextBody", text: "${data.intro}" },
    input("name", "l_name", true, 2, 40, { "init-value": "${data.name}" }),
    drop("kind", "l_kind", "kinds"),
    input("subjects", "l_subj", true, 2, 200),
    input("town", "l_town", false, 0, 40),
    { type: "TextBody", text: "${data.promise}" },
    radio("kids", "l_kids", "kidss", "no"),
    radio("share", "l_share", "shares", "yes"),
    footer(p("name", "kind", "subjects", "town", "kids", "share")),
  ]),
  // 7. Shop hours — one page for the chemist: what to do, regular hours, closed days, "closed / open now" for a while.
  bharose_shop_hours: screen("SHOP_HOURS", {
    intro: S("Shop hours. Customers who joined your shop see this."), l_do: S("What do you want to do?"),
    dos: OPTS([{ id: "hours", title: "Set regular hours" }, { id: "closed", title: "Closed now" }, { id: "open", title: "Open now" }, { id: "clear", title: "Back to regular hours" }]),
    l_opens: S("Opens (for regular hours)"), l_closes: S("Closes (for regular hours)"),
    times_open: OPTS([{ id: "07:00", title: "7 am" }, { id: "08:00", title: "8 am" }, { id: "09:00", title: "9 am" }, { id: "10:00", title: "10 am" }]),
    times_close: OPTS([{ id: "21:00", title: "9 pm" }, { id: "22:00", title: "10 pm" }, { id: "22:30", title: "10:30 pm" }, { id: "23:00", title: "11 pm" }]),
    l_days: S("Closed on (regular hours)"),
    days: OPTS([{ id: "0", title: "Sun" }, { id: "1", title: "Mon" }, { id: "2", title: "Tue" }, { id: "3", title: "Wed" }, { id: "4", title: "Thu" }, { id: "5", title: "Fri" }, { id: "6", title: "Sat" }]),
    l_for: S("For how long (closed / open now)"),
    fors: OPTS([{ id: "30", title: "30 min" }, { id: "60", title: "1 hr" }, { id: "120", title: "2 hr" }, { id: "240", title: "4 hr" }]),
  }, [
    { type: "TextBody", text: "${data.intro}" },
    radio("do", "l_do", "dos"),
    drop("opens", "l_opens", "times_open", false),
    drop("closes", "l_closes", "times_close", false),
    { type: "CheckboxGroup", name: "days", label: "${data.l_days}", required: false, "data-source": "${data.days}" },
    drop("minutes", "l_for", "fors", false),
    footer(p("do", "opens", "closes", "days", "minutes")),
  ]),
};
for (const [name, json] of Object.entries(flows)) writeFileSync(new URL(`./${name}.json`, import.meta.url), JSON.stringify(json, null, 2) + "\n");
console.log(Object.keys(flows).join(" "));
