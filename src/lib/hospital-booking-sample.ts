// SAMPLE hospital for the booking feasibility slice (6 Dec 2026). Invented names and timings, not a real hospital.
// A real hospital's departments, consultants and weekly timings replace this, entered by the hospital itself.
import type { Hospital } from "./hospital-booking";

export const SAMPLE_HOSPITAL: Hospital = {
  id: "sample-care",
  name: "Sample Care Hospital (test data)",
  departments: [
    { id: "medicine", name: { en: "General medicine", te: "జనరల్ మెడిసిన్", hi: "जनरल मेडिसिन" } },
    { id: "cardiology", name: { en: "Cardiology", te: "కార్డియాలజీ", hi: "कार्डियोलॉजी" } },
    { id: "ortho", name: { en: "Orthopaedics", te: "ఆర్థోపెడిక్స్", hi: "ऑर्थोपेडिक्स" } },
  ],
  consultants: [
    { id: "c-med-1", name: "Dr Test Consultant A", deptId: "medicine", days: [1, 2, 3, 4, 5, 6], from: "10:00", to: "13:00", slotMinutes: 15 },
    { id: "c-card-1", name: "Dr Test Consultant B", deptId: "cardiology", days: [1, 3, 5], from: "16:00", to: "18:00", slotMinutes: 20 },
    { id: "c-ortho-1", name: "Dr Test Consultant C", deptId: "ortho", days: [2, 4, 6], from: "09:00", to: "11:00", slotMinutes: 30 },
  ],
};
