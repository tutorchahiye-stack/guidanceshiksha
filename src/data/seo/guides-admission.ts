import type { Guide } from "./guide-types";

const REVIEWED = "2026-11-21";
const PUBLISHED = "2026-11-21";

export const ADMISSION_GUIDES: Guide[] = [
  {
    slug: "ipu-admission-process-2027",
    title: "IPU Admission Process 2027: Step-by-Step Guide for Students",
    short: "IPU Admission Process 2027",
    description: "A step-by-step explanation of how admission to GGSIPU (IPU) affiliated colleges works: eligibility, entrance scores, registration, counselling, seat allotment and reporting.",
    category: "Admissions", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance"],
    body: [
      { p: [
        "Guru Gobind Singh Indraprastha University (GGSIPU), usually called IPU, is a state university of Delhi. Hundreds of students each year seek admission to its own schools and to the many colleges affiliated to it. This guide explains the process in plain language so that you know what happens and in what order. Dates, fees and seat numbers change every year, so treat this page as a map and the university's official notice as the final word.",
        "You can browse the colleges we list in our [IPU-affiliated colleges directory](/colleges?group=ipu), and read the latest official updates on the [notices page](/notices).",
      ] },
      { h: "Step 1: Understand the structure", p: [
        "GGSIPU does not admit students college by college. Admission to the programmes of its affiliated colleges is centralised: you register with the university, your merit is calculated from an entrance score or other criteria, and seats are allotted through counselling. You then report to the allotted college to confirm admission.",
        "Seats are generally divided between candidates from the Delhi region and candidates from outside Delhi, with reservations as per the applicable rules. The exact split and the categories change by programme and year, so read the current information bulletin.",
      ] },
      { h: "Step 2: Check eligibility for your course", p: [
        "Eligibility depends on the programme. As a general guide:",
      ], list: [
        "B.Tech: Class 12 with Physics and Mathematics and one more science or technical subject, with a minimum aggregate set by the university.",
        "BBA, BCA, BJMC and similar undergraduate courses: Class 12 in the stream and subjects specified for each course, with a minimum aggregate.",
        "Law (BA LLB, BBA LLB): Class 12 for integrated courses and graduation for the three-year LLB, as per Bar Council of India rules.",
        "MBA, MCA and other postgraduate courses: a bachelor's degree with the minimum marks prescribed.",
      ] },
      { p: ["Read the programme-specific criteria in the official bulletin. Our course pages, such as [B.Tech](/colleges/course/btech), [BBA](/colleges/course/bba), [BCA](/colleges/course/bca) and [MBA](/colleges/course/mba), summarise the usual requirements."] },
      { h: "Step 3: Appear for the right entrance exam", p: [
        "The entrance route differs by programme. B.Tech admission has historically been based on the JEE Main rank. Many other programmes, such as BBA, BCA, law, BJMC and B.Ed, have used the university's own entrance test, the [IPU CET](/exams/ipu-cet). The university can also notify additional routes. For example, it has issued a notification about CUET scores for B.Tech, which we summarised in [GGSIPU and CUET for B.Tech](/news/ggsipu-cuet-for-btech-what-students-should-know).",
        "Because the accepted exam can change from year to year, confirm it from the university's current notice before you start preparing. Our comparison, [IPU CET vs JEE Main vs CUET](/guides/ipu-cet-vs-jee-main-vs-cuet), explains how the three exams differ.",
      ] },
      { h: "Step 4: Register on the official portal", p: [
        "Registration for counselling is done online on the university's official admission portal, which you can reach from the GGSIPU website. You will normally need to create a login, fill in personal and academic details, upload photographs, signature and documents, choose your category and pay the registration fee online.",
        "Use only the official website. The university does not sell seats through agents, and no consultant can promise a particular college. Be careful with websites that look similar to the official one.",
      ] },
      { h: "Step 5: Merit list and choice filling", p: [
        "After the registration window closes, the university publishes a merit list or rank list based on the entrance score or other notified criteria. Candidates then choose programmes and colleges in order of preference, which is called choice filling. This is the most important stage: seats are allotted strictly by your rank and the order of your choices.",
      ], list: [
        "Shortlist more options than you think you need, and arrange them in the order you truly prefer.",
        "Do not list a college you would refuse to join, because an allotment against your choice may lock you into it for that round.",
        "Check the fee and hostel or commute implications of each choice before locking.",
      ] },
      { h: "Step 6: Seat allotment and reporting", p: [
        "Seat allotment results are published online. If you accept the seat, you must pay the seat acceptance or admission fee within the stated time and report to the allotted college for document verification. Missing the deadline can cancel the allotment.",
        "Carry original documents with photocopies. Our [documents checklist](/guides/documents-required-for-ipu-admission) lists what is usually asked for.",
      ] },
      { h: "Step 7: Further rounds", p: [
        "Counselling runs over several rounds. Students who are not satisfied may be given a chance to upgrade, and vacant seats are re-offered in later rounds. The rules on upgrading, withdrawal and refunds are in the bulletin, so read them before you pay. A detailed walkthrough is in our guide to the [IPU counselling process](/guides/ipu-counselling-process-explained).",
      ] },
      { h: "Common mistakes to avoid", list: [
        "Relying on cut-offs from social media instead of official counselling data.",
        "Paying fees to an unofficial link or a person claiming to guarantee a seat.",
        "Not checking whether a college's programme is approved by the relevant regulator (AICTE, BCI, PCI, NCTE).",
        "Uploading blurry or mismatched documents that delay verification.",
        "Ignoring the college's own fee for hostel, exam and other charges.",
      ] },
      { h: "How we can help", p: [
        "We are an admission guidance service, not the university. If you would like help understanding the steps, comparing colleges or preparing documents, you can [talk to a counsellor](/contact). We cannot allot seats or guarantee admission; allotment is decided by the university's merit and counselling process.",
      ] },
    ],
    faqs: [
      { q: "Is IPU admission based on entrance exams only?", a: "For most programmes the merit comes from an entrance score such as JEE Main or the IPU CET. Some programmes may use other criteria, so follow the current information bulletin." },
      { q: "Can I apply to IPU colleges directly?", a: "Admission to the seats governed by the university is through the centralised counselling. Some colleges also have management-quota seats with their own process; ask the college for its written admission policy." },
      { q: "When does registration start?", a: "The schedule changes every year. Check the official GGSIPU notices or our [notices page](/notices) for the current dates." },
      { q: "Is there any minimum percentage in Class 12?", a: "Yes, for most programmes the university prescribes a minimum aggregate in the qualifying exam, which can be lower for reserved categories. Check the bulletin for your course." },
    ],
    related: [
      { label: "IPU counselling process explained", href: "/guides/ipu-counselling-process-explained" },
      { label: "Documents required for IPU admission", href: "/guides/documents-required-for-ipu-admission" },
      { label: "IPU CET exam page", href: "/exams/ipu-cet" },
      { label: "Browse colleges", href: "/colleges" },
    ],
  },
  {
    slug: "ipu-cet-vs-jee-main-vs-cuet",
    title: "IPU CET vs JEE Main vs CUET: Which Exam Should You Focus On?",
    short: "IPU CET vs JEE Main vs CUET",
    description: "How IPU CET, JEE Main and CUET (UG) differ, which courses each is used for in Delhi-NCR, and how to decide which exam to prepare for.",
    category: "Admissions", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance", "jee", "cuet"],
    body: [
      { p: [
        "Students applying to colleges in Delhi-NCR often hear three names: IPU CET, JEE Main and CUET. They are not interchangeable. Each is conducted by a different body, covers a different set of courses and is accepted by a different set of institutions. This guide compares them so you can decide where to put your effort. Always verify the current year's acceptance rules on the official notice, because they are revised often.",
      ] },
      { h: "The three exams at a glance", list: [
        "JEE Main: a national engineering entrance conducted by the National Testing Agency (NTA). It is the main route to B.Tech and B.Arch at NITs, IIITs and many state and private institutions.",
        "CUET (UG): the Common University Entrance Test, also conducted by NTA, used by central and many other universities for undergraduate programmes in arts, science, commerce and more.",
        "IPU CET: the entrance test run by GGSIPU for several of its own programmes such as BBA, BCA, law, BJMC and others. It is a university-level exam, not a national one.",
      ] },
      { p: ["You can read the details of each on our pages for [JEE Main](/exams/jee-main), [CUET (UG)](/exams/cuet-ug) and [IPU CET](/exams/ipu-cet)."] },
      { h: "Which exam is used for which course?", p: [
        "This is a general picture. Programme-wise rules are in the official bulletins.",
      ], list: [
        "B.Tech at IPU-affiliated colleges: historically the JEE Main rank, with the university able to notify additional routes such as CUET.",
        "B.Tech at private and deemed universities: JEE Main score, the university's own test or Class 12 marks.",
        "BBA, BCA, BJMC and law at IPU-affiliated colleges: usually the IPU CET.",
        "BA, B.Com, B.Sc and similar degrees at central universities: CUET (UG).",
        "MBA: CAT, MAT, CMAT or similar management tests, and the university's own tests in some cases.",
      ] },
      { h: "Syllabus and pattern: what is similar and what is different", p: [
        "JEE Main tests Physics, Chemistry and Mathematics at the Class 11 and 12 level and is known for problem-solving depth. CUET tests language, domain subjects chosen by the student and a general test, based on the NCERT Class 12 syllabus. The IPU CET is generally an objective test whose sections depend on the programme.",
        "The patterns, number of questions, marking scheme and duration are revised periodically, so rely on the latest information bulletin of each exam rather than older coaching material.",
      ] },
      { h: "How to decide: a simple framework", list: [
        "Start from the course you want, not from the exam. Decide whether you want engineering, management, computer applications, law or something else.",
        "List the colleges you would join and check on each college's admission page which scores they accept.",
        "If you want engineering, JEE Main is the safest base because it is accepted widely. Keep Class 12 marks strong in case a college uses them.",
        "If you want BBA, BCA, law or media at IPU-affiliated colleges, plan for the IPU CET and also check CUET, since some institutions accept it.",
        "If you want a degree at a central university, plan for CUET with the domain subjects that match your target course.",
      ] },
      { h: "Can you prepare for more than one?", p: [
        "Yes, and many students do. Class 12 preparation overlaps between JEE Main and CUET in subjects such as Mathematics and Physics. The IPU CET has its own pattern, so spend a few weeks practising on previous papers. Plan your calendar so that registration dates for all three do not clash, and keep a fallback of private-university admission tests.",
      ] },
      { h: "Mistakes students make", list: [
        "Choosing an exam because a friend is writing it, not because it fits the target course.",
        "Missing the registration window of a smaller exam because attention is on a bigger one.",
        "Using outdated patterns from last year's coaching material.",
        "Assuming a high score in one exam is accepted everywhere.",
      ] },
      { p: ["Not sure? Read our [IPU admission process](/guides/ipu-admission-process-2027) walkthrough and then [talk to a counsellor](/contact). We will help you map your course, exam and college shortlist."] },
    ],
    faqs: [
      { q: "Is JEE Main compulsory for B.Tech in Delhi-NCR?", a: "Not for every college, but it is the widest-accepted route and is used for IPU counselling in most years. Private universities may use their own tests." },
      { q: "Is CUET accepted for B.Tech?", a: "Some institutions have notified CUET scores for B.Tech. Check the current notice of the university; see [GGSIPU and CUET for B.Tech](/news/ggsipu-cuet-for-btech-what-students-should-know)." },
      { q: "Is IPU CET easier than CUET?", a: "They are different exams with different patterns and difficulty. Compare previous papers rather than relying on opinions." },
      { q: "Can I get into IPU colleges without IPU CET?", a: "For programmes where JEE Main or another score is accepted, yes. For programmes that use the IPU CET, you need it." },
    ],
    related: [
      { label: "JEE Main", href: "/exams/jee-main" },
      { label: "CUET (UG)", href: "/exams/cuet-ug" },
      { label: "IPU CET", href: "/exams/ipu-cet" },
      { label: "Best courses after 12th", href: "/guides/best-courses-after-12th" },
    ],
  },
  {
    slug: "how-to-choose-btech-college-delhi-ncr",
    title: "How to Choose a B.Tech College in Delhi-NCR: A Practical Guide",
    short: "How to choose a B.Tech college in Delhi-NCR",
    description: "A practical, verifiable checklist for choosing a B.Tech college in Delhi-NCR: approvals, affiliation, admission route, fees, faculty, labs and commute.",
    category: "Colleges", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance", "jee"],
    body: [
      { p: [
        "Delhi-NCR has a large number of engineering colleges: IPU-affiliated colleges, private universities in Noida, Greater Noida, Ghaziabad, Gurugram and Faridabad, and deemed universities. Brand names and advertisements make comparison hard. This guide gives you a checklist you can verify yourself from official sources. For a shorter version, see our post on [how to choose a college in Delhi-NCR](/news/how-to-choose-a-college-in-delhi-ncr).",
      ] },
      { h: "1. Check the approval and affiliation first", p: [
        "A B.Tech programme should be approved by the All India Council for Technical Education (AICTE) where applicable. Then confirm who awards the degree. An IPU-affiliated college awards a GGSIPU degree; a private university awards its own degree under the state Act that created it. Ask for the document that proves each claim, and compare it with the university and regulator websites.",
      ] },
      { h: "2. Understand how you will be admitted", p: [
        "Find out whether the college takes students through GGSIPU counselling, JEE Main, its own test or Class 12 marks. This decides which exam to prepare for and which documents you need. See [how IPU admission works](/guides/ipu-admission-process-2027) and the [B.Tech colleges list](/colleges/course/btech).",
      ] },
      { h: "3. Compare branches, not only colleges", p: [
        "The same college can be strong in one branch and weak in another. Compare the branch syllabus, the number of laboratories, the specialisations on offer and whether the electives you want are actually taught. Our pages for [CSE](/colleges/course/btech-cse), [AI and data science](/colleges/course/btech-ai-data-science), [ECE](/colleges/course/btech-ece), [Mechanical](/colleges/course/btech-mechanical) and [Civil](/colleges/course/btech-civil) list colleges branch by branch.",
      ] },
      { h: "4. Ask for the complete fee, in writing", p: [
        "Request the fee for every year of the programme, including tuition, exam, development, hostel, transport and caution money, along with the refund policy. Approximate fees on our college pages come from official sources, but they may be out of date. Our guide to [comparing fee structures](/guides/fee-structure-explained-how-to-compare-colleges) shows how to build a fair comparison.",
      ] },
      { h: "5. Look at faculty and laboratories", list: [
        "How many permanent faculty teach your branch, and what are their qualifications?",
        "Which laboratories exist for your branch and what equipment do they have?",
        "Is there a working library, a computing lab and project space?",
        "Visit the campus on a working day and ask to see the labs, not only the reception.",
      ] },
      { h: "6. Treat placement claims carefully", p: [
        "Placement information is often presented as a single highest package. Instead, ask for year-wise lists with the number of students who registered, the number placed, the median salary and the names of companies. If a college refuses to share this, treat the claim as unverified. We do not publish placement numbers on this site because we cannot verify them for every college.",
      ] },
      { h: "7. Consider location, commute and hostel", p: [
        "A daily commute of two to three hours is tiring over four years. Check the nearest Metro or bus connection, hostel availability, hostel fees and safety arrangements. Our [colleges by city pages](/colleges/city/noida) help you compare colleges in the same area.",
      ] },
      { h: "8. Talk to current students and alumni", p: [
        "Ask two or three current students from your target branch about teaching quality, attendance rules, internship support and how responsive the administration is. Their answers are often more useful than a brochure.",
      ] },
      { h: "A simple scoring method", p: [
        "Make a table with your top five colleges in rows and these factors in columns: approval and affiliation, admission route, total fee, branch syllabus, labs, commute, student feedback. Give each a score from 1 to 5 using facts you collected. Do not weight a factor you could not verify.",
      ] },
      { p: ["If you want a second opinion, you can [enquire here](/contact) and we will help you build the comparison from official sources. We guide; we do not guarantee admission or placement."] },
    ],
    faqs: [
      { q: "Are IPU colleges better than private universities?", a: "Not automatically. IPU-affiliated colleges follow a common university process and syllabus; private universities set their own. Compare the actual college and branch. See [IPU colleges vs private colleges](/guides/delhi-ncr-private-colleges-vs-ipu-colleges)." },
      { q: "Which B.Tech branch has the best scope?", a: "No branch is best for everyone. Computer science has the most openings, but core branches remain relevant. Choose the one that fits your aptitude and where the college is strongest." },
      { q: "How many colleges should I shortlist?", a: "Five to eight, in different fee ranges and locations, so that you have good options in every counselling round." },
    ],
    related: [
      { label: "B.Tech colleges in Delhi-NCR", href: "/colleges/course/btech" },
      { label: "Fee structure explained", href: "/guides/fee-structure-explained-how-to-compare-colleges" },
      { label: "IPU admission process", href: "/guides/ipu-admission-process-2027" },
      { label: "Scholarships for B.Tech", href: "/guides/scholarships-for-btech-students" },
    ],
  },
  {
    slug: "documents-required-for-ipu-admission",
    title: "Documents Required for IPU Admission: Complete Checklist",
    short: "Documents required for IPU admission",
    description: "A complete checklist of the documents usually required for GGSIPU (IPU) counselling and college admission, with tips on formats, name mismatches and verification.",
    category: "Admissions", reviewed: REVIEWED, published: PUBLISHED, readMins: 5, sites: ["guidance", "jee", "cuet"],
    body: [
      { p: [
        "Delays in document verification are one of the most common reasons students lose time during counselling. The exact list is published in each year's information bulletin, but the documents below are usually asked for. Prepare them early, check them for errors and keep both originals and scanned copies. We also have a shorter list in [Documents checklist for college admission](/news/documents-checklist-for-college-admission).",
      ] },
      { h: "Academic documents", list: [
        "Class 10 marksheet and certificate (often used as proof of date of birth).",
        "Class 12 marksheet and passing certificate. If you are appearing, the admit card or a provisional result may be accepted for registration, as notified. See [Class 12 appearing vs passed](/news/documents-class-12-appearing-vs-passed).",
        "Entrance exam scorecard and admit card: JEE Main, IPU CET, CUET or the test relevant to your course.",
        "For postgraduate courses, B.Ed and the three-year LLB: graduation marksheets and degree or provisional certificate.",
      ] },
      { h: "Identity and photographs", list: [
        "Aadhaar card or another government photo ID.",
        "Recent passport-size photographs (the number and background are specified by the portal).",
        "Scanned signature in the size and format required by the portal.",
      ] },
      { h: "Category and eligibility certificates", p: [
        "If you claim a reservation or relaxation, you will need the right certificate in the prescribed format and issued by the competent authority:",
      ], list: [
        "SC, ST or OBC (non-creamy layer) certificate, as applicable. OBC certificates often have a validity period, so check the date.",
        "EWS certificate for the relevant financial year.",
        "PwD certificate where applicable.",
        "Other supplementary category certificates mentioned in the bulletin, such as for wards of defence personnel.",
      ] },
      { h: "Domicile and residence proof", p: [
        "Seats for Delhi-region candidates generally need proof of residence or schooling, depending on the rule in force that year. The document may include a domicile certificate, a school-attendance proof, a parent's proof of residence or similar. The bulletin specifies which ones are valid. If anything is unclear, ask the university helpline before you pay.",
      ] },
      { h: "College-stage documents", list: [
        "Transfer certificate or school leaving certificate.",
        "Migration certificate if you studied under a board or university outside the region.",
        "Character certificate, anti-ragging affidavit and medical fitness certificate, where the college asks.",
        "Bank details of a parent or guardian for fee-related communication and refunds.",
      ] },
      { h: "File formats and scanning tips", list: [
        "Scan in colour at a readable resolution and save under the size limit set by the portal (often a few hundred kilobytes).",
        "Name files clearly, for example class12-marksheet.pdf.",
        "Check that corners, stamps and signatures are visible and that nothing is cropped.",
        "Keep three photocopies of each document and a pen-drive or cloud backup.",
      ] },
      { h: "Fix mismatches early", p: [
        "A spelling difference in your name, a different date of birth between two documents or a missing parent's name can stall verification. Correct these with the issuing board or authority well before counselling, because corrections can take weeks. Carry an affidavit only if the bulletin allows it.",
      ] },
      { h: "On the day of verification", list: [
        "Carry originals, photocopies and the registration and payment receipts.",
        "Arrive early; counselling rounds are time-bound.",
        "Do not hand over originals to anyone except at the official verification desk, and get a receipt.",
      ] },
      { p: ["Need help understanding the list for your course? [Contact us](/contact). For the broader process, see the [IPU admission process](/guides/ipu-admission-process-2027) and [counselling guide](/guides/ipu-counselling-process-explained)."] },
    ],
    faqs: [
      { q: "Do I need original documents at registration?", a: "Registration is usually online with scanned copies. Originals are checked at verification or reporting. The bulletin states exactly when." },
      { q: "What if my OBC or EWS certificate has expired?", a: "Certificates must meet the validity rule in the bulletin. Apply for a fresh certificate as early as you can." },
      { q: "Is a provisional certificate enough?", a: "It may be accepted at some stages, particularly for graduation, with a condition to produce the final certificate by a date. Check the bulletin." },
    ],
    related: [
      { label: "IPU admission process", href: "/guides/ipu-admission-process-2027" },
      { label: "Counselling process explained", href: "/guides/ipu-counselling-process-explained" },
      { label: "Admission instructions", href: "/admission/instructions" },
      { label: "Official notices", href: "/notices" },
    ],
  },
  {
    slug: "ipu-counselling-process-explained",
    title: "IPU Counselling Process Explained: Rounds, Choice Filling and Seat Allotment",
    short: "IPU counselling process explained",
    description: "How GGSIPU counselling works: registration, merit list, choice filling, seat allotment rounds, fee payment, upgrade, withdrawal and what to do if you do not get a seat.",
    category: "Admissions", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance"],
    body: [
      { p: [
        "Counselling is the stage where merit turns into a seat. It is online, structured in rounds and unforgiving of missed deadlines. This guide explains what happens in each stage and how to make good decisions. It complements our general [IPU admission process](/guides/ipu-admission-process-2027) guide and our earlier [round-by-round counselling guide](/news/counselling-round-by-round-guide). Always follow the schedule in the official notice.",
      ] },
      { h: "What counselling decides", p: [
        "Counselling matches candidates, ranked by merit, to seats in programmes and colleges according to their preferences and the reservation rules. A higher rank means earlier access to the choices you listed. It does not guarantee your first choice; it gives you the best available choice at your rank.",
      ] },
      { h: "Stage 1: Registration and fee", p: [
        "You register on the official portal, fill in details, upload documents and pay the registration fee. Check every field before final submission, because corrections after the window closes may not be allowed or may be paid.",
      ] },
      { h: "Stage 2: Merit or rank list", p: [
        "A merit list is prepared on the basis of the entrance score or other criteria, along with category and region rules. Candidates can usually see their rank and, where allowed, raise a query about errors within a stated period.",
      ] },
      { h: "Stage 3: Choice filling and locking", p: [
        "You list programmes and colleges in order of preference and lock them before the deadline. A locked list is the basis of allotment.",
      ], list: [
        "Order matters. Seats are tried from your first choice downward.",
        "Include every option you are willing to take, but only those.",
        "Consider branch priority: some students prefer a better college with a different branch, others the reverse. Decide your priority before you start.",
        "Save a copy of the locked choices.",
      ] },
      { h: "Stage 4: Seat allotment result", p: [
        "The allotment result shows which seat, if any, you received in the round. You typically have options such as accepting the seat and freezing it, accepting and keeping the right to upgrade, or declining. The exact options are in the bulletin for the year.",
      ] },
      { h: "Stage 5: Payment and reporting", p: [
        "After accepting, you pay the seat acceptance fee and report to the college with originals for verification. Not reporting within the deadline can cancel the seat. Prepare using our [documents checklist](/guides/documents-required-for-ipu-admission).",
      ] },
      { h: "Further rounds, upgrade and vacant seats", p: [
        "After each round, vacancies arise from students who decline or withdraw. These are re-offered in later rounds. Students who chose to keep the upgrade option may move to a higher preference if a seat becomes available. Late rounds often have different rules, such as no upgrade, so read them closely.",
      ] },
      { h: "Withdrawal and refund", p: [
        "If you decide to withdraw, do it within the window specified for refund. The refund rules differ by stage and are published in the bulletin. Keep receipts and communicate in writing with the college.",
      ] },
      { h: "If you do not get a seat you want", list: [
        "Review other routes such as private universities with their own admission process. See [IPU colleges vs private colleges](/guides/delhi-ncr-private-colleges-vs-ipu-colleges).",
        "Consider a different branch or city that is stronger on the factors you care about.",
        "Do not pay any intermediary who promises a guaranteed seat.",
      ] },
      { p: ["If you would like a counsellor to review your choice list with you, [send an enquiry](/contact). Decisions are yours, and seat allotment is by the university."] },
    ],
    faqs: [
      { q: "How many rounds are there?", a: "The number of rounds varies by year and programme. The official schedule lists them." },
      { q: "Can I change my choices after locking?", a: "Usually not once locked, unless the bulletin allows an unlock or a re-registration. Plan your list before locking." },
      { q: "What happens if I miss reporting?", a: "The seat may be cancelled and offered to someone else, and the fee treatment follows the bulletin." },
      { q: "Is counselling the same for all courses?", a: "The general stages are similar, but dates, entrance exams and rules differ by programme." },
    ],
    related: [
      { label: "IPU admission process", href: "/guides/ipu-admission-process-2027" },
      { label: "Documents required", href: "/guides/documents-required-for-ipu-admission" },
      { label: "IPU colleges directory", href: "/colleges?group=ipu" },
      { label: "Latest notices", href: "/notices" },
    ],
  },
];
