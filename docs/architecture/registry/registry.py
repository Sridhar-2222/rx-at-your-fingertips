# Bharose participant architecture registry (owner's job card, 7 Dec 2026).
# ONE source for: roles.csv, screens.csv, gaps.csv, readiness.csv, pilot.csv, tests.csv and README tables.
# Run:  python3 docs/architecture/registry/registry.py   (writes the CSVs next to this file)
# Status words (same everywhere):
#   LIVE     in production; NOT verified on a real phone unless the evidence says so
#   BUILT    merged but hidden, switched off, or tester-only
#   PARTIAL  some of the role's journey exists
#   MISSING  nothing built
#   PAUSED   owner paused it
#   CONFLICT built, but against an approved requirement
# No department is WORKING: WORKING needs one complete participant journey passed on a real phone (owner, 7 Dec 2026).
import csv, os

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- roles
# id, dept, name (te · en), who, problem, benefit (why they come), return (why tomorrow), gives (opportunity for others),
# entry (Meta WhatsApp), home (page), may_see / may_not, outcome, status, evidence
R = []
def role(*a): R.append(a)

role("ALL", "Common", "అందరూ · Everyone", "Anyone who messages +91 78424 49808", "-", "-", "-", "-",
     "Hi (poster QR, forwarded link, Status, website)", "-", "Own data only; others by code", "-", "PARTIAL", "See screens C1–C10")
# Jobs and Employers
role("JOB-1", "Jobs", "ఉద్యోగార్థి · Job seeker", "10th/Inter/degree/ITI pass, drivers, helpers, assistants, daily-wage, part-time seekers",
     "Jobs only by word of mouth; agents' fees; fake offers; no resume; cannot let present employer know",
     "Nearby work and earnings, applying by code", "New work today, today work, promotion tasks, own status", "Employers get applicants; shops get promoters",
     "Hi → work card → ఉద్యోగాలు / పని కొరకు; JOBS", "/work/me (door A, roadmap v1)", "Sees jobs, own applications; employer sees code only until YES",
     "Hired per week; confirmed referral/promotion earnings", "PARTIAL", "Door A live 7 Dec (20/20 browser checks); phone test pending")
role("JOB-2", "Jobs", "ఉద్యోగాలు ఇచ్చేవారు · Employer", "Shops, clinics, hotels, schools, workshops, builders, households",
     "Need a person this week; agents charge; walk-ins unknown", "Suitable local applicants fast, contact only after shortlist",
     "New applicants on own posts", "Seekers get work; referrers earn", "Hi → work card → ఉద్యోగాలు ఇచ్చేవారు; POST JOB",
     "/work/hire", "Own posts and applicants by code", "Vacancies filled by a person who joined", "PARTIAL", "Page live; old layout, not yet in numbered layout")
# Business
role("BIZ-1", "Business", "వ్యాపారి · Business owner", "Sari, readymade, mobile, footwear, furniture, sweet shops; restaurants, halls, services",
     "Money locked in non-moving stock; empty capacity on slow days; ads cost; clearance board hurts name",
     "Additional sales through offers and promoters", "Buyers coming, promoter results, confirmed sales", "Promoters earn; buyers save",
     "Hi → work card → బిజినెస్; Hi Business", "/business-app (today: dashboard)", "Own offers, own confirmed sales; buyer phone only if buyer calls",
     "Confirmed additional sales (₹), stock cleared, promoter earnings", "CONFLICT",
     "/business-app is a khata/orders dashboard; live bot v102 adds khata/orders menu in chat; offer posting not built")
role("BIZ-2", "Business", "కొనుగోలుదారు · Customer / buyer", "Anyone on Bharose: seekers, employees, devotees, families",
     "Does not know where good offers are nearby", "Real local offers, near them, today", "New offers daily, Spotlight", "Shops sell; promoters earn",
     "Today's offers line after Hi; Jobs door; Store; Circles", "Offers feed (not built)", "Offers only; never other buyers", "Visits and purchases confirmed", "MISSING",
     "No offers feed; /customer-app join-a-shop exists but is the old catalogue model")
role("BIZ-3", "Business", "అమ్మకం ప్రమోటర్ · Sales promoter", "Job seekers, youth, homemakers, circle members who want to earn",
     "Wants income now, cannot invest", "Agreed amount per confirmed buyer", "New offers to promote, earnings record", "Shops get buyers; buyers get offers",
     "Jobs door → promotion tab; Circles", "Promoter page (not built)", "Offer terms, own referrals and confirmations", "Confirmed earnings per promoter", "MISSING", "No code; no table")
role("BIZ-4", "Business", "సమన్వయకర్త · Coordinator", "Trusted local person per area (interpretation: onboards shops, checks offers, settles disputes)",
     "Shops need help to post; disputes need a human", "Role and recognition (terms not decided)", "Disputes and new shops in area", "Shops onboarded; promoters trust payouts",
     "Admin appointment", "Coordinator desk (not built)", "Offers and disputes in own area only", "Disputes resolved in 48 h; shops onboarded", "MISSING", "Owner named the role; duties are my interpretation")
# Bharose (pharma) — department owned by the Chemist session; architecture preserved
role("PH-1", "Chemist AI", "కెమిస్ట్ · Chemist (owner)", "Local pharmacy owner", "Patients drift away; bills, shortages, accounts eat time",
     "Four quadrants: Sales, Inventory, Accounting, Tools/Vault", "Today's bills, shortages, refills due", "Patients get their chemist; distributors get orders",
     "Hi → Chemist AI; CHEMIST; RX", "/rx-desk", "Own shop only; no medicine in WhatsApp", "Patients returned; shortages filled; time saved", "PARTIAL", "Rx Desk open (RX_DESK_OPEN); owner's 33/Mega test pending")
role("PH-2", "Chemist AI", "షాప్ ఉద్యోగి · Pharmacy staff", "Staff signed in to the same shop", "Paperwork and photo entry", "Bill photos, shortage book in a few taps",
     "Daily work", "Owner sees the shop's numbers", "Owner adds staff; Rx Desk", "/rx-desk (staff view)", "Shop data by role; owner decides", "Bills read per day", "PARTIAL", "Delegation migration 20261204180240")
role("PH-3", "Chemist AI", "డిస్ట్రిబ్యూటర్ · Distributor", "Medicine distributors supplying chemists", "Orders by phone, shortages unknown", "Orders and shortages from linked chemists",
     "New orders", "Chemists get supply", "App only (pharma connectivity)", "/orders-transport", "Linked chemists only", "Orders fulfilled", "BUILT", "Tester-only (TESTER_SECTIONS)")
role("PH-4", "Chemist AI", "కస్టమర్ · Patient / customer", "Chemist's customers and families", "Forgets refills; does not know if medicine is available",
     "My chemist link, reminders, availability answers; free", "Reminders, answers", "Chemist keeps the customer", "Bharose Store → My chemist (code)", "/my-health, Patient Connect",
     "Own records; consent-based sharing; nothing in WhatsApp", "Returned to same chemist", "BUILT", "Tester-only; Patient Connect stage 1 (#682)")
role("PH-5", "Hospital AI", "ఆసుపత్రి · Hospital", "Local hospitals (first: Surya Hospital)", "Front-desk calls, staff gaps", "Voice/typed front desk; five workspaces approved 6 Dec",
     "Patient questions, staff needs", "Patients get answers; seekers get hospital jobs", "BIZ <word>; HOS <name>", "/talk/<word>, /hospital-home", "Own hospital; synthetic records for test",
     "Questions answered without staff", "PARTIAL", "/talk live demo; Hospital AI workspaces partly built")
role("PH-6", "Hospital AI", "డాక్టర్ · Doctor", "Doctors in town", "Patients cannot find the right specialist", "Listed speciality and timings", "Referrals",
     "Patients find care", "Directory", "/doctors", "Public listing only", "Patients reaching the right doctor", "PARTIAL", "Directory page only; no doctor role")
role("PH-7", "Hospital AI", "డయాగ్నస్టిక్ సెంటర్ · Diagnostic centre", "Labs and scan centres", "Patients do not know tests and timings", "Listing, timings, reports via Store (consent)",
     "Report hand-over", "Patients, doctors", "Directory", "Not built", "Reports only with patient consent", "Reports delivered by consent", "MISSING", "Mentioned in directory categories only")
# Sanatani AI — architecture preserved (docs/sanatana/requirements-status.md)
role("SAN-1", "సనాతని AI", "పూజారి · Pujari (verified archaka)", "Temple priest", "Programmes known only by word of mouth", "Own temple home page; delegates; sponsor box",
     "Daily programme, devotees' requests", "Devotees, sponsors, volunteers", "Hi → Pujari; PUJARI", "/temple/space (admin)", "Own temple only; no private chats",
     "Temple page kept current", "PARTIAL", "Roles live; home boxes + sponsorship built in SX batch 4 (#700), not phone-tested")
role("SAN-2", "సనాతని AI", "ఆలయ కమిటీ · Temple management", "Committee members", "Coordination and accounts of seva", "Edit services and events with delegation",
     "Events", "Devotees, sponsors", "Appointed by pujari", "/temple/space", "Delegated activities until end date", "Events run", "PARTIAL", "Committee label exists; editor not separate")
role("SAN-3", "సనాతని AI", "భక్తుడు · Devotee", "Families, elders", "No reliable temple info; scripture answers without sources",
     "Today at my temple, Bhaktula Vedika, referenced answers", "Nitya Chintana, events, own circle", "Temples, sponsors, consultants", "Hi → Sanatana AI; సనాతన",
     "/temple/space", "Own uploads; others' by approval", "Active devotees per temple per week", "LIVE", "Not phone-verified")
role("SAN-4", "సనాతని AI", "యాత్రికుడు · Pilgrim", "Devotees travelling to kshetras", "Plans, stay, timings", "Help requests, plans, nearby temples",
     "Trip in progress", "Local guides (future), businesses", "Sanatani → తీర్థయాత్ర సహాయం", "/temple/space (pilgrimage)", "Own requests", "Requests resolved", "PARTIAL", "Help live; plans #691")
role("SAN-5", "సనాతని AI", "ధార్మిక నిపుణులు · Dharmic professional", "Purohits, astrologers, vastu, teachers", "Reach families", "Consultant desk, bookings",
     "Bookings", "Devotees", "Sanatani → consult", "/temple/consult", "Own desk", "Consultations completed", "LIVE", "0 consultants signed up")
role("SAN-6", "సనాతని AI", "సంస్థలు · Institutions", "Mathas, trusts, veda pathashalas", "Visibility, volunteers, donors", "Institution page (approved, not built)",
     "Events, volunteers", "Devotees, volunteers", "Not built", "Not built", "Own page", "Participants reached", "MISSING", "Not found in repository")
# Community
role("COM-1", "Community", "యువత · Youth", "18–30", "Belonging, skills, work", "Circles, challenges, talent, work", "Wall, challenge, friends", "Promoters, volunteers, learners",
     "Hi → Youth; CIRCLES", "/circle, /circles", "By code; no phone till YES", "Active members", "LIVE", "Bot circles live (ic_*), app circles (gr_*) separate")
role("COM-2", "Community", "గృహిణి · Homemaker", "Women at home", "Earn from home; learn", "Part-time, promotion, teach a skill, Store showcase (interpretation)",
     "Tasks, classes", "Shops, learners", "No entry yet", "Not built", "Code only", "Earnings, classes joined", "MISSING", "No code mentions the role")
role("COM-3", "Community", "పిల్లలు · Children", "Under 18, with guardian", "Safe learning and fun", "Kids' Corner, games, classes with guardian",
     "Daily riddles, games", "Teachers", "KIDS (guardian)", "/kids, /ananda", "Guardian-controlled; no strangers", "Guardian-approved activity", "PARTIAL", "Kids' Corner live; guardian circles partial")
role("COM-4", "Community", "పెద్దలు · Elders", "Seniors, low literacy", "Screens hard; lonely", "Voice-first temple, family, help", "Daily practice, family", "Volunteers",
     "Voice note to the bot", "/life, /family, /temple/space", "Own data", "Voice tasks completed", "PARTIAL", "Voice in Sanatani; no elder home")
role("COM-5", "Community", "మెంటర్ / టీచర్ · Mentor and teacher", "Skilled people", "Want to teach or guide", "Teacher card, classes, mock interviews",
     "Requests", "Learners, job seekers", "TEACH", "/learn-teach", "Learners by code", "Classes held, mock interviews done", "PARTIAL", "Teacher card live; mentor role for mock interview missing")
role("COM-6", "Community", "కళాకారులు · Artists", "Painters, dancers, musicians", "Audience and income", "Talent circles, Store showcase, events", "Reactions, bookings",
     "Events, learners", "CIRCLES (talent)", "Circles", "Own showcase", "Bookings, followers", "PARTIAL", "Talent circles only")
role("COM-7", "Community", "స్వచ్ఛంద సేవకులు · Volunteers", "People who give time", "Do not know where help is needed", "Announcements to help, train, support events",
     "Open requests", "Temples, trainees, events", "Announcement reply", "Announcements, Seva·Danam·Sahayam", "Code only", "Hours given", "PARTIAL", "Temple seva only")
# Engines
role("CIR-1", "Circles", "సర్కిల్ సభ్యుడు · Circle member", "Anyone", "Belonging and trusted information", "Configurable circle: talk, work, earn, learn, teach, help, fun",
     "What members shared", "Every door", "CIRCLES; invite link", "/circles", "By code unless name chosen", "Active circles, help answered", "PARTIAL", "Two systems: gr_* (19 groups, 0 members) and ic_* (8 circles, 1 member)")
role("CIR-2", "Circles", "సర్కిల్ నిర్వాహకుడు · Circle administrator", "Circle creator", "Run a group safely", "Switch facilities on/off, photo/icon, moderation",
     "Requests to join, reports", "Members", "Create circle", "/circles", "Own circle only", "Healthy circles", "PARTIAL", "Pin/invite/block exist; facility switches missing")
role("STO-1", "Bharose Store", "స్టోర్ పాల్గొనేవారు · Store participant", "Everyone", "Papers scattered; talents unseen", "Documents + showcase of products, services, talents, knowledge, contributions",
     "Own shelf, responses", "Buyers, employers, learners", "MY STORE", "/vault", "Own shelf; health files never in showcase", "Showcase responses", "PARTIAL", "Documents live; showcase missing")
role("TRV-1", "Travel", "డ్రైవర్ · Driver", "Auto/car drivers", "Idle time", "Ride requests", "Rides", "Passengers", "DRIVER (paused)", "/driver", "Own trips", "Rides done", "PAUSED", "RTA permission + deposit needed")
role("TRV-2", "Travel", "ప్రయాణికుడు · Passenger", "Anyone", "Finding a ride", "Nearby vehicle", "Trips", "Drivers", "AUTO (paused)", "/passenger", "Own trips", "Trips done", "PAUSED", "Separately controlled module")
role("PLT-1", "Platform", "నిర్వాహకుడు · Platform administrator", "Owner", "Control and safety", "Admin desks, releases, approvals", "Approvals", "Everyone", "Owner sign-in",
     "Admin pages", "is_platform_owner checked in database", "Issues closed", "PARTIAL", "Admin RPCs re-check owner; UI gates uneven")
role("PLT-2", "Platform", "మోడరేటర్ · Moderator", "Trusted helpers", "Bad posts, scams", "Review queue", "Reports", "Everyone", "Appointed", "Not built", "Reported items only", "Reports cleared in 24 h", "PARTIAL", "Auto-hide at 3 reports; no moderator role")
role("PLT-3", "Platform", "జ్ఞాన ధృవీకర్త · Knowledge verifier", "Named scholars", "Release verified knowledge", "Verify passages", "Queue", "Devotees", "Appointed", "Library admin", "Library only", "Passages released", "MISSING", "Verifier not named; 706 Gita rows collected, 0 released")

# ---------------------------------------------------------------- screens
# role, step, screen (te · en), where, buttons → destination, who may open, flow, benefit, status, note
S = []
def scr(*a): S.append(a)

scr("ALL","C1","మొదటి సందేశం · First contact","WhatsApp","Work card: ఉద్యోగాలు / పని కొరకు → A · ఉద్యోగాలు ఇచ్చేవారు → B · బిజినెస్ → C; 0 → role list (Chemist AI, Sanatana AI, Pujari, Jobs, Employers, Business, Youth)","Anyone","Hi creates the account from the number","One number for every service","CONFLICT","Hi always opens the jobs card first; Chemist and Sanatani sit behind 0 (owner: Jobs is not the sole source)")
scr("ALL","C2","నమోదు · Registration","WhatsApp","None (automatic)","Anyone","Number = identity; no email, no password","No forms","LIVE","")
scr("ALL","C3","పేజీ ప్రవేశం · Page sign-in","WhatsApp → app","One-time /go link (10 min)","Number owner","Link signs the number in; allowed paths in wa_go_path_ok","No passwords","LIVE","")
scr("ALL","C4","PIN","App, every page","PIN pad; banner shows PIN","Signed-in","PIN asked when app opens; shown on every page","Handover code for deliveries","CONFLICT","Banner exposes PIN on every screen → security PR")
scr("ALL","C5","పాత్ర మార్పు · Role switching","WhatsApp; app","0 / menu → role list; Hi <role>; /screens","Anyone","Switch by message; no single switch inside pages","Many roles, one number","PARTIAL","Temple sign-in key separate from app sign-in")
scr("ALL","C6","వాయిస్ · Voice help","WhatsApp; app","Voice note; 🎤 VoiceBar","Anyone","Voice understood in Telugu/Hindi/English","Low literacy friendly","PARTIAL","Universal voice engine (#576); not every page")
scr("ALL","C7","సూచనలు · Notifications","WhatsApp; app push","Reply in 24 h window; evening jobs 7 PM; push for orders","Opted-in","Bot replies only after the person writes","Timely news","PARTIAL","Meta: free tier of 1,000 service messages per business phone number a month from 1 Oct 2026; above that charged (rate for India not on Meta's page)")
scr("ALL","C8","గోప్యత · Privacy","Everywhere","Codes instead of names; phone only on YES","Everyone","No medicine in WhatsApp; no health data in circles","Safety","LIVE","Rules live; cross-department boundary not tested")
scr("ALL","C9","అత్యవసరం · Emergency","App; WhatsApp","Emergency announcement (7 days); emergency directory","Anyone","Notice to area","Fast help","PARTIAL","Distress guard not started; no single emergency button")
scr("ALL","C10","సహాయం · Support","App; WhatsApp","Help button + ticket id; HELP; Suggest a change","Anyone","Ticket to department queue","Problems reach a person","PARTIAL","Ticket queue only in Sanatani; no common queue")
# Jobs
scr("JOB-1","1","ఉద్యోగాలు · Door A home","/work/me","A1 Jobs · A2 Resume and code · A3 Get ready · A4 My applications · A5 Circles","Signed-in seeker","Numbered tree, uniform layout","No dead ends","LIVE","Coming soon rows still on path")
scr("JOB-1","2","ఉద్యోగాల జాబితా · Job list","/work/me?p=A1.1","Apply → code sent; first time → 5 questions → back to job","Seeker","Apply with code","Real nearby jobs","LIVE","Tabs full-time/part-time/today/promotion: part-time and promotion missing")
scr("JOB-1","3","నా దరఖాస్తులు · My applications","/work/me?p=A4.1","Each → status","Seeker","Applied/shortlisted lists","Knows where they stand","LIVE","Earnings line missing")
scr("JOB-1","4","నా కోడ్ · My code","/work/me?p=A2.3","Share code","Seeker","Code instead of phone","Privacy","LIVE","")
scr("JOB-1","5","సిద్ధం · Get ready","/work/me?p=A3","Mock interview (chat MOCK), Learn & Teach","Seeker","Practice","Better chances","PARTIAL","Mock in chat; mentor-led missing")
scr("JOB-1","6","సంపాదన · Earnings","Not built","Referral and promotion earnings","Seeker","Record of agreed terms and confirmations","Income while searching","MISSING","")
scr("JOB-2","1","యజమాని హోమ్ · Door B home","/work/hire","Post a job · Jobs I posted · Look up a code","Employer","Post and review","Fast hiring","PARTIAL","Old layout; button names unclear")
scr("JOB-2","2","ఉద్యోగం పెట్టండి · Post a job","/work/hire","Regular · Today work · Referral job → Post","Employer","Post in a minute; referral amount recorded","Reach seekers","PARTIAL","Today work and referral amount fields missing")
scr("JOB-2","3","దరఖాస్తుదారులు · Applicants","/work/hire","Shortlist → seeker asked YES → numbers swapped","Employer","Consent before contact","Safe contact","LIVE","")
scr("JOB-2","4","భర్తీ · Mark filled","Not built","Joined? YES → referral confirmed","Employer","Closes post; confirms referral","Outcome recorded","MISSING","")
# Business
scr("BIZ-1","1","బిజినెస్ హోమ్ · Business home","/business-app","Today: Post an offer · My offers · Buyers coming · Promoters","Business owner","Offer-first home","Extra sales","CONFLICT","Today shows khata/orders dashboard; hide (approved) and replace")
scr("BIZ-1","2","ఆఫర్ పెట్టండి · Post an offer","Not built","Photo · what · kind (stock/surplus/old/liquidation/special/capacity) · old/offer price · quantity · till when · promoter amount → Post","Business owner","Under a minute","Stock moves","MISSING","")
scr("BIZ-1","3","నా ఆఫర్లు · My offers","Not built","Each → views, I'm coming, confirmed sales; End offer","Business owner","Expiry controls","Sees results","MISSING","")
scr("BIZ-1","4","అమ్మకం నిర్ధారణ · Confirm a sale","Not built","Enter buyer's visit code + amount → buyer asked YES","Business owner","Two-sided confirmation","Fair promoter payout","MISSING","See buyer code design (gaps G2)")
scr("BIZ-1","5","AI ఫ్రంట్ డెస్క్ · AI front desk (optional)","/biz-exec, /talk/<word>","Train answers · Go live","Business owner who asks","Answers customer questions","Fewer missed customers","BUILT","Open to any signed-in user today; move off the ordinary path")
scr("BIZ-2","1","ఈరోజు ఆఫర్లు · Today's offers","Not built (bot line after Hi; Jobs door; Store; Circles)","Spotlight 10 · All near you → offer","Anyone","Nearest first","Savings near home","MISSING","")
scr("BIZ-2","2","ఆఫర్ · Offer","Not built","Call · Directions · నేను వస్తున్నాను (gives visit code)","Anyone","Visit code valid till offer ends","Easy visit","MISSING","")
scr("BIZ-2","3","కొన్నారా? · Did you buy?","WhatsApp (in window)","YES / NO","Buyer","Confirms shop's entry","Fairness","MISSING","")
scr("BIZ-3","1","ప్రమోటర్ హోమ్ · Promoter home","Not built","Offers I can promote · My buyers · My earnings","Promoter","Pick an offer, share link with own code","Income","MISSING","")
scr("BIZ-3","2","షేర్ · Share offer","Not built","Share to WhatsApp / Status / Circle","Promoter","Link carries promoter code","Reach","MISSING","")
scr("BIZ-4","1","సమన్వయ డెస్క్ · Coordinator desk","Not built","Disputes · New shops · Offers to check","Coordinator","Area queue","Trust","MISSING","")
# Chemist (preserved; owned by the Chemist session)
scr("PH-1","1","Rx డెస్క్ · Chemist home","/rx-desk","Sales · Inventory · Accounting · Tools/Vault","Shop owner and staff","Four quadrants","Daily work in few taps","LIVE","Owner acceptance on 33 and Mega pending")
scr("PH-1","2","అమ్మకాలు · Sales","/rx-desk (quadrant)","Customers (Regular/Walk-in/Left) · Reminders · Patient Connect answers","Shop","Customer linked by code","Patient returns","PARTIAL","")
scr("PH-1","3","సరుకు · Inventory","/rx-desk (quadrant)","Bought bill · Sold bill · Not available (shortage) · Non-moving","Shop","Photo → read → data; unread → resend","Less expiry, fewer shortages","PARTIAL","")
scr("PH-1","4","ఖాతాలు · Accounting","/rx-desk (quadrant)","Sales · Purchase · Profit/loss","Owner","From own bills","Know the shop","PARTIAL","")
scr("PH-1","5","టూల్స్ / వాల్ట్ · Tools and Vault","/rx-desk (quadrant)","Special drugs · My pharmacy · Store","Owner","Tools on demand","Compliance help","PARTIAL","")
scr("PH-3","1","డిస్ట్రిబ్యూటర్ హోమ్ · Distributor home","/orders-transport","Orders · Shortages from chemists","Distributor","Order flow","Supply","BUILT","Tester-only")
scr("PH-4","1","నా కెమిస్ట్ · My chemist","/vault → My chemist","Scan code · Type number · Speak","Customer","Link by consent","Reminders and answers","BUILT","Tester-only")
scr("PH-4","2","లభ్యత · Availability answer","App","Available / Can arrange / Not available + price + collect time","Customer","Chemist answers request","No wasted trips","BUILT","Patient Connect stage 1")
scr("PH-5","1","ఫ్రంట్ డెస్క్ · Hospital front desk","/talk/<word>","Speak · Type · Call back","Anyone","AI answers from hospital facts","No missed questions","LIVE","Demo word; Surya Hospital first")
scr("PH-5","2","ఆసుపత్రి హోమ్ · Hospital home","/hospital-home","Five workspaces (approved 6 Dec)","Hospital staff","Patient Vault, staff, circles, vault, registration","Operations","PARTIAL","")
scr("PH-6","1","డాక్టర్లు · Doctors","/doctors","Speciality → doctor","Anyone","Directory","Right specialist","PARTIAL","No doctor sign-in")
scr("PH-7","1","డయాగ్నస్టిక్ · Diagnostic centre","Not built","Tests · Timings · Report to Store","Centre","Consent-based report","Reports in one place","MISSING","")
# Sanatani AI (preserved; owned by the Sanatani session)
scr("SAN-1","1","పూజారి హోమ్ · Pujari temple home","/temple/space (admin)","Decorate boxes · Daily · Special · Darshan · Sponsors · Roles","Verified pujari","Own temple only","Temple page current","PARTIAL","SX batch 4 merged; not phone-tested")
scr("SAN-1","2","స్పాన్సర్ · Sponsorship box","/temple/space","Approve · Expire","Pujari","Approach-the-pujari form; no money in app","Temple development","BUILT","")
scr("SAN-3","1","సనాతని హోమ్ · Devotee home","/temple/space","My temple · Darshan · Programmes · Bhaktula Vedika · Jeevana Vidhanam · Jnanam · Pilgrimage · Consult","Devotee","Telugu-first, voice","All needs in one place","LIVE","")
scr("SAN-3","2","భక్తుల వేదిక · Bhaktula Vedika","/temple/space","Post · Circle · Events","Devotee","Independent of pujari","Participation","LIVE","")
scr("SAN-4","1","తీర్థయాత్ర · Pilgrimage","/temple/space","Help request · Plan · Nearby temples","Pilgrim","Request to queue","Planned trip","PARTIAL","")
scr("SAN-5","1","సలహా డెస్క్ · Consultant desk","/temple/consult","Profile · Bookings","Dharmic professional","13 categories","Reach families","LIVE","0 consultants")
scr("SAN-6","1","సంస్థ పేజీ · Institution page","Not built","About · Events · Volunteers","Institution","-","Visibility","MISSING","")
# Community and engines
scr("COM-1","1","యువత · Youth circles","WhatsApp CIRCLES; /circle","Wall · Post · Jobs · Challenge","Youth","By nickname/code","Belonging","LIVE","")
scr("COM-2","1","గృహిణి · Homemaker start","Not built","Part-time · Promote offers · Teach a skill · Showcase","Homemaker","Uses existing doors","Earn from home","MISSING","Interpretation")
scr("COM-3","1","పిల్లల మూల · Kids' Corner","/kids; KIDS","Riddles · Games · Classes","Child with guardian","Guardian controls","Safe fun","PARTIAL","")
scr("COM-4","1","పెద్దల హోమ్ · Elders","/life, /family","Voice → temple, family, help","Elder","Voice-first","Less typing","PARTIAL","")
scr("COM-5","1","నేర్చుకో & నేర్పించు · Learn and teach","/learn-teach","Teach · Classes · Ask to join","Teacher, learner","Accept → numbers","Skills","LIVE","")
scr("COM-6","1","ప్రతిభ · Talent","Circles","Post clip · React","Artist","-","Audience","PARTIAL","")
scr("COM-7","1","ప్రకటనలు · Announcements","/announcements","Train · Support · Event · Lecture · Volunteer","Anyone","Dated notice, contact by code","Help reaches need","PARTIAL","Types train/support/lecture not all present")
scr("CIR-1","1","సర్కిల్స్ · Circles home","/circles","My circles · Join by code · Create","Member","One engine for all doors","Trusted group","PARTIAL","gr_* and ic_* separate")
scr("CIR-2","1","సర్కిల్ సెట్టింగ్స్ · Circle settings","/circles","Facilities on/off: talk, work, earn, learn, teach, help, fun, Store · photo/icon · invite","Admin","Configurable","Fits any group","MISSING","")
scr("STO-1","1","భరోసే స్టోర్ · Bharose Store","/vault","My papers · My shelf (products, services, talents, knowledge, contributions)","Everyone","Shelf visible by choice","Be seen","PARTIAL","Shelf missing")
scr("TRV-1","1","డ్రైవర్ · Driver","/driver","LIVE/OFF · Trips","Driver","Paused","-","PAUSED","")
scr("PLT-1","1","అడ్మిన్ · Admin desks","/biz-exec/admin, /bot-activity, /directory-admin, /improvement-register","Per desk","Platform owner","Database re-checks owner","Control","PARTIAL","Add one route-level gate for every admin page (security PR)")
scr("PLT-2","1","మోడరేషన్ · Moderation queue","Not built","Hide · Restore · Warn","Moderator","Reports from all doors","Safety","MISSING","")
scr("PLT-3","1","ధృవీకరణ · Verification queue","Library admin","Verify · Release","Verifier","5 statuses","Trusted answers","BUILT","No verifier named")

# ---------------------------------------------------------------- gaps
G = [
("G1","Missing connection","Business","Offer posting and Today's offers feed","Core of the Business purpose; nothing built","Build first in the Business pilot"),
("G2","Missing connection","Business, Jobs","Promoter terms, referral record, buyer visit code, two-sided confirmation, disputes",
 "Without it no fair payout. Proposal: promoter link → buyer taps I'm coming → 4-digit visit code (one per buyer per offer) → shop enters code and amount → buyer gets YES/NO in chat → both agree = confirmed; disagreement = dispute to coordinator within 48 h; promoter cannot be the buyer (different number); repeated disputes lower a shop's Spotlight turn",
 "Owner to approve the design"),
("G3","Missing connection","Common","Hi opens the jobs card for everyone","Chemist, Sanatani and others sit behind 0; contradicts 'Jobs is not the sole source'","Hi shows the role list, last-used role first (next bot release)"),
("G4","Missing connection","Common","One identity across departments","Temple sign-in key separate; three business identities with no shared id","Link plan in security PR (investigation)"),
("G5","Duplicate","Circles","Two Circle systems (gr_* app: 19 groups, 0 members; ic_* bot: 8 circles, 1 member, 9 posts) + stand_circles (4)","Breaks no-duplicate rule","One engine on gr_*; bot reads/writes the same tables; plan in security PR, migration later with approval"),
("G6","Missing connection","Bharose Store","Showcase shelf for products, services, talents, knowledge, contributions","Store is documents only","Build after Circles engine"),
("G7","Missing connection","Jobs","Employers door not in numbered layout; part-time/today/promotion tabs; mark filled","Seekers and employers see different patterns","Rebuild door B"),
("G8","Missing role","Business","Coordinator","Disputes and onboarding need a person","Owner to define terms"),
("G9","Missing role","Community","Homemaker, artist, volunteer entries","No way in","Use existing doors with a start page"),
("G10","Missing role","Bharose / Sanatani","Diagnostic centre; institutions","No pages","Department sessions"),
("G11","Missing connection","Platform","Moderator role and one support queue for all doors","Tickets only in Sanatani","Common queue"),
("G12","Release","Platform","Repo loader says v101; live bot is v102 (version 162, deployed 7 Dec 12:32 UTC by Dept 02)","Sessions build on the wrong base","Release register (this PR)"),
("G13","Cost","Common","WhatsApp service messages above 1,000 per number per month are charged from 1 Oct 2026 (Meta documentation)","Bot-heavy flows cost money at scale; India rate and our account's billing not yet seen","Owner/Pritam to check WhatsApp Manager billing; count monthly messages"),
("G14","Hidden","Bharose","Hospital, doctor, patient, distributor journeys behind tester switch","Cannot be tested by real users","Chemist session"),
("U1","Unnecessary","Business","Business dashboard (khata, bills, orders, suppliers) on the ordinary path","Owner: not business administration","Hide from ordinary business users; keep code and data (approved)"),
("U2","Unnecessary","Business","Live bot v102 Business menu (khata today, open orders, catalogue)","Conventional tools in chat","Replace with offer posting in the next bot release, with approval"),
("U3","Security","Common","PIN banner on every page","Anyone seeing a screen learns the PIN","Masked; tap to show for 10 seconds (security PR)"),
("U4","Unnecessary","Jobs","Coming soon rows on the user's path","Dead buttons","Hide from users; keep on team roadmap"),
("U5","Unnecessary","Business","AI Training Centre open to any signed-in user (self-service, 2 businesses each)","Confuses shops; not part of the additional-sales purpose (separately: 5 of 6 front-desk businesses, all admin-created, have no owner)","Show only to owners of a bz business or platform owner (security PR)"),
("U6","Unnecessary","Common","/screens shows every role's home to anyone signed in","Confusing; demo surface","Keep for testers and owner only"),
]

# ---------------------------------------------------------------- readiness
D = [
("Common entry","PLAN-WA-FIRST, role contract","Hi, number account, /go links, codes","Live","No","Partly ready","Hi favours Jobs; PIN banner","Everyone"),
("Jobs","Roadmap v1 (7 Dec)","Door A pages, apply, code, applied lists","Live","No","Partly ready","Phone test; earning tabs","Job seekers via your contacts"),
("Employers","Roadmap v1","Post, applicants, YES reveal","Live","No","Partly ready","Layout rebuild; mark filled","Your network, Surya Hospital"),
("Business","Purpose sheet rev 2 (7 Dec)","Dashboard, catalogue, orders (against purpose)","Live (conflict)","No","Not ready","Offers, promoters, confirmation not built","Shops through promoters"),
("Chemist AI","Four quadrants (6 Dec, #681)","Rx Desk, bill photos, shortages, Patient Connect stage 1","Live","No","Closest to pilot","Owner acceptance on 33 and Mega","Your two pharmacies"),
("Distributor","#681","Orders","Tester-only","No","Not ready","Hidden","Sri Vasudeva Medical Agencies (interpretation)"),
("Patient / customer","#681","My chemist, availability","Tester-only","No","Not ready","Hidden","Your pharmacies' customers"),
("Hospital AI","Five workspaces (6 Dec)","/talk front desk, hospital home","Live demo","No","Partly ready","Owner's switch for live voice; facts","Surya Hospital"),
("Doctor / diagnostic","#681 other services","Directory","Live","No","Not ready","No roles","-"),
("సనాతని AI","#537 #560 #593 + status file","Temple space, roles, Vedika, consult, pujari home, sponsors","Live","No","Partly ready","No pujari signed up; verifier not named","Temple communities"),
("Community","Ananda Vedika, Learn & Teach, Kids","Kids, classes, games","Live","No","Partly ready","Homemaker/artist/volunteer entries","Youth, families"),
("Circles","Common configurable engine (7 Dec)","Two systems","Live","No","Not ready","Duplicate systems; facility switches","Everyone"),
("Bharose Store","Showcase + documents (7 Dec)","Documents","Live","No","Partly ready","Shelf missing","Everyone"),
("Travel","Separately controlled","Driver/passenger","Paused","No","Paused","RTA permission","-"),
("Platform","Release register (7 Dec)","Admin desks, owner checks","Live","No","Partly ready","Register, moderator role","Owner"),
]

# ---------------------------------------------------------------- pilot
P = [
("0","Security corrections + release register","Prerequisite for any pilot","PIN, admin gates, business identity plan, Circles plan, one register","This week, after approval"),
("1","Chemist AI on your 33 and Mega pharmacies","Most built; participants are yours; no new cost","Chemist links customers → reminder → customer returns; bills read","Owner acceptance tests AT-10, AT-11"),
("2","Hospital front desk at Surya Hospital","Built as demo; one known hospital","Questions answered on /talk without staff","AT-13"),
("3","Business offers + promoters + Jobs (10 Karimnagar shops)","The first full ecosystem loop; needs offers, promoter and confirmation built first","Offer → promoter → buyer visit → two-sided confirmation → earnings","AT-07, AT-08, AT-09, AT-03, AT-06"),
("4","సనాతని AI with one temple","Built; needs one verified pujari","Pujari keeps page; devotees RSVP; pilgrim help","AT-14, AT-15, AT-16"),
("5","Circles and Store as common engines","Needed by every door; build after one engine is agreed","Circle with facilities; Store shelf","AT-18, AT-19"),
("-","Travel stays paused","RTA permission","-","-"),
]

# ---------------------------------------------------------------- acceptance tests
T = [
("AT-01","Everyone","First contact and registration","Send Hi from a new number → card arrives → tap a door → page opens signed in","Account made, page opens within 1 minute, no password asked","1"),
("AT-02","Everyone","Role switching","Send 0 → role list → pick another role → its page opens; send Hi Chemist AI → Rx Desk","Right page every time","1"),
("AT-03","Job seeker","Find and apply","Hi → Jobs → list → Apply → first-time questions → back to same job → My applications shows it","Applied in ≤ 3 taps after questions; no resume loop","1"),
("AT-04","Employer + seeker","Post, shortlist, consent","Employer posts → seeker applies → employer shortlists → seeker gets YES/NO → YES → both get numbers","No number shown before YES","2"),
("AT-05","Employer + seeker","Today work","Post today work → seeker sees it first → post closes after its date","Closed automatically","2"),
("AT-06","Employer + referrer","Referral","Post with amount → referrer shares → person hired → employer marks joined → referral confirmed","Record shows terms, referrer, confirmation","3"),
("AT-07","Business owner","Post an offer","Hi → Business → Post an offer (photo, prices, quantity, date, promoter amount) → appears in Today's offers","Posted in under 1 minute","1"),
("AT-08","Buyer","See and visit","Open Today's offers → I'm coming → visit code received","Code valid till offer end","2"),
("AT-09","Promoter + buyer + shop","Confirmed sale and dispute","Promoter shares → buyer visits with code → shop enters code and amount → buyer YES → confirmed; repeat with buyer NO → dispute opens","Confirmed sale and promoter earning recorded; dispute reaches coordinator","3"),
("AT-10","Chemist","Bill photos","Rx Desk → Inventory → Bought bill photo → read → data; unreadable → asked to resend","Read bills land in data; nothing else asked","1"),
("AT-11","Chemist + customer","Customer link and reminder","Customer scans chemist code in Store → chemist sees Regular → reminder sent with no medicine name","Customer returns; WhatsApp carries no medicine name","2"),
("AT-12","Distributor + chemist","Order","Chemist orders → distributor sees → fulfils","Order closed","2"),
("AT-13","Hospital visitor","Front desk","Open /talk/<hospital> → ask timings → correct answer from facts","Answer correct; unknown → call back request","1"),
("AT-14","Devotee","Temple day","Hi Sanatana AI → my temple → today's programme → RSVP","RSVP visible to pujari","2"),
("AT-15","Pujari","Update and sponsor","Pujari edits programme → devotees see it; sponsor request → approve → expires on date","Change visible; sponsor box ends on date","2"),
("AT-16","Pilgrim","Help request","Pilgrimage → request → ticket id → resolved","Resolved with ticket id","2"),
("AT-17","Devotee + consultant","Consultation","Book → consultant accepts → contact on consent","Booking completed","2"),
("AT-18","Circle members","Circle","Create circle with photo → invite → join by code → post → report → auto-hide at 3","All steps work in ONE Circle system","3"),
("AT-19","Store participant","Showcase","Add a talent/product to shelf → visible to others → response arrives","Response received","2"),
("AT-20","Child + guardian","Kids safety","Child joins with guardian → stranger cannot message","No stranger contact","2"),
("AT-21","Any two","Privacy","Try to see the other's phone before YES; try health data in a circle","Both blocked","2"),
("AT-22","Ordinary user","Security","Open every admin page; check PIN not visible on any page","Admin refused; PIN masked","1"),
("AT-23","Anyone","Emergency","Post emergency notice → seen in area → expires in 7 days","Seen and expired","2"),
("AT-24","Anyone","Support","Help → ticket id → answered","Answered with ticket id","1"),
("AT-25","Owner","Message cost","Count delivered service messages per month on the bot number","Under the free tier, or cost approved","-"),
]

def write(name, header, rows):
    with open(os.path.join(HERE, name), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(header); w.writerows(rows)

if __name__ == "__main__":
    write("roles.csv", ["ID","Department","Role","Who","Real problem","Why they come","Why return tomorrow","Opportunity for others","Entry (WhatsApp)","Home page","Permissions","Outcome measured","Status","Evidence"], R)
    write("screens.csv", ["Role","Step","Screen","Where","Buttons → destination","Who may open","Flow","Benefit","Status","Note"], S)
    write("gaps.csv", ["ID","Kind","Department","What","Why it matters","Action"], G)
    write("readiness.csv", ["Department","Approved architecture","Built","Live state","Phone-verified journey","Readiness","Main blocker","Participants available"], D)
    write("pilot.csv", ["Order","Pilot","Reason","Journey proved","Acceptance tests"], P)
    write("tests.csv", ["ID","Participants","Journey","Steps on a real phone","Pass when","Phones"], T)
    ids = {r[0] for r in R}
    bad = [s for s in S if s[0] not in ids]
    assert not bad, bad
    print(len(R), "roles,", len(S), "screens,", len(G), "gaps,", len(D), "departments,", len(T), "tests")
