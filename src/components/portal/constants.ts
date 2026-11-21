/* Reference data used by the portal forms (identical to the original portal.js). */

export const GEO: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    "Andhra Pradesh": "Visakhapatnam|Vijayawada|Guntur|Tirupati|Nellore", "Arunachal Pradesh": "Itanagar|Naharlagun|Pasighat", "Assam": "Guwahati|Silchar|Dibrugarh|Jorhat",
    "Bihar": "Patna|Gaya|Bhagalpur|Muzaffarpur|Darbhanga", "Chhattisgarh": "Raipur|Bhilai|Bilaspur|Korba", "Goa": "Panaji|Margao|Vasco da Gama",
    "Gujarat": "Ahmedabad|Surat|Vadodara|Rajkot|Gandhinagar", "Haryana": "Sonipat|Gurugram|Faridabad|Panipat|Rohtak|Ambala|Karnal|Hisar|Kurukshetra|Yamunanagar",
    "Himachal Pradesh": "Shimla|Dharamshala|Solan|Mandi", "Jharkhand": "Ranchi|Jamshedpur|Dhanbad|Bokaro", "Karnataka": "Bengaluru|Mysuru|Mangaluru|Hubballi|Belagavi",
    "Kerala": "Thiruvananthapuram|Kochi|Kozhikode|Thrissur", "Madhya Pradesh": "Bhopal|Indore|Gwalior|Jabalpur|Ujjain", "Maharashtra": "Mumbai|Pune|Nagpur|Nashik|Thane|Aurangabad",
    "Manipur": "Imphal|Thoubal", "Meghalaya": "Shillong|Tura", "Mizoram": "Aizawl|Lunglei", "Nagaland": "Kohima|Dimapur", "Odisha": "Bhubaneswar|Cuttack|Rourkela|Puri",
    "Punjab": "Ludhiana|Amritsar|Jalandhar|Patiala|Bathinda|Mohali", "Rajasthan": "Jaipur|Jodhpur|Udaipur|Kota|Ajmer|Bikaner", "Sikkim": "Gangtok|Namchi",
    "Tamil Nadu": "Chennai|Coimbatore|Madurai|Tiruchirappalli|Salem", "Telangana": "Hyderabad|Warangal|Nizamabad|Karimnagar", "Tripura": "Agartala|Dharmanagar",
    "Uttar Pradesh": "Lucknow|Kanpur|Noida|Ghaziabad|Agra|Varanasi|Meerut|Prayagraj|Bareilly|Aligarh", "Uttarakhand": "Dehradun|Haridwar|Roorkee|Haldwani",
    "West Bengal": "Kolkata|Howrah|Durgapur|Siliguri|Asansol", "Delhi (NCT)": "New Delhi|North Delhi|South Delhi|East Delhi|West Delhi", "Chandigarh": "Chandigarh",
    "Jammu & Kashmir": "Srinagar|Jammu|Anantnag|Baramulla", "Ladakh": "Leh|Kargil", "Puducherry": "Puducherry|Karaikal", "Andaman & Nicobar Islands": "Port Blair",
    "Dadra & Nagar Haveli and Daman & Diu": "Daman|Silvassa", "Lakshadweep": "Kavaratti",
  }).map(([s, c]) => [s, [...c.split("|"), "Other"]]),
);

export const BOARDS = ["CBSE", "CISCE (ICSE/ISC)", "NIOS", "Board of School Education Haryana (BSEH)", "UP Board (UPMSP)", "Bihar School Examination Board (BSEB)", "Rajasthan Board (RBSE)", "MP Board (MPBSE)",
  "Maharashtra State Board", "Gujarat Board (GSEB)", "Punjab School Education Board (PSEB)", "West Bengal Board (WBBSE/WBCHSE)", "Tamil Nadu State Board", "Karnataka Board (KSEAB)", "Kerala Board",
  "Andhra Pradesh Board", "Telangana Board", "Odisha Board (BSE/CHSE)", "Jharkhand Board (JAC)", "Uttarakhand Board (UBSE)", "Himachal Pradesh Board (HPBOSE)", "J&K Board (JKBOSE)",
  "Assam Board (SEBA/AHSEC)", "Chhattisgarh Board (CGBSE)", "Other"];

export const makeYears = (): string[] => [...Array(31)].map((_, i) => String(new Date().getFullYear() - i));

export const BANKS = ["State Bank of India", "HDFC Bank", "ICICI Bank", "Punjab National Bank", "Axis Bank", "Bank of Baroda", "Kotak Mahindra Bank", "Canara Bank", "Union Bank of India", "Other Bank"];

export const STREAMS = ["Science (PCM)", "Science (PCB)", "Science (PCMB)", "Commerce", "Arts / Humanities", "Vocational", "Other"];
/** Class 10 / 12 status choices (stored as "Passed" | "Appearing"; missing = Passed for older applications). */
export const CLASS_STATUS: [string, string][] = [["Passed", "Passed"], ["Appearing", "Appearing"]];
export const CATEGORIES = ["General", "SC", "ST", "OBC", "EWS", "Other"];
export const GENDERS = ["Male", "Female", "Other"];

export const INFO = ["Read all instructions carefully before filling in the application.",
  "Check the programme-wise eligibility criteria before applying. Eligibility depends on the programme and the applicable University, Government and regulatory rules.",
  "Keep your documents ready (see the list below). Fields marked * are compulsory.",
  "Provide a correct mobile number and email address. All communication will be sent to them.",
  "Admissions are made according to the applicable University, Government and regulatory guidelines.",
  "Candidates applying under any reserved or minority provision must submit the relevant certificate.",
  "The application fee must be paid through the authorised payment process to complete the application.",
  "Any incorrect or false information may lead to cancellation of the application or admission.",
  "I have read and agree to the Terms & Conditions and Privacy Policy."];

/** level: r = required, c = required only if applicable, o = optional */
export type DocLevel = "r" | "c" | "o" | "n"; // n = not required now (class still appearing)
export type DocDef = { key: string; label: string; level: DocLevel; note?: string };
export const DOCS: DocDef[] = [
  { key: "c10", label: "Class 10 Marksheet & Certificate", level: "r", note: "Not needed now if Class 10 is still appearing" },
  { key: "c12", label: "Class 12 Marksheet & Certificate", level: "r", note: "Not needed now if Class 12 is appearing (2027) - upload after results" },
  { key: "aadhaar", label: "Aadhaar Card (or other accepted ID)", level: "r" },
  { key: "photo", label: "Passport-size Photograph", level: "r" },
  { key: "sign", label: "Signature", level: "r" },
  { key: "certificate", label: "Category Certificate", level: "c", note: "Needed only if you apply under a reserved category" },
  { key: "minority", label: "Minority Certificate", level: "o", note: "Only if applying under a minority provision" },
  { key: "grad", label: "Graduation Marksheets & Degree", level: "o", note: "For postgraduate programmes (e.g. MBA)" },
  { key: "tc", label: "Transfer / Migration / Character Certificate", level: "o", note: "If required by the University" },
  { key: "score", label: "Entrance Examination Scorecard", level: "o", note: "Where applicable" },
];

export const BADGE_TEXT: Record<DocLevel, string> = { r: "Required", c: "If applicable", o: "Optional", n: "Not required now" };

export const PAY_TABS: [string, string][] = [["upi", "UPI"], ["card", "Credit / Debit Card"], ["nb", "Net Banking"]];
export const PAY_METHOD: Record<string, string> = { upi: "UPI", card: "Credit / Debit Card", nb: "Net Banking" };

/** UI document key -> application_documents.type used by the API (shared with the server validation). */
export const DOC_TYPE: Record<string, string> = {
  c10: "class10", c12: "class12", aadhaar: "id_proof", photo: "photo", sign: "signature",
  certificate: "category", minority: "minority", grad: "graduation", tc: "transfer", score: "scorecard",
};
