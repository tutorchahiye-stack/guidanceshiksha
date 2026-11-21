// Entrance-exam hub content (/exams, /exams/[slug]). General information only: exam patterns, eligibility
// and dates change every year, so every page tells users to verify on the official site and never lists
// invented dates. Items that are less certain carry a "verify" note.

export type ExamGroup = "Engineering & Architecture" | "Management" | "Law" | "Medical" | "University Admissions" | "Hospitality & Design";

export type ExamEntry = {
  slug: string;
  name: string;
  full: string;
  group: ExamGroup;
  body: string;
  level: string;
  mode: string;
  short: string;
  about: string;
  usedFor: string[];
  eligibility: string[];
  documents: string[];
  pattern: string[];
  website: string;
  /** /colleges query string (without the leading ?) used for "Find colleges" CTAs. */
  collegesQuery: string;
  verify: string[];
  related: string[];
};

const COMMON_DOCS = [
  "Class 10 and Class 12 mark sheets / certificates (or latest result or admit card if appearing)",
  "Recent passport-size photograph and scanned signature as per the notification",
  "Valid photo ID (Aadhaar / passport / voter ID / driving licence, as accepted)",
  "Category certificate where applicable (SC / ST / OBC-NCL / EWS) and disability certificate for PwD candidates",
  "Active mobile number and email address for registration and communication",
];

export const EXAM_GROUPS: ExamGroup[] = ["Engineering & Architecture", "Medical", "Management", "Law", "University Admissions", "Hospitality & Design"];

export const EXAMS_LIST: ExamEntry[] = [
  {
    slug: "jee-main",
    name: "JEE Main",
    full: "Joint Entrance Examination (Main)",
    group: "Engineering & Architecture",
    body: "National Testing Agency (NTA)",
    level: "Undergraduate (B.E. / B.Tech, B.Arch, B.Planning)",
    mode: "Computer-based test",
    short: "National entrance for B.Tech, B.Arch and B.Planning; also the qualifying test for JEE Advanced.",
    about:
      "JEE Main is the national-level entrance examination for engineering and architecture programmes. Paper 1 is for B.E. / B.Tech, Paper 2A for B.Arch and Paper 2B for B.Planning. It is also the first stage for candidates aiming at the IITs through JEE Advanced.",
    usedFor: [
      "B.Tech / B.E. admission to NITs, IIITs and other centrally funded technical institutes through JoSAA / CSAB counselling",
      "B.Tech admission in GGSIPU (IPU) affiliated colleges through the university's counselling (JEE Main score, as notified by the university)",
      "Many private and deemed universities in Delhi-NCR accept JEE Main scores for B.Tech",
      "B.Arch / B.Planning through Papers 2A / 2B in participating institutes",
    ],
    eligibility: [
      "Passed or appearing in Class 12 (or equivalent) with Physics and Mathematics plus one of Chemistry, Biotechnology, Biology or a technical vocational subject, as per the information bulletin",
      "No upper age limit; the number of attempts is limited as per the bulletin",
      "Participating institutions set their own minimum Class 12 marks (commonly 75% for NITs/IIITs, relaxed for reserved categories) - verify in the JoSAA / institute brochure",
    ],
    documents: COMMON_DOCS,
    pattern: [
      "Paper 1 (B.E. / B.Tech): Mathematics, Physics and Chemistry, with multiple-choice and numerical-value questions",
      "Paper 2A (B.Arch): Mathematics, Aptitude Test and Drawing Test; Paper 2B (B.Planning): Mathematics, Aptitude and Planning-based questions",
      "Marking scheme, number of questions and negative marking are defined in the NTA information bulletin for the year",
      "Conducted in more than one session in a year; the best score may be considered - verify on the official site",
    ],
    website: "https://jeemain.nta.nic.in",
    collegesQuery: "dept=engineering-and-technology&course=B.Tech",
    verify: ["Number of sessions, exact marking scheme and attempt limits change year to year."],
    related: ["nata", "uceed", "ipu-cet"],
  },
  {
    slug: "cuet-ug",
    name: "CUET (UG)",
    full: "Common University Entrance Test (Undergraduate)",
    group: "University Admissions",
    body: "National Testing Agency (NTA)",
    level: "Undergraduate",
    mode: "Computer-based test",
    short: "Common entrance for UG admission to central universities and many other participating universities.",
    about:
      "CUET (UG) provides a single window for admission to undergraduate programmes in central universities and other participating state, deemed and private universities. Candidates choose language, domain-specific subjects and the General Test as required by the programmes they want.",
    usedFor: [
      "B.A., B.Sc., B.Com and other UG programmes in central universities such as the University of Delhi, JNU (UG), Jamia Millia Islamia and others",
      "UG programmes in participating state, deemed and private universities (list published by NTA)",
      "Some Delhi-NCR private universities accept CUET scores for BBA, BCA, B.Com and BA programmes - verify with the university",
    ],
    eligibility: [
      "Passed or appearing in Class 12 (or equivalent)",
      "No age limit prescribed by NTA; each university lists its own eligibility, required subjects and minimum marks",
      "Candidates must choose test subjects that match the programme eligibility of the universities they are applying to",
    ],
    documents: COMMON_DOCS,
    pattern: [
      "Sections: languages, domain-specific subjects and the General Test",
      "Multiple-choice questions; the number of subjects a candidate may choose, duration and negative marking are set in the NTA bulletin",
      "Each university uses the subject combination and weightage that it notifies",
    ],
    website: "https://cuet.nta.nic.in",
    collegesQuery: "dept=commerce-and-arts",
    verify: ["Subject limits, duration and the list of participating universities change each year."],
    related: ["cuet-pg", "ipu-cet"],
  },
  {
    slug: "cuet-pg",
    name: "CUET (PG)",
    full: "Common University Entrance Test (Postgraduate)",
    group: "University Admissions",
    body: "National Testing Agency (NTA)",
    level: "Postgraduate",
    mode: "Computer-based test",
    short: "Common entrance for postgraduate admissions to central and participating universities.",
    about:
      "CUET (PG) is used by central universities and other participating institutions for admission to postgraduate programmes such as M.A., M.Sc., M.Com and others. Candidates appear for the subject papers relevant to their chosen programmes.",
    usedFor: [
      "M.A. / M.Sc. / M.Com and other PG programmes in participating central, state and private universities",
      "PG admissions are made by each university using the CUET (PG) score and its own criteria",
    ],
    eligibility: [
      "Bachelor's degree (or final-year appearing) as required by the programme and university",
      "Subject and minimum-marks requirements are decided by the admitting university",
    ],
    documents: [
      "Graduation mark sheets / provisional certificate (or latest semester results)",
      "Class 10 and Class 12 certificates as required for date of birth and eligibility",
      "Recent photograph, signature and valid photo ID",
      "Category / disability certificates where applicable",
      "Active mobile number and email address",
    ],
    pattern: [
      "Subject-wise papers in computer-based mode; most papers are multiple-choice",
      "Paper code, number of questions, duration and marking scheme are in the NTA bulletin",
    ],
    website: "https://pgcuet.samarth.ac.in",
    collegesQuery: "level=pg",
    verify: ["Registration is on the Samarth portal; confirm the current portal address on the NTA site."],
    related: ["cuet-ug"],
  },
  {
    slug: "ipu-cet",
    name: "IPU CET",
    full: "GGSIPU Common Entrance Test",
    group: "University Admissions",
    body: "Guru Gobind Singh Indraprastha University (GGSIPU), Delhi",
    level: "Undergraduate and some postgraduate programmes",
    mode: "As notified by the university (verify)",
    short: "GGSIPU's entrance tests for programmes such as BBA, BCA, B.Ed, BJMC, LL.B and others.",
    about:
      "Admissions to many programmes of Guru Gobind Singh Indraprastha University and its affiliated colleges (including private colleges in Delhi) are made through the university's own Common Entrance Test and counselling process. Which programmes use IPU CET, and which use national scores such as JEE Main (B.Tech) or CAT / MAT / CMAT (MBA), is decided by the university each year.",
    usedFor: [
      "Programmes such as BBA, BCA, B.Ed, BA (Journalism & Mass Communication), LL.B and several others in GGSIPU and its affiliated colleges",
      "B.Tech in IPU colleges is normally based on JEE Main; MBA normally on CAT / MAT / CMAT and similar scores - verify in the IPU admission brochure",
      "Seat allotment is through the university's online counselling; affiliated private colleges admit through it",
    ],
    eligibility: [
      "Programme-specific: Class 12 (any stream or specified subjects) for UG programmes; a bachelor's degree for B.Ed, LL.B (3 years) and PG programmes",
      "Minimum marks and subject requirements are published in the university's admission brochure",
      "Domicile (Delhi / outside Delhi) categories apply to seat allocation",
    ],
    documents: COMMON_DOCS.concat(["Domicile / residence proof where applicable for Delhi-quota seats"]),
    pattern: [
      "Pattern varies by programme (typically multiple-choice papers covering English, quantitative aptitude / mathematics, reasoning and general awareness)",
      "Refer to the programme-wise information brochure for the exact subjects, marks and negative marking",
    ],
    website: "https://ipu.admissions.nic.in",
    collegesQuery: "group=ipu",
    verify: [
      "Which programmes use IPU CET versus national scores changes by year.",
      "Confirm the exam mode, portal address and brochure on the university site (www.ipu.ac.in).",
    ],
    related: ["jee-main", "cat", "mat-cmat", "clat"],
  },
  {
    slug: "neet-ug",
    name: "NEET (UG)",
    full: "National Eligibility cum Entrance Test (Undergraduate)",
    group: "Medical",
    body: "National Testing Agency (NTA)",
    level: "Undergraduate (MBBS, BDS, AYUSH and related)",
    mode: "Pen-and-paper (OMR) test",
    short: "The single national entrance for MBBS, BDS and AYUSH courses, also used for several allied programmes.",
    about:
      "NEET (UG) is the only entrance test for admission to MBBS, BDS, BAMS, BHMS, BUMS and other medical-stream undergraduate courses across India, in government and private institutions, followed by MCC and state counselling.",
    usedFor: [
      "MBBS and BDS seats in government and private medical / dental colleges (all-India and state quotas)",
      "AYUSH courses (BAMS, BUMS, BHMS, BSMS) through AYUSH counselling",
      "B.Sc Nursing and some allied health programmes in many states and institutions - verify current rules",
      "B.Pharm and many other allied courses do not require NEET in most cases; check with the institution",
    ],
    eligibility: [
      "Minimum age 17 years on the date specified in the bulletin; Class 12 with Physics, Chemistry, Biology / Biotechnology and English",
      "Minimum marks in Class 12 PCB as notified (commonly 50% for General and 40% for reserved categories)",
      "Eligibility for each seat also follows state / institution rules and domicile",
    ],
    documents: COMMON_DOCS.concat(["Domicile certificate where required for state quota counselling"]),
    pattern: [
      "Subjects: Physics, Chemistry and Biology (Botany and Zoology)",
      "Objective questions with negative marking; total marks, number of questions and duration are given in the NTA bulletin",
    ],
    website: "https://neet.nta.nic.in",
    collegesQuery: "dept=medical-and-allied-sciences",
    verify: ["Whether B.Sc Nursing and other allied courses require NEET differs by state and year."],
    related: ["cuet-ug"],
  },
  {
    slug: "clat",
    name: "CLAT",
    full: "Common Law Admission Test",
    group: "Law",
    body: "Consortium of National Law Universities",
    level: "UG (five-year integrated LL.B) and PG (LL.M)",
    mode: "Computer-based / offline as notified (verify)",
    short: "Entrance for National Law Universities and many other law schools.",
    about:
      "CLAT is the entrance test for admission to the five-year integrated LL.B programmes and the LL.M of the participating National Law Universities. Many other law schools also accept CLAT scores.",
    usedFor: [
      "Five-year integrated LL.B (BA LL.B, BBA LL.B and similar) in National Law Universities",
      "LL.M admissions in National Law Universities (CLAT PG)",
      "Many private law colleges and universities accept CLAT scores",
    ],
    eligibility: [
      "UG: Class 12 (or equivalent) with the minimum marks specified in the CLAT notification; no upper age limit",
      "PG: LL.B / equivalent law degree with the minimum marks specified in the notification",
    ],
    documents: COMMON_DOCS,
    pattern: [
      "UG: passage-based multiple-choice questions on English Language, Current Affairs including General Knowledge, Legal Reasoning, Logical Reasoning and Quantitative Techniques",
      "Negative marking applies; number of questions and duration are given in the official notification",
      "PG: questions on law subjects as per the consortium's pattern",
    ],
    website: "https://consortiumofnlus.ac.in",
    collegesQuery: "dept=law",
    verify: ["Confirm the current pattern, duration and mode on the consortium's website."],
    related: ["lsat-india", "ipu-cet"],
  },
  {
    slug: "lsat-india",
    name: "LSAT-India",
    full: "Law School Admission Test - India",
    group: "Law",
    body: "Law School Admission Council (LSAC), Global",
    level: "UG and PG law programmes at participating law schools",
    mode: "Online remote-proctored / test-centre (verify)",
    short: "Aptitude test accepted by several private law schools for LL.B programmes.",
    about:
      "LSAT-India measures reasoning and reading skills rather than legal knowledge. It is accepted by a number of private law schools in India for their law programmes.",
    usedFor: ["Admission to law programmes at participating private law schools; the list is published by the test body each year"],
    eligibility: [
      "Set by each participating law school (typically Class 12 for five-year programmes, a bachelor's degree for the three-year LL.B)",
    ],
    documents: COMMON_DOCS,
    pattern: [
      "Multiple-choice sections on Analytical Reasoning, Logical Reasoning and Reading Comprehension",
      "No questions on legal knowledge; duration and number of questions are given by the test body",
    ],
    website: "https://www.discoverlaw.in",
    collegesQuery: "dept=law",
    verify: ["Confirm that LSAT-India is offered this year and the current website on the LSAC India pages."],
    related: ["clat"],
  },
  {
    slug: "cat",
    name: "CAT",
    full: "Common Admission Test",
    group: "Management",
    body: "Indian Institutes of Management (IIMs, rotating convenor)",
    level: "Postgraduate (MBA / PGDM)",
    mode: "Computer-based test",
    short: "Leading national test for MBA / PGDM admissions at IIMs and many other business schools.",
    about:
      "CAT is conducted by one of the IIMs on a rotating basis and is accepted by IIMs and a large number of other management institutes. The score is followed by group discussion / written ability test and personal interview rounds at the institutions.",
    usedFor: [
      "MBA / PGDM at IIMs and many other business schools",
      "Some universities and colleges in Delhi-NCR (including some IPU affiliated colleges) accept CAT scores for MBA - verify with the college",
    ],
    eligibility: [
      "Bachelor's degree with the minimum aggregate specified in the CAT notification (lower for reserved categories); final-year students may apply",
      "No age limit; each institute may set additional criteria",
    ],
    documents: [
      "Graduation mark sheets / certificate (or latest semester results if appearing)",
      "Class 10 and Class 12 certificates",
      "Category certificate where applicable, photo, signature and valid ID",
    ],
    pattern: [
      "Sections: Verbal Ability and Reading Comprehension, Data Interpretation and Logical Reasoning, Quantitative Ability",
      "Questions include multiple-choice and typed-in answers; negative marking applies to multiple-choice questions",
      "Section-wise time limits apply; exact numbers are in the CAT bulletin",
    ],
    website: "https://iimcat.ac.in",
    collegesQuery: "dept=management&course=MBA",
    verify: ["Section time limits and number of questions can change; read the bulletin."],
    related: ["mat-cmat", "cuet-pg"],
  },
  {
    slug: "mat-cmat",
    name: "MAT / CMAT",
    full: "Management Aptitude Test and Common Management Admission Test",
    group: "Management",
    body: "MAT: All India Management Association (AIMA); CMAT: National Testing Agency (NTA)",
    level: "Postgraduate (MBA / PGDM)",
    mode: "Computer-based (MAT may also offer other modes - verify)",
    short: "Two widely accepted management entrance tests for MBA / PGDM at many private and affiliated colleges.",
    about:
      "MAT (by AIMA) and CMAT (by NTA) are accepted by many management institutes across India, including a good number of colleges in Delhi-NCR, for MBA and PGDM admissions.",
    usedFor: [
      "MBA / PGDM admissions in many private B-schools and university departments",
      "Accepted by several IPU affiliated colleges for MBA - verify with the college / GGSIPU brochure",
    ],
    eligibility: [
      "Bachelor's degree in any discipline (final-year students can apply) with the minimum marks specified by the test body and institute",
      "No age limit in general; institutes may add their own criteria",
    ],
    documents: [
      "Graduation mark sheets or certificate (or provisional / latest results if appearing)",
      "Class 10 and Class 12 certificates",
      "Photo, signature, valid photo ID and category certificate if applicable",
    ],
    pattern: [
      "MAT: sections such as Language Comprehension, Intelligent Reasoning, Data Analysis and Sufficiency, Mathematical Skills and Indian and Global Environment",
      "CMAT: sections on Quantitative Techniques and Data Interpretation, Logical Reasoning, Language Comprehension and General Awareness (the pattern has been revised in recent years)",
      "Negative marking and number of questions differ between the two tests; refer to the respective bulletins",
    ],
    website: "https://cmat.nta.nic.in",
    collegesQuery: "dept=management&course=MBA",
    verify: [
      "MAT website: mat.aima.in. Pattern and number of test windows per year change; verify on both official sites.",
    ],
    related: ["cat", "ipu-cet"],
  },
  {
    slug: "nata",
    name: "NATA",
    full: "National Aptitude Test in Architecture",
    group: "Engineering & Architecture",
    body: "Council of Architecture (CoA)",
    level: "Undergraduate (B.Arch)",
    mode: "Drawing test (offline) and aptitude test (online) - verify",
    short: "Aptitude test for admission to the five-year B.Arch programme.",
    about:
      "NATA assesses drawing and observation skills, aesthetic sensitivity and critical thinking for admission to the five-year Bachelor of Architecture. B.Arch admission can also be through JEE Main Paper 2A, depending on the institution.",
    usedFor: [
      "B.Arch admission in colleges and universities that accept NATA scores, including many private institutions in Delhi-NCR",
      "State and institution counselling for architecture seats",
    ],
    eligibility: [
      "Class 12 with Physics, Chemistry and Mathematics with the minimum aggregate prescribed by the Council of Architecture, or the equivalent diploma route",
      "Check the current NATA brochure for attempts allowed and score validity",
    ],
    documents: COMMON_DOCS,
    pattern: [
      "A drawing test and an aptitude test with multiple-choice and other question types",
      "Marks, duration, number of attempts and score validity are specified in the NATA brochure",
    ],
    website: "https://www.nata.in",
    collegesQuery: "dept=design-and-architecture&course=B.Arch",
    verify: ["Number of attempts, test dates and format change; confirm in the current brochure."],
    related: ["jee-main", "uceed"],
  },
  {
    slug: "uceed",
    name: "UCEED",
    full: "Undergraduate Common Entrance Examination for Design",
    group: "Hospitality & Design",
    body: "Indian Institute of Technology Bombay (IDC School of Design) on behalf of participating institutes",
    level: "Undergraduate (B.Des)",
    mode: "Computer-based (Part A) and drawing (Part B) - verify",
    short: "Entrance for B.Des at the IITs and a few other participating institutes.",
    about:
      "UCEED is the entrance test for Bachelor of Design programmes at IIT Bombay, IIT Delhi, IIT Guwahati, IIT Hyderabad and IIITDM Jabalpur, among other participating institutes. Many other design colleges use their own tests (for example NID DAT, NIFT, university design tests).",
    usedFor: ["B.Des at participating IITs and institutes", "Some private design colleges also accept UCEED scores"],
    eligibility: [
      "Class 12 (any stream) passed or appearing, within the age limit and attempt limits given in the brochure",
    ],
    documents: COMMON_DOCS,
    pattern: [
      "Part A: computer-based questions testing visualisation, observation, analytical and logical reasoning, language and design aptitude",
      "Part B: drawing / design aptitude test",
      "Duration and marking scheme are specified in the brochure",
    ],
    website: "https://www.uceed.iitb.ac.in",
    collegesQuery: "dept=design-and-architecture&course=B.Des",
    verify: ["Age limit, test format and participating institutes change; read the brochure."],
    related: ["nata"],
  },
  {
    slug: "nchm-jee",
    name: "NCHM JEE",
    full: "National Council for Hotel Management Joint Entrance Examination",
    group: "Hospitality & Design",
    body: "National Testing Agency (NTA) for NCHMCT",
    level: "Undergraduate (B.Sc Hospitality & Hotel Administration)",
    mode: "Computer-based test",
    short: "Entrance for B.Sc in Hospitality and Hotel Administration at NCHMCT-affiliated institutes.",
    about:
      "NCHM JEE is the entrance examination for the three-year B.Sc Hospitality and Hotel Administration programme offered by the Institutes of Hotel Management and other institutions affiliated to the National Council for Hotel Management and Catering Technology.",
    usedFor: ["B.Sc Hospitality & Hotel Administration at IHMs and other NCHMCT-affiliated institutes (counselling through the NCHM process)"],
    eligibility: [
      "Class 12 (or equivalent) with English as a subject, within the age limit given in the information bulletin",
      "Other minimum-marks conditions are specified in the bulletin",
    ],
    documents: COMMON_DOCS,
    pattern: [
      "Multiple-choice sections on numerical ability, reasoning, general knowledge and current affairs, English language and aptitude for the service sector",
      "Negative marking applies; number of questions and duration are in the NTA bulletin",
    ],
    website: "https://nchmjee.nta.nic.in",
    collegesQuery: "dept=hospitality-and-tourism",
    verify: ["Age limit and pattern change; confirm in the NTA information bulletin."],
    related: ["cuet-ug"],
  },
];

export function getExam(slug: string) {
  return EXAMS_LIST.find((e) => e.slug === slug);
}
