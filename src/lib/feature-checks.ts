// Owner's feature-by-feature acceptance list. A link is not a claim of working behaviour.
// Tracker baseline: 13 Nov 2026; public UI inspected 14 Nov. No private records here.
export type FeatureCheck = { id: string; role: string; title: string; note: string; status: "needs-test" | "not-built" | "blocked"; links: { href: string; label: string }[] };
export const featureChecks: FeatureCheck[] = [
  {
    "id": "C01",
    "role": "C",
    "title": "Sign in / register pharmacy",
    "note": "Blocked (sign-in emails)",
    "status": "needs-test",
    "links": [
      {
        "href": "/auth",
        "label": "Sign in"
      },
      {
        "href": "/welcome",
        "label": "Set up"
      }
    ]
  },
  {
    "id": "C02",
    "role": "C",
    "title": "Home with big buttons",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/chemist",
        "label": "Chemist home"
      },
      {
        "href": "/simple",
        "label": "Orders & uploads"
      }
    ]
  },
  {
    "id": "C03",
    "role": "C",
    "title": "Add / find my patient",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/patient-register",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C04",
    "role": "C",
    "title": "Find a medicine",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/pharmacy",
        "label": "My workspace"
      }
    ]
  },
  {
    "id": "C05",
    "role": "C",
    "title": "Take stock photos",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/photo-pilot",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C06",
    "role": "C",
    "title": "Read name, batch, expiry, MRP",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/photo-check",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C07",
    "role": "C",
    "title": "Compare weekly stock photos",
    "note": "Not built",
    "status": "not-built",
    "links": []
  },
  {
    "id": "C08",
    "role": "C",
    "title": "Expiry and slow-stock alerts",
    "note": "Partial",
    "status": "needs-test",
    "links": [
      {
        "href": "/stock-review",
        "label": "Review stock"
      },
      {
        "href": "/stock-records",
        "label": "Stock records"
      }
    ]
  },
  {
    "id": "C09",
    "role": "C",
    "title": "Upload purchase bill",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/purchase-invoice",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C10",
    "role": "C",
    "title": "Read and check bill details",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/purchase-invoice",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C11",
    "role": "C",
    "title": "Shortage list from a photo",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/simple",
        "label": "Orders & uploads"
      }
    ]
  },
  {
    "id": "C12",
    "role": "C",
    "title": "Send order to distributor",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/simple",
        "label": "Orders & uploads"
      }
    ]
  },
  {
    "id": "C13",
    "role": "C",
    "title": "See confirmed / not available",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/simple",
        "label": "Orders & uploads"
      }
    ]
  },
  {
    "id": "C14",
    "role": "C",
    "title": "Receive distributor bill and goods",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/orders?task=orders",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C15",
    "role": "C",
    "title": "Purchase history and dues",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/orders?task=dues",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C16",
    "role": "C",
    "title": "Customer reminders",
    "note": "Partial",
    "status": "needs-test",
    "links": [
      {
        "href": "/bulk-reminder",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C17",
    "role": "C",
    "title": "Counter calculator / voice",
    "note": "Partial",
    "status": "needs-test",
    "links": [
      {
        "href": "/chemist",
        "label": "Chemist home"
      }
    ]
  },
  {
    "id": "C18",
    "role": "C",
    "title": "Reports (stock book, stock report)",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/stock-book",
        "label": "Stock book"
      },
      {
        "href": "/stock-report",
        "label": "Stock report"
      }
    ]
  },
  {
    "id": "C19",
    "role": "C",
    "title": "Confirm read stock into records",
    "note": "Exists (Claude's next clip)",
    "status": "needs-test",
    "links": [
      {
        "href": "/photo-check",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "C20",
    "role": "C",
    "title": "Staff: add, roles",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/pharmacy",
        "label": "My workspace"
      }
    ]
  },
  {
    "id": "D01",
    "role": "D",
    "title": "Sign in / register distributor",
    "note": "Blocked (sign-in emails)",
    "status": "needs-test",
    "links": [
      {
        "href": "/auth",
        "label": "Sign in"
      },
      {
        "href": "/welcome",
        "label": "Set up"
      }
    ]
  },
  {
    "id": "D02",
    "role": "D",
    "title": "My code: link a chemist",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/simple",
        "label": "Orders & uploads"
      }
    ]
  },
  {
    "id": "D03",
    "role": "D",
    "title": "See new orders with the paper photo",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/simple",
        "label": "Orders & uploads"
      }
    ]
  },
  {
    "id": "D04",
    "role": "D",
    "title": "Supply / part / not available, confirm",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/simple",
        "label": "Orders & uploads"
      }
    ]
  },
  {
    "id": "D05",
    "role": "D",
    "title": "Upload stock list (Excel/CSV)",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/stock-import",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "D06",
    "role": "D",
    "title": "Choose what chemists see of my stock",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/orders?task=stock",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "D07",
    "role": "D",
    "title": "Set rates and make the bill",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/orders?task=orders",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "D08",
    "role": "D",
    "title": "Upload bill file",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/orders?task=orders",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "D09",
    "role": "D",
    "title": "Record payment; dues per chemist",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/orders?task=dues",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "D10",
    "role": "D",
    "title": "Accept / refuse returns",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/orders?task=returns",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "D11",
    "role": "D",
    "title": "Reports",
    "note": "Exists (file-based only)",
    "status": "needs-test",
    "links": [
      {
        "href": "/business-analytics",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "D12",
    "role": "D",
    "title": "Staff",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/pharmacy",
        "label": "My workspace"
      }
    ]
  },
  {
    "id": "V01",
    "role": "V",
    "title": "Business profile, join code, customers",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/business-app",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "V02",
    "role": "V",
    "title": "Orders and quotes",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/business-app",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "V03",
    "role": "V",
    "title": "Bills, khata, suppliers",
    "note": "Exists (never walked through)",
    "status": "needs-test",
    "links": [
      {
        "href": "/business-app",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "V04",
    "role": "V",
    "title": "GST invoice, purchase bill, GST books",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/gst-invoice",
        "label": "GST invoice"
      },
      {
        "href": "/gst-purchase",
        "label": "GST purchase"
      },
      {
        "href": "/gst-books",
        "label": "GST books"
      }
    ]
  },
  {
    "id": "P01",
    "role": "P",
    "title": "Sign in",
    "note": "Blocked (sign-in emails)",
    "status": "needs-test",
    "links": [
      {
        "href": "/auth",
        "label": "Sign in"
      }
    ]
  },
  {
    "id": "P02",
    "role": "P",
    "title": "Home with big buttons",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/patient",
        "label": "Patient home"
      },
      {
        "href": "/my-health",
        "label": "My health"
      }
    ]
  },
  {
    "id": "P03",
    "role": "P",
    "title": "Join my chemist (code / QR)",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/my-shops",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P04",
    "role": "P",
    "title": "Order medicines from my chemist",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/my-shops",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P05",
    "role": "P",
    "title": "My medicines and refill card",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/my-medicines",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P06",
    "role": "P",
    "title": "Save a prescription / report",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/my-records?task=records",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P07",
    "role": "P",
    "title": "Share a record with my chemist",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/my-records?task=records",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P08",
    "role": "P",
    "title": "Find a doctor",
    "note": "Exists (needs listings)",
    "status": "needs-test",
    "links": [
      {
        "href": "/doctors",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P09",
    "role": "P",
    "title": "Hospitals, labs, emergency numbers",
    "note": "Exists (needs listings)",
    "status": "needs-test",
    "links": [
      {
        "href": "/directory",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P10",
    "role": "P",
    "title": "Health check (vitals, sleep, diet)",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/my-records?task=health",
        "label": "Open feature"
      },
      {
        "href": "/diet-plan",
        "label": "Diet guidance"
      }
    ]
  },
  {
    "id": "P11",
    "role": "P",
    "title": "Refill reminders",
    "note": "Not built",
    "status": "needs-test",
    "links": [
      {
        "href": "/my-records?task=reminders",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "P12",
    "role": "P",
    "title": "Customer Bharose Store: saved links, imports",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/vault",
        "label": "Bharose Store"
      },
      {
        "href": "/vault/saved",
        "label": "Saved items"
      }
    ]
  },
  {
    "id": "R01",
    "role": "R",
    "title": "Sign in / set up clinic",
    "note": "Blocked (sign-in emails)",
    "status": "needs-test",
    "links": [
      {
        "href": "/auth",
        "label": "Sign in"
      },
      {
        "href": "/welcome",
        "label": "Set up"
      }
    ]
  },
  {
    "id": "R02",
    "role": "R",
    "title": "My profile patients can find",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/doctors?edit=doctor",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "R03",
    "role": "R",
    "title": "Announce (camp, timings)",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/announcements",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "R04",
    "role": "R",
    "title": "Patient register",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/patient-register",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "R05",
    "role": "R",
    "title": "Diet plan for a patient",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/diet-plan",
        "label": "Diet guidance"
      }
    ]
  },
  {
    "id": "R06",
    "role": "R",
    "title": "Answer patient questions",
    "note": "Partial",
    "status": "blocked",
    "links": []
  },
  {
    "id": "R07",
    "role": "R",
    "title": "Referrals",
    "note": "Not built",
    "status": "not-built",
    "links": []
  },
  {
    "id": "R08",
    "role": "R",
    "title": "Videos for patients",
    "note": "Exists (no content)",
    "status": "needs-test",
    "links": [
      {
        "href": "/learn",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H01",
    "role": "H",
    "title": "Sign in / set up hospital",
    "note": "Blocked (sign-in emails)",
    "status": "needs-test",
    "links": [
      {
        "href": "/auth",
        "label": "Sign in"
      },
      {
        "href": "/welcome",
        "label": "Set up"
      }
    ]
  },
  {
    "id": "H02",
    "role": "H",
    "title": "Hospital profile",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/doctors?edit=hospital",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H03",
    "role": "H",
    "title": "Departments and staff",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/hospital-desk?tab=departments",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H04",
    "role": "H",
    "title": "OP / emergency token and consultation",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/hospital-desk?tab=op",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H05",
    "role": "H",
    "title": "Lab, radiology, pharmacy worklists",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/hospital-desk?tab=lab",
        "label": "Lab"
      },
      {
        "href": "/hospital-desk?tab=radiology",
        "label": "Radiology"
      },
      {
        "href": "/hospital-desk?tab=pharmacy",
        "label": "Pharmacy"
      }
    ]
  },
  {
    "id": "H06",
    "role": "H",
    "title": "Admit, ward notes, discharge",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/hospital-desk?tab=ip",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H07",
    "role": "H",
    "title": "Follow-up reminders",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/hospital-desk?tab=followups",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H08",
    "role": "H",
    "title": "Announcements",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/announcements",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H09",
    "role": "H",
    "title": "Accounts",
    "note": "Exists (file-based only)",
    "status": "needs-test",
    "links": [
      {
        "href": "/business-analytics",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "H10",
    "role": "H",
    "title": "Videos",
    "note": "Exists (no content)",
    "status": "needs-test",
    "links": [
      {
        "href": "/learn",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "O01",
    "role": "O",
    "title": "Switch between all modules",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/owner",
        "label": "Owner dashboard"
      },
      {
        "href": "/apps",
        "label": "All departments"
      }
    ]
  },
  {
    "id": "O02",
    "role": "O",
    "title": "See all shops and users",
    "note": "Not built",
    "status": "not-built",
    "links": []
  },
  {
    "id": "O03",
    "role": "O",
    "title": "Review photo captures",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/photo-review",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "O04",
    "role": "O",
    "title": "Paid AI reader limits per shop",
    "note": "Exists",
    "status": "needs-test",
    "links": [
      {
        "href": "/photo-review",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "O05",
    "role": "O",
    "title": "Directory: add / verify doctors, hospitals, labs",
    "note": "Exists (no editors assigned)",
    "status": "needs-test",
    "links": [
      {
        "href": "/directory-admin",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "O06",
    "role": "O",
    "title": "Activity / audit view",
    "note": "Not built",
    "status": "not-built",
    "links": []
  },
  {
    "id": "O07",
    "role": "O",
    "title": "Security: fix advisor warnings, leaked-password check, 2-step on accounts",
    "note": "Partial",
    "status": "blocked",
    "links": []
  },
  {
    "id": "O08",
    "role": "O",
    "title": "Backups of the database",
    "note": "Not built",
    "status": "not-built",
    "links": []
  },
  {
    "id": "O09",
    "role": "O",
    "title": "Play Store release",
    "note": "Blocked (signing key)",
    "status": "blocked",
    "links": []
  },
  {
    "id": "O10",
    "role": "O",
    "title": "Own domain and hosting",
    "note": "Prepared",
    "status": "blocked",
    "links": []
  },
  {
    "id": "F01",
    "role": "F",
    "title": "Sign-in codes by email (Brevo, rxfinger.com DNS, Supabase SMTP, code in template)",
    "note": "Blocked on owner",
    "status": "blocked",
    "links": []
  },
  {
    "id": "F02",
    "role": "F",
    "title": "Android app: ML Kit proof on a phone",
    "note": "Built",
    "status": "needs-test",
    "links": [
      {
        "href": "/photo-pilot",
        "label": "Open feature"
      }
    ]
  },
  {
    "id": "F03",
    "role": "F",
    "title": "Android app: resend photos in background",
    "note": "Not built",
    "status": "not-built",
    "links": []
  },
  {
    "id": "F04",
    "role": "F",
    "title": "Android app: order notifications",
    "note": "Not built",
    "status": "not-built",
    "links": []
  },
  {
    "id": "F05",
    "role": "F",
    "title": "Paperclip: RXF-1 recovery, Claude agent on the VPS",
    "note": "Blocked (needs owner's browser)",
    "status": "blocked",
    "links": []
  }
];
