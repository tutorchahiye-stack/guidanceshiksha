// Course landing-page definitions (programmatic SEO). Pure data: no server imports.
// Facts are general and well known; every page tells readers to verify on the official notice.

export type Faq = { q: string; a: string };

export type CourseDef = {
  slug: string;
  /** Display name, e.g. "B.Tech Computer Science (CSE)". */
  name: string;
  /** Short label for chips, e.g. "B.Tech CSE". */
  short: string;
  /** Matches a normalised programme name (lower case, dots removed, dashes to spaces). */
  test: RegExp;
  exclude?: RegExp;
  /** Used to group related pages. */
  family: "btech" | "management" | "computer" | "law" | "pharmacy" | "education" | "media" | "commerce" | "nursing";
  level: "UG" | "PG";
  duration: string;
  /** One line shown in cards and meta descriptions. */
  summary: string;
  about: string[];
  eligibility: string[];
  /** Admission routes in plain words; `exams` are /exams/<slug> pages worth linking. */
  routes: string[];
  exams: string[];
  studyAreas: string[];
  careers: string[];
  faqs: Faq[];
  /** Parent course page for branch pages. */
  parent?: string;
};

const B_TECH_ELIG = [
  "Class 12 (10+2) pass with Physics and Mathematics, plus Chemistry, Biology, Computer Science, Biotechnology or a technical vocational subject as allowed by AICTE norms and the university.",
  "A minimum aggregate in the qualifying examination set by the university or college (commonly in the range of 45% to 50%, lower for reserved categories). The exact percentage is published in each admission brochure.",
  "A valid entrance score where the route requires one, for example JEE Main, or the university's own admission test.",
];

export const COURSES: CourseDef[] = [
  {
    slug: "btech", name: "B.Tech (Bachelor of Technology)", short: "B.Tech", family: "btech", level: "UG", duration: "4 years (8 semesters)",
    test: /^(btech|engineering|be )/, exclude: /diploma/,
    summary: "Four-year undergraduate engineering degree across computer science, electronics, mechanical, civil and newer branches.",
    about: [
      "B.Tech is a four-year undergraduate engineering degree divided into eight semesters. The first year usually covers common subjects such as mathematics, physics, programming and engineering drawing; from the second year you study the core subjects of your branch, followed by electives, laboratory work, a project and an internship.",
      "In Delhi-NCR the degree is offered by colleges affiliated to Guru Gobind Singh Indraprastha University (GGSIPU, also called IPU), by private universities set up under state laws and by deemed universities. Approval from AICTE is what makes a programme a regulated engineering degree, so check it before you apply.",
    ],
    eligibility: B_TECH_ELIG,
    routes: [
      "IPU-affiliated colleges: admission is through GGSIPU counselling based on the JEE Main rank (and any additional route the university notifies for the year, such as CUET). Seats are divided between Delhi-region and outside-Delhi candidates.",
      "Private universities in Noida, Greater Noida, Ghaziabad, Gurugram and Faridabad: a mix of JEE Main score, the university's own entrance test and Class 12 merit. The route differs from one university to the next.",
      "Deemed universities: usually their own entrance test or JEE Main, followed by the university's counselling.",
    ],
    exams: ["jee-main", "cuet-ug"],
    studyAreas: ["Engineering mathematics and physics", "Programming and data structures", "Branch core subjects and laboratories", "Electives, minor project and major project", "Industrial training or internship"],
    careers: ["Software and IT roles", "Core engineering roles in manufacturing, construction and electronics", "Government and public-sector engineering jobs through recruitment exams", "Higher studies such as M.Tech or MBA", "Entrepreneurship and start-ups"],
    faqs: [
      { q: "Is JEE Main compulsory for B.Tech in Delhi-NCR?", a: "It is compulsory for IPU-affiliated college counselling in most years and is accepted by many private universities. Several private and deemed universities also admit students through their own test or Class 12 marks. Read the admission notice of the specific college." },
      { q: "Which B.Tech branch should I choose?", a: "Choose by interest and aptitude first. Computer science and related branches have the most seats, but core branches such as electronics, mechanical and civil remain valuable. Compare the syllabus, labs and faculty rather than only the branch name." },
      { q: "How long is a B.Tech and can it be done in less time?", a: "A regular B.Tech takes four years. Lateral entry is available for diploma holders into the second year (three years in total) at many colleges that notify it." },
    ],
  },
  {
    slug: "btech-cse", name: "B.Tech Computer Science & Engineering (CSE)", short: "B.Tech CSE", family: "btech", level: "UG", duration: "4 years", parent: "btech",
    test: /^(btech|engineering|computer science).*(cse|computer science|computing science)/, exclude: /programmes$/,
    summary: "The most popular B.Tech branch: programming, algorithms, databases, operating systems and software engineering.",
    about: [
      "B.Tech in Computer Science and Engineering trains you in programming, data structures and algorithms, databases, operating systems, computer networks and software engineering. Many colleges add specialisations inside CSE, such as data science, artificial intelligence and machine learning, cyber security and cloud computing.",
      "Because the branch is in demand, seat counts are usually larger than in other branches, but competition at the better-known colleges is also higher. Admission follows the same route as the B.Tech degree of that college.",
    ],
    eligibility: B_TECH_ELIG,
    routes: ["Same as B.Tech: JEE Main based counselling for IPU-affiliated colleges and a mix of JEE Main, university test and Class 12 merit at private and deemed universities."],
    exams: ["jee-main"],
    studyAreas: ["Data structures and algorithms", "Database management systems", "Operating systems and computer networks", "Software engineering and web technologies", "Specialisation electives (AI, data science, cyber security)"],
    careers: ["Software developer or tester", "Data analyst or data engineer", "Cloud and DevOps roles", "Cyber security roles", "Higher studies or MBA"],
    faqs: [
      { q: "Is CSE better than IT?", a: "They overlap heavily. CSE leans more towards theory and systems, while IT leans towards applications, networks and information systems. Compare the actual syllabus of the colleges you are considering." },
      { q: "Do I need coding knowledge before joining CSE?", a: "No. Colleges teach programming from the first semester. Practising a language such as Python or C in advance helps but is not an admission requirement." },
    ],
  },
  {
    slug: "btech-ai-data-science", name: "B.Tech AI, Machine Learning & Data Science", short: "B.Tech AI & DS", family: "btech", level: "UG", duration: "4 years", parent: "btech",
    test: /^btech.*(artificial intelligence|\bai\b|aiml|machine learning|data science)/,
    summary: "Newer B.Tech programmes (or CSE specialisations) focused on AI, machine learning and data science.",
    about: [
      "Artificial intelligence, machine learning and data science programmes are offered either as standalone B.Tech degrees or as specialisations inside B.Tech CSE. The syllabus builds on mathematics and programming, then adds statistics, machine learning, data handling and deep learning.",
      "Because these are newer programmes, the intake, laboratory facilities and faculty vary a lot from one college to another. Ask for the semester-wise syllabus and the list of laboratories before you decide.",
    ],
    eligibility: B_TECH_ELIG,
    routes: ["Same route as the college's B.Tech: JEE Main counselling for IPU-affiliated colleges, and JEE Main, own test or Class 12 merit elsewhere."],
    exams: ["jee-main"],
    studyAreas: ["Probability, statistics and linear algebra", "Machine learning and deep learning", "Data engineering and visualisation", "Natural language processing and computer vision (electives)", "Capstone project"],
    careers: ["Data analyst or data scientist (entry level)", "Machine learning engineer trainee", "Business intelligence roles", "Research and higher studies"],
    faqs: [
      { q: "Should I take AI and Data Science or plain CSE?", a: "Plain CSE gives a broader base and keeps more options open. Choose the AI or data science programme only if the college can show a dedicated syllabus, faculty and labs for it." },
      { q: "Is the degree different from CSE?", a: "Standalone programmes award the degree in their own title; specialisations inside CSE award the CSE degree with the specialisation noted. Check how the university will print it." },
    ],
  },
  {
    slug: "btech-ece", name: "B.Tech Electronics & Communication Engineering (ECE)", short: "B.Tech ECE", family: "btech", level: "UG", duration: "4 years", parent: "btech",
    test: /^btech.*(electronics|ece)/,
    summary: "Electronic circuits, communication systems, embedded systems and VLSI.",
    about: [
      "Electronics and Communication Engineering covers analogue and digital circuits, signals and systems, communication engineering, microprocessors and embedded systems. Electives often include VLSI design, wireless communication and the Internet of Things.",
      "Graduates can work in electronics and telecom as well as in software, since many of the programming and mathematics skills are shared with computer science.",
    ],
    eligibility: B_TECH_ELIG,
    routes: ["Same route as the college's B.Tech: JEE Main counselling for IPU-affiliated colleges, and JEE Main, own test or merit at private and deemed universities."],
    exams: ["jee-main"],
    studyAreas: ["Analogue and digital electronics", "Signals and systems", "Communication systems and networks", "Microprocessors and embedded systems", "VLSI and IoT electives"],
    careers: ["Electronics and telecom engineer", "Embedded and VLSI roles", "Software and IT roles", "Public-sector recruitment"],
    faqs: [
      { q: "Is ECE a good choice if I like both hardware and coding?", a: "Yes. ECE keeps both options open: you work with circuits and communication systems and also study programming and signal processing." },
    ],
  },
  {
    slug: "btech-mechanical", name: "B.Tech Mechanical Engineering", short: "B.Tech Mechanical", family: "btech", level: "UG", duration: "4 years", parent: "btech",
    test: /^btech.*mechanical/,
    summary: "Machines, thermodynamics, manufacturing, design and automation.",
    about: [
      "Mechanical Engineering deals with the design, analysis and manufacture of machines. Core subjects include engineering mechanics, thermodynamics, fluid mechanics, machine design and manufacturing processes, with workshop and laboratory practice throughout the course.",
      "Newer electives cover robotics, automation, electric vehicles and computer-aided design, so check which of these a college actually teaches and equips.",
    ],
    eligibility: B_TECH_ELIG,
    routes: ["Same route as the college's B.Tech: JEE Main counselling for IPU-affiliated colleges, and JEE Main, own test or merit at private and deemed universities."],
    exams: ["jee-main"],
    studyAreas: ["Engineering mechanics and materials", "Thermodynamics and fluid mechanics", "Machine design and CAD", "Manufacturing processes and workshop practice", "Automation and robotics electives"],
    careers: ["Design, production and maintenance roles", "Automotive and manufacturing industry", "Energy and power sector", "Public-sector engineering recruitment"],
    faqs: [
      { q: "Is mechanical engineering still worth choosing?", a: "It remains a broad core branch with demand in manufacturing, automotive and energy. Pick it if you enjoy machines and design, and look for colleges with working workshops and CAD laboratories." },
    ],
  },
  {
    slug: "btech-civil", name: "B.Tech Civil Engineering", short: "B.Tech Civil", family: "btech", level: "UG", duration: "4 years", parent: "btech",
    test: /^btech.*civil/,
    summary: "Structures, surveying, transport, water resources and construction management.",
    about: [
      "Civil Engineering covers structural analysis, concrete and steel design, surveying, geotechnical engineering, transportation and environmental or water-resources engineering. Field work, surveying camps and site visits are a regular part of the course.",
      "Look for colleges with well-equipped material-testing and surveying laboratories and a track record of arranging site internships.",
    ],
    eligibility: B_TECH_ELIG,
    routes: ["Same route as the college's B.Tech: JEE Main counselling for IPU-affiliated colleges, and JEE Main, own test or merit at private and deemed universities."],
    exams: ["jee-main"],
    studyAreas: ["Structural analysis and design", "Surveying and geomatics", "Geotechnical and transportation engineering", "Environmental and water-resources engineering", "Construction management"],
    careers: ["Construction and infrastructure companies", "Consultancy and design firms", "Public works and government departments", "Higher studies in structures or planning"],
    faqs: [
      { q: "Do I need a licence to practise as a civil engineer?", a: "Requirements differ by employer and state. Government departments recruit through their own exams, and some roles need registration. Check the rules for the role you want." },
    ],
  },
  {
    slug: "bba", name: "BBA (Bachelor of Business Administration)", short: "BBA", family: "management", level: "UG", duration: "3 years (6 semesters)",
    test: /^bba(?!.*(llb|mba))/,
    summary: "Three-year undergraduate management degree covering marketing, finance, HR and operations.",
    about: [
      "BBA is a three-year undergraduate degree that introduces management: accounting, economics, marketing, finance, human resources, operations and business communication. Many colleges offer specialisations from the third year, and most include summer internships.",
      "It is a common route into an MBA, though many students also move into entry-level business roles after the degree. Some colleges also offer integrated five-year BBA-MBA programmes.",
    ],
    eligibility: [
      "Class 12 (10+2) pass in any stream from a recognised board, with the minimum aggregate that the university prescribes (often around 45% to 50%).",
      "Some colleges prefer Mathematics or Accountancy in Class 12; check the prospectus.",
    ],
    routes: [
      "IPU-affiliated colleges: GGSIPU counselling on the basis of the IPU CET (BBA) score, or any alternative route the university notifies for the year.",
      "Private and deemed universities: their own entrance test, CUET (UG) score or Class 12 merit, plus an interview or group discussion in some cases.",
    ],
    exams: ["ipu-cet", "cuet-ug"],
    studyAreas: ["Principles of management and organisational behaviour", "Financial and cost accounting", "Marketing and consumer behaviour", "Business statistics and economics", "Summer internship and project"],
    careers: ["Marketing, sales and business development", "Finance and accounting support", "HR and operations", "MBA or PGDM after BBA", "Family business and entrepreneurship"],
    faqs: [
      { q: "Is BBA or B.Com better after Class 12?", a: "BBA is broader on management skills and projects; B.Com goes deeper on accounting, taxation and commerce, and suits CA or finance paths. Our guide on BBA vs BCA and the courses after 12th guide can help you decide." },
      { q: "Can I do BBA after Class 12 Science?", a: "Yes. BBA accepts students from any stream." },
    ],
  },
  {
    slug: "bca", name: "BCA (Bachelor of Computer Applications)", short: "BCA", family: "computer", level: "UG", duration: "3 years (6 semesters)",
    test: /^bca/,
    summary: "Three-year undergraduate degree in programming, databases, web development and software applications.",
    about: [
      "BCA is a three-year undergraduate degree in computer applications. You learn programming languages, data structures, databases, web technologies, operating systems and software engineering, with practical laboratory work and a final project.",
      "It is a common stepping stone to MCA or an MBA, and it also leads directly to entry-level software and support roles. Unlike B.Tech, it is a three-year degree without an engineering regulator's approval requirement.",
    ],
    eligibility: [
      "Class 12 (10+2) pass from a recognised board with the minimum aggregate prescribed by the university.",
      "Many colleges ask for Mathematics, Computer Science or Informatics Practices in Class 12; some accept any stream. Read the prospectus for the exact rule.",
    ],
    routes: [
      "IPU-affiliated colleges: GGSIPU counselling on the basis of the IPU CET (BCA) score, or the route the university notifies for the year.",
      "Private and deemed universities: own entrance test, CUET (UG) score or Class 12 merit.",
    ],
    exams: ["ipu-cet", "cuet-ug"],
    studyAreas: ["Programming in C, C++ and Java or Python", "Data structures and databases", "Web development", "Computer networks and operating systems", "Software engineering and project work"],
    careers: ["Software or web developer trainee", "Testing and support roles", "MCA, MBA or other higher studies", "Freelance and start-up work"],
    faqs: [
      { q: "Is BCA equal to B.Tech CSE?", a: "No. They are different degrees. B.Tech CSE is a four-year engineering degree with a heavier mathematics and systems syllabus; BCA is a three-year applications-focused degree. Some jobs and government posts specify one or the other, so check before choosing." },
      { q: "Can I do BCA without Mathematics in Class 12?", a: "Some colleges accept it and others do not. Check each college's eligibility clause." },
    ],
  },
  {
    slug: "mba", name: "MBA (Master of Business Administration)", short: "MBA", family: "management", level: "PG", duration: "2 years (4 semesters)",
    test: /^mba/,
    summary: "Two-year postgraduate management degree with specialisations in marketing, finance, HR, analytics and more.",
    about: [
      "MBA is a two-year postgraduate management programme. The first year builds the core (finance, marketing, operations, organisational behaviour, strategy) and the second year offers specialisations such as marketing, finance, human resources, business analytics or international business.",
      "Quality varies widely, so compare faculty, industry interaction, internship support and the actual list of recruiters shared in writing rather than a single headline package.",
    ],
    eligibility: [
      "Bachelor's degree in any discipline from a recognised university, usually with at least 50% aggregate (lower for reserved categories). Final-year students can often apply provisionally.",
      "A valid score in an accepted management entrance test, as notified by the college or university.",
    ],
    routes: [
      "IPU-affiliated colleges: GGSIPU counselling using the entrance score the university accepts for MBA in that year (check the notice for the accepted tests).",
      "Private and deemed universities: CAT, MAT, CMAT or their own test, followed by group discussion and personal interview.",
    ],
    exams: ["cat", "mat-cmat", "ipu-cet"],
    studyAreas: ["Core management subjects", "Specialisation electives", "Summer internship project", "Dissertation or capstone"],
    careers: ["Management trainee and analyst roles", "Marketing, finance, HR and operations roles", "Consulting and business analytics", "Entrepreneurship"],
    faqs: [
      { q: "Which entrance exam is needed for MBA in Delhi-NCR?", a: "It depends on the college. IPU-affiliated and private colleges accept scores such as CAT, MAT or CMAT or run their own test. The accepted list is published in each admission notice, so verify it for the current year." },
      { q: "MBA or PGDM: what is the difference?", a: "An MBA is a university degree; a PGDM is a diploma awarded by an autonomous institute. Both are respected when the institute is approved by AICTE, but check the recognition and equivalence for your goals." },
    ],
  },
  {
    slug: "mca", name: "MCA (Master of Computer Applications)", short: "MCA", family: "computer", level: "PG", duration: "2 years (4 semesters)",
    test: /^mca/,
    summary: "Two-year postgraduate computing degree for BCA, B.Sc and other graduates.",
    about: [
      "MCA is a two-year postgraduate programme in computer applications. It covers advanced programming, algorithms, databases, software engineering, networks and electives such as cloud computing, data science and cyber security, ending with a major project.",
      "It suits graduates who want a software or IT career and those who did not study computer science as undergraduates but have mathematics in their background.",
    ],
    eligibility: [
      "Bachelor's degree such as BCA, B.Sc (Computer Science, IT or related) or B.Tech.",
      "Graduates from other streams are usually admitted if they studied Mathematics at Class 12 or at graduation level; the exact rule is stated by the university.",
      "A minimum aggregate in graduation (commonly 50%, lower for reserved categories) and an accepted entrance score where applicable.",
    ],
    routes: [
      "IPU-affiliated colleges: GGSIPU counselling based on the IPU CET (MCA) or the route notified for the year.",
      "Private and deemed universities: NIMCET, CUET (PG), the university's own test or merit.",
    ],
    exams: ["ipu-cet", "cuet-pg"],
    studyAreas: ["Advanced programming and algorithms", "Database and software engineering", "Cloud, data science and security electives", "Major project and dissertation"],
    careers: ["Software developer and architect roles", "Data and analytics roles", "IT services and product companies", "Teaching and research with further study"],
    faqs: [
      { q: "Can a B.Com or B.Sc graduate do MCA?", a: "Often yes if Mathematics was studied at Class 12 or graduation level. Some universities also run bridge courses. Check the eligibility clause of the specific MCA programme." },
    ],
  },
  {
    slug: "ba-llb", name: "BA LLB (Integrated Law Degree)", short: "BA LLB", family: "law", level: "UG", duration: "5 years (10 semesters)",
    test: /^ba llb/,
    summary: "Five-year integrated law degree after Class 12, combining arts subjects with legal studies.",
    about: [
      "BA LLB is a five-year integrated programme that combines arts subjects such as political science, sociology and economics with law subjects including constitutional law, contract law, criminal law and procedural law. Moot courts, legal-aid clinics and internships with courts or law firms are an important part of training.",
      "Legal education in India is regulated by the Bar Council of India (BCI). Make sure the programme is approved by BCI, because this affects your eligibility to enrol as an advocate after the degree.",
    ],
    eligibility: [
      "Class 12 (10+2) pass in any stream from a recognised board, with the minimum aggregate prescribed by the BCI and the university.",
      "An accepted law entrance score such as CLAT or the university's own test.",
    ],
    routes: [
      "IPU-affiliated law schools: GGSIPU counselling through the IPU CET (Law).",
      "Private universities: CLAT, LSAT-India or their own law entrance test.",
    ],
    exams: ["ipu-cet", "clat", "lsat-india"],
    studyAreas: ["Constitutional and criminal law", "Contract, property and corporate law", "Arts subjects: political science, sociology, economics", "Moot court and clinical education", "Internships"],
    careers: ["Litigation as an advocate", "Corporate legal departments and law firms", "Judicial services exams after the degree", "Public policy, compliance and legal research"],
    faqs: [
      { q: "Is BA LLB better than a three-year LLB?", a: "They suit different situations. BA LLB is for students coming directly from Class 12; the three-year LLB is for graduates. Both lead to the same enrolment eligibility if the programme is BCI approved." },
      { q: "Is CLAT compulsory?", a: "Not for every university. Many private and IPU-affiliated law schools use other routes, though CLAT is accepted by several. Verify the notice of your target college." },
    ],
  },
  {
    slug: "llb", name: "LLB (Law Degrees: 3-year and Integrated)", short: "LLB", family: "law", level: "UG", duration: "3 years after graduation, or 5 years after Class 12",
    test: /llb/,
    summary: "Three-year LLB after graduation and integrated BA LLB or BBA LLB degrees after Class 12.",
    about: [
      "An LLB degree can be taken in two ways: a three-year programme after any bachelor's degree, or an integrated five-year programme such as BA LLB or BBA LLB after Class 12. This page lists colleges in our directory offering any of these law degrees.",
      "Whichever route you choose, confirm that the programme is approved by the Bar Council of India and affiliated to the university it names.",
    ],
    eligibility: [
      "Three-year LLB: bachelor's degree in any discipline from a recognised university with the minimum marks set by the university.",
      "Integrated BA LLB or BBA LLB: Class 12 pass in any stream.",
      "An accepted law entrance score such as CLAT, the IPU CET (Law) or the university's own test.",
    ],
    routes: [
      "IPU-affiliated law schools: GGSIPU counselling through the IPU CET (Law).",
      "Private universities: CLAT, LSAT-India or their own law entrance test.",
    ],
    exams: ["ipu-cet", "clat", "lsat-india"],
    studyAreas: ["Constitutional, criminal and civil law", "Contract and corporate law", "Procedural law and evidence", "Moot court, drafting and clinical programmes", "Internships"],
    careers: ["Advocate in trial and higher courts", "Corporate and in-house counsel", "Judicial services exams", "Legal research and policy"],
    faqs: [
      { q: "Can I do LLB while working?", a: "Regular law degrees in India require attendance, so most students study full time. Check the attendance rules of the Bar Council of India and your university." },
    ],
  },
  {
    slug: "bpharm", name: "B.Pharm (Bachelor of Pharmacy)", short: "B.Pharm", family: "pharmacy", level: "UG", duration: "4 years (8 semesters)",
    test: /^bpharm/,
    summary: "Four-year pharmacy degree covering pharmaceutics, pharmacology and medicinal chemistry.",
    about: [
      "B.Pharm is a four-year degree regulated by the Pharmacy Council of India (PCI). The syllabus covers pharmaceutics, pharmaceutical chemistry, pharmacology, pharmacognosy and pharmacy practice, with laboratory work and industrial training.",
      "To practise as a registered pharmacist, you must hold a PCI-approved qualification, so verify the approval of the college and programme before applying.",
    ],
    eligibility: [
      "Class 12 (10+2) pass with Physics, Chemistry and Mathematics or Biology, as prescribed by the PCI and the university.",
      "The minimum aggregate prescribed by the university, and any entrance score the admitting body requires.",
    ],
    routes: [
      "IPU-affiliated colleges: GGSIPU counselling based on the entrance test the university notifies for pharmacy.",
      "Private and deemed universities: their own test, state counselling where applicable, or Class 12 merit.",
    ],
    exams: ["ipu-cet", "cuet-ug"],
    studyAreas: ["Pharmaceutics and pharmaceutical chemistry", "Pharmacology and pharmacognosy", "Pharmaceutical analysis", "Pharmacy practice and industrial training"],
    careers: ["Pharmaceutical manufacturing and quality control", "Hospital and community pharmacy", "Regulatory affairs", "M.Pharm, MBA or research"],
    faqs: [
      { q: "Is NEET needed for B.Pharm?", a: "NEET is not the standard route for B.Pharm in most places. Admission is through the university's notified test or merit. NEET is used for MBBS, BDS and similar courses." },
    ],
  },
  {
    slug: "bed", name: "B.Ed (Bachelor of Education)", short: "B.Ed", family: "education", level: "UG", duration: "2 years (4 semesters)",
    test: /^bed/,
    summary: "Two-year teacher-education degree after graduation, regulated by NCTE.",
    about: [
      "B.Ed is a professional teacher-education degree of two years, taken after graduation. It covers educational psychology, curriculum, pedagogy of school subjects, inclusive education and a school internship in which you teach under supervision.",
      "The National Council for Teacher Education (NCTE) regulates the programme. Confirm that the college is NCTE-recognised before you pay any fee.",
    ],
    eligibility: [
      "Bachelor's or master's degree with the minimum marks prescribed by NCTE and the university (commonly 50%, with relaxation for reserved categories).",
      "Subject requirements depend on the teaching subjects you choose.",
    ],
    routes: ["IPU-affiliated colleges: GGSIPU counselling based on the IPU CET (B.Ed) or the route notified for the year.", "Other universities: their own B.Ed entrance test or merit counselling."],
    exams: ["ipu-cet"],
    studyAreas: ["Childhood and adolescent development", "Curriculum and assessment", "Pedagogy of two school subjects", "School internship and teaching practice"],
    careers: ["School teaching after clearing eligibility tests such as CTET or state TET where required", "Education administration", "Content and curriculum roles", "M.Ed and research"],
    faqs: [
      { q: "Is B.Ed enough to become a government school teacher?", a: "Usually you also need to clear a teacher eligibility test such as CTET or a state TET and the recruitment exam. Check the notice for the specific post." },
    ],
  },
  {
    slug: "bjmc", name: "BJMC / B.A. Journalism & Mass Communication", short: "BJMC", family: "media", level: "UG", duration: "3 years (6 semesters)",
    test: /(jmc|journalism|mass communication|bjmc)/,
    summary: "Three-year undergraduate degree in journalism, media production and communication.",
    about: [
      "Journalism and Mass Communication programmes (BJMC, BA JMC) train you in reporting, editing, media law and ethics, radio, television and digital production, public relations and advertising. Good programmes involve newsroom-style practice, a campus publication or studio and an internship.",
      "Compare the studio and equipment, the practitioner faculty and the internship tie-ups the college can demonstrate.",
    ],
    eligibility: ["Class 12 (10+2) pass in any stream from a recognised board with the university's minimum aggregate.", "An entrance test, interview or portfolio round at some colleges."],
    routes: ["IPU-affiliated colleges: GGSIPU counselling on the basis of the IPU CET (BJMC) or the route notified for the year.", "Other universities: CUET (UG) score, own test and interview, or Class 12 merit."],
    exams: ["ipu-cet", "cuet-ug"],
    studyAreas: ["Reporting and editing", "Media law and ethics", "Video, audio and digital production", "Public relations and advertising", "Internship and project"],
    careers: ["Print, TV and digital journalism", "Content and social media roles", "Public relations and corporate communication", "Advertising and film or media production"],
    faqs: [
      { q: "Do I need to be good at writing to join BJMC?", a: "Language ability helps, but the course teaches reporting and writing from the basics. Reading news regularly and writing a little each day is a good preparation." },
    ],
  },
  {
    slug: "bcom", name: "B.Com (Hons) and B.Com", short: "B.Com", family: "commerce", level: "UG", duration: "3 years (6 semesters)",
    test: /^bcom/,
    summary: "Three-year commerce degree in accounting, taxation, business law and finance.",
    about: [
      "B.Com and B.Com (Hons) are three-year undergraduate degrees in commerce. You study financial accounting, corporate law, taxation, auditing, economics and business statistics, and many colleges add finance, banking or computer applications electives.",
      "It is a natural base for CA, CS, CMA, MBA and banking or finance careers.",
    ],
    eligibility: ["Class 12 (10+2) pass in any stream; Commerce with Mathematics or Accountancy is preferred at some colleges.", "The university's minimum aggregate and, where applicable, an entrance score such as CUET (UG)."],
    routes: ["IPU-affiliated colleges: GGSIPU counselling through the entrance test or merit route notified for B.Com (Hons).", "Other universities: CUET (UG), own test or Class 12 merit."],
    exams: ["cuet-ug", "ipu-cet"],
    studyAreas: ["Financial and cost accounting", "Income tax and GST basics", "Business law and company law", "Economics and business statistics", "Auditing and finance electives"],
    careers: ["Accounting and finance roles", "CA, CS or CMA after graduation", "Banking and insurance", "MBA or M.Com"],
    faqs: [
      { q: "B.Com or B.Com (Hons)?", a: "B.Com (Hons) usually goes deeper into a core area and has a more demanding syllabus; the pass course is more general. For CA or finance careers, either works; compare the syllabus and the college." },
    ],
  },
  {
    slug: "bsc-nursing", name: "B.Sc Nursing", short: "B.Sc Nursing", family: "nursing", level: "UG", duration: "4 years (8 semesters)",
    test: /nursing/, exclude: /programmes/,
    summary: "Four-year nursing degree with clinical training, regulated by the Indian Nursing Council.",
    about: [
      "B.Sc Nursing is a four-year degree that combines classroom study of anatomy, physiology, community health and nursing foundations with extensive clinical training in hospitals. The Indian Nursing Council (INC) regulates the course.",
      "Because clinical exposure is central, ask which hospital the college is attached to and how many hours of supervised practice are provided.",
    ],
    eligibility: ["Class 12 (10+2) pass with Physics, Chemistry and Biology and English, with the minimum aggregate prescribed by the INC and the university.", "Age and medical fitness rules set by the college and the council."],
    routes: ["Admission is through the notified entrance test, state counselling or university process. Routes differ by university, so read the current admission notice."],
    exams: ["cuet-ug"],
    studyAreas: ["Anatomy, physiology and microbiology", "Fundamentals of nursing and community health", "Medical-surgical and child health nursing", "Clinical practice in hospitals"],
    careers: ["Staff nurse in hospitals", "Community and public health nursing", "Nursing education after M.Sc", "Opportunities abroad subject to licensing rules"],
    faqs: [
      { q: "Is NEET required for B.Sc Nursing?", a: "Rules differ by state and institution, and some admit on Class 12 merit. Check the current notice of the institution and its counselling authority." },
    ],
  },
];

export const COURSE_BY_SLUG = new Map(COURSES.map((c) => [c.slug, c] as const));
export const getCourseDef = (slug: string) => COURSE_BY_SLUG.get(slug);
