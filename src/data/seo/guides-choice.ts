import type { Guide } from "./guide-types";

const REVIEWED = "2026-11-21";
const PUBLISHED = "2026-11-21";

export const CHOICE_GUIDES: Guide[] = [
  {
    slug: "best-courses-after-12th",
    title: "Best Courses After 12th: How to Choose by Stream, Interest and Career Goal",
    short: "Best courses after 12th",
    description: "A practical guide to courses after Class 12 in Science, Commerce and Arts: engineering, computer applications, management, law, pharmacy, media and more, with entrance routes.",
    category: "Courses", reviewed: REVIEWED, published: PUBLISHED, readMins: 7, sites: ["guidance", "cuet"],
    body: [
      { p: [
        "There is no single best course after Class 12. The best course is the one that fits your interests, strengths, budget and the career you want, and that you can enter through a route you can realistically qualify for. This guide groups the main options by stream, explains how each is entered and lists the questions that will help you decide. Eligibility and entrance rules change, so check the official notice before you apply.",
        "You can explore all programmes on our [courses page](/courses) and see colleges for each in the [college directory](/colleges).",
      ] },
      { h: "Start with three questions", list: [
        "What do you enjoy doing for hours without being forced: building things, analysing numbers, writing, helping people, designing, arguing a point?",
        "Which subjects were you consistently good at, and are those needed for the course you are considering?",
        "What is the total cost you and your family can plan for, including hostel and living costs?",
      ] },
      { h: "After Science (PCM)", p: [
        "Students with Physics, Chemistry and Mathematics can choose among many options:",
      ], list: [
        "[B.Tech](/colleges/course/btech) (four years): CSE, AI and data science, ECE, mechanical, civil and others. Entry is usually through JEE Main or the university's test.",
        "[BCA](/colleges/course/bca) (three years): a computing degree that is not an engineering degree. Entry through IPU CET, CUET or merit.",
        "B.Sc in physics, chemistry, mathematics, statistics or computer science: entry through CUET or merit at many universities.",
        "Architecture (B.Arch): requires NATA or JEE Main Paper 2, as per the Council of Architecture rules.",
        "[BBA](/colleges/course/bba), [law](/colleges/course/llb), design and media: open to any stream.",
      ] },
      { h: "After Science (PCB)", list: [
        "MBBS, BDS and similar courses are through NEET UG counselling only, not through college-level entrance tests.",
        "[B.Pharm](/colleges/course/bpharm): four years, regulated by the Pharmacy Council of India.",
        "[B.Sc Nursing](/colleges/course/bsc-nursing), allied health sciences, biotechnology and life sciences.",
        "Psychology, agriculture and food technology programmes at several universities.",
      ] },
      { h: "After Commerce", list: [
        "[B.Com or B.Com (Hons)](/colleges/course/bcom) for accounting, taxation and finance, and as a base for CA, CS and CMA.",
        "[BBA](/colleges/course/bba) for general management skills and a route to an MBA.",
        "Economics (Hons) at universities that accept CUET.",
        "[BA LLB](/colleges/course/ba-llb) and BBA LLB for law.",
        "Integrated BBA-MBA at selected institutions.",
      ] },
      { h: "After Arts and Humanities", list: [
        "BA (Hons) in subjects such as English, history, political science, economics, sociology or psychology, often through CUET.",
        "[BJMC or BA Journalism and Mass Communication](/colleges/course/bjmc) for media careers.",
        "[BA LLB](/colleges/course/ba-llb): open to Arts students, through CLAT or other law entrance tests.",
        "Design, hospitality, fashion and teacher-education pathways such as integrated BA B.Ed.",
      ] },
      { h: "Entrance routes in short", p: [
        "Courses differ in how you enter them: JEE Main for engineering, NEET UG for medicine, CUET (UG) for many arts, science and commerce degrees at central and participating universities, CLAT and other tests for law, and the IPU CET for several programmes at GGSIPU. Our [IPU CET vs JEE Main vs CUET](/guides/ipu-cet-vs-jee-main-vs-cuet) guide compares them. Many private universities also run their own tests or accept Class 12 merit.",
      ] },
      { h: "Compare the two popular undergraduate choices", p: [
        "Students often struggle between management and computing. Read [BBA vs BCA: which to choose](/guides/bba-vs-bca-which-to-choose) and, for engineering, our guide on [choosing between engineering and management](/news/choosing-between-engineering-and-management-after-class-12).",
      ] },
      { h: "Check the regulator and recognition", p: [
        "Whatever you choose, check that the college and programme are recognised by the relevant bodies: UGC for degrees, AICTE for engineering and management, the Bar Council of India for law, the Pharmacy Council of India for pharmacy, the Indian Nursing Council for nursing and NCTE for teacher education. Recognition affects higher studies, jobs and licensing.",
      ] },
      { h: "Do not choose only on salaries", p: [
        "Salary numbers shown in advertisements often reflect the highest offer, not the typical one. Look at the skills you will learn, the quality of teaching and the variety of paths the course keeps open. A good fit in a solid college usually beats a trendy course in a weak one.",
      ] },
      { h: "A simple decision process", list: [
        "Shortlist three courses that match your interests and eligibility.",
        "For each, list two or three entrance routes and note the dates.",
        "For each, shortlist five colleges and compare fee, approvals and commute.",
        "Speak to a student or alumnus in each course.",
        "Choose the course first and the college second.",
      ] },
      { p: ["If you would like to talk it through, [contact a counsellor](/contact). We help you compare options; admission itself is decided by the university or college."] },
    ],
    faqs: [
      { q: "Which course is best after 12th Science?", a: "It depends on your interests. B.Tech, BCA, B.Sc, B.Pharm, nursing, BBA and law are all options. Choose by fit, not by popularity." },
      { q: "Which course is best after 12th Commerce?", a: "B.Com, BBA, economics, law and CA or CS routes are common. Pick by whether you prefer accounting, management or law." },
      { q: "Can I switch stream after 12th?", a: "For many courses such as BBA, BJMC, law and BA, any stream is eligible. For B.Tech and medical courses, you need the specific subjects." },
      { q: "Is a degree from a private university valid?", a: "Yes, if the university is established under a state or central Act and recognised by UGC. Verify this on the UGC website." },
    ],
    related: [
      { label: "All courses", href: "/courses" },
      { label: "BBA vs BCA", href: "/guides/bba-vs-bca-which-to-choose" },
      { label: "Entrance exams", href: "/exams" },
      { label: "IPU CET vs JEE Main vs CUET", href: "/guides/ipu-cet-vs-jee-main-vs-cuet" },
    ],
  },
  {
    slug: "scholarships-for-btech-students",
    title: "Scholarships for B.Tech Students: Types, Eligibility and How to Apply",
    short: "Scholarships for B.Tech students",
    description: "An overview of the kinds of scholarships available to engineering students in India: government, institutional, merit-based and need-based, plus a checklist to avoid scams.",
    category: "Fees & Scholarships", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance", "jee"],
    body: [
      { p: [
        "B.Tech fees can be a serious burden for a family, and scholarships can reduce it. This guide explains the common types of scholarships that engineering students look for, who is typically eligible and how to apply safely. We do not list specific amounts, because they change every year and depend on the provider. Read the official terms of each scheme. For scholarship tests run through our network, see our [scholarships page](/scholarships).",
      ] },
      { h: "Types of scholarships", list: [
        "Government scholarships: central and state schemes for students from certain categories (for example SC, ST, OBC, minority or economically weaker sections) or for specific groups such as girls or students with disabilities. They are applied for on official portals.",
        "Institutional merit scholarships: colleges and universities reduce the fee based on entrance rank, board marks or their own test. The rules are published in the prospectus.",
        "Need-based scholarships: offered by colleges, trusts and foundations after reviewing family income.",
        "Private and corporate scholarships: awarded by foundations and companies, often with a competitive selection.",
        "Scholarship tests: some institutions, and educational organisations, run a scholarship test that can give a fee concession at participating colleges.",
      ] },
      { h: "Who is usually eligible?", p: [
        "Eligibility rules vary. Common conditions include a minimum percentage in Class 12 or an entrance rank, a family income limit, citizenship, category certificate and continued academic performance each year. Some scholarships are renewable only if you maintain a minimum CGPA or attendance.",
      ] },
      { h: "Where to look", list: [
        "The National Scholarship Portal and your state's scholarship portal for government schemes.",
        "The admissions page and prospectus of each college for merit and need-based concessions.",
        "The website of the foundation or company offering a private scholarship.",
        "Our [scholarships page](/scholarships) for scholarship tests connected with this network.",
      ] },
      { h: "How to apply: a practical sequence", list: [
        "Prepare documents early: income certificate, category certificate, Class 12 marksheet, bank account in the student's name, Aadhaar and passport photographs. See our [documents checklist](/guides/documents-required-for-ipu-admission).",
        "Note the application window for each scheme and set reminders. Missing a date is the most common reason for rejection.",
        "Fill in the form on the official portal, and keep a copy of the acknowledgement.",
        "Track the application and respond to verification requests promptly.",
        "Renew every year if the scheme allows it.",
      ] },
      { h: "Scholarship vs fee concession vs loan", p: [
        "A scholarship is usually a grant or a fee reduction that you do not repay. A fee concession is a reduction at the college. An education loan must be repaid with interest. Compare the net cost over four years under each option. Our guide to [fee structures](/guides/fee-structure-explained-how-to-compare-colleges) shows how to build that comparison.",
      ] },
      { h: "How to avoid scholarship scams", list: [
        "Never pay a fee to receive a scholarship. Genuine government and institutional scholarships do not ask for a payment to release funds.",
        "Verify the website address. Official government portals end in .gov.in or .nic.in.",
        "Be cautious of messages that promise guaranteed or instant scholarships.",
        "Read the terms for any lock-in, such as an obligation to join a specific college.",
        "Keep your bank and Aadhaar details private and never share OTPs.",
      ] },
      { h: "Improving your chances", list: [
        "A strong entrance rank or Class 12 score improves merit-based offers.",
        "Apply to several schemes, not just one.",
        "Write clear, honest statements where an essay or interview is required.",
        "Maintain good attendance and grades to keep renewals.",
      ] },
      { p: ["We can help you understand which schemes you may qualify for and how to prepare the application, but we cannot award scholarships. [Contact us](/contact) if you would like guidance, and read [how to choose a B.Tech college](/guides/how-to-choose-btech-college-delhi-ncr) to weigh scholarships against other factors."] },
    ],
    faqs: [
      { q: "Can I get a scholarship for B.Tech after Class 12?", a: "Yes, through government schemes, institutional merit or need-based offers and private scholarships, subject to the eligibility of each." },
      { q: "Do scholarships cover the full fee?", a: "Some do, many cover only a portion. Read the terms to see whether hostel and other charges are included." },
      { q: "Is a scholarship test worth it?", a: "It can be, if it is run by a genuine organisation and the concession applies to a college you actually want. Read the terms and verify the participating colleges." },
    ],
    related: [
      { label: "Scholarships", href: "/scholarships" },
      { label: "B.Tech colleges", href: "/colleges/course/btech" },
      { label: "Fee structure explained", href: "/guides/fee-structure-explained-how-to-compare-colleges" },
      { label: "How to choose a B.Tech college", href: "/guides/how-to-choose-btech-college-delhi-ncr" },
    ],
  },
  {
    slug: "delhi-ncr-private-colleges-vs-ipu-colleges",
    title: "Delhi-NCR Private Colleges vs IPU Colleges: How to Compare",
    short: "Private colleges vs IPU colleges",
    description: "A fair comparison of GGSIPU-affiliated colleges and private universities in Delhi-NCR: admission, degree, fees, flexibility, campus and how to decide.",
    category: "Colleges", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance"],
    body: [
      { p: [
        "Students in Delhi-NCR usually choose between two kinds of institutions: colleges affiliated to Guru Gobind Singh Indraprastha University (IPU), and private universities set up under state laws, along with a few deemed universities. Neither category is better in every case. This guide compares them on the factors that matter, so you can shortlist by facts. You can explore both groups in our [college directory](/colleges).",
      ] },
      { h: "How the two models work", p: [
        "An IPU-affiliated college is run by a trust or society and is affiliated to GGSIPU, which sets the syllabus, conducts examinations and awards the degree. A private university is itself a degree-awarding body, established by a state Act and recognised by UGC, and it sets its own syllabus, examinations and admission process. Deemed universities are institutions given that status by the central government and also award their own degrees.",
      ] },
      { h: "Admission", list: [
        "IPU-affiliated colleges: centralised counselling by the university based on entrance scores such as JEE Main or IPU CET, with seat divisions for Delhi-region and outside candidates and reservations. See [the IPU admission process](/guides/ipu-admission-process-2027).",
        "Private universities: usually their own application process, which can include JEE Main or CUET scores, the university's own test, an interview or Class 12 merit. Dates and requirements are specific to each university.",
      ] },
      { h: "Syllabus and exams", p: [
        "At IPU-affiliated colleges, the syllabus and examinations are common across colleges, so students of the same programme study the same papers. Private universities design their own curricula and can revise them faster, which may mean newer electives but also variation in quality. Ask for the semester-wise syllabus either way.",
      ] },
      { h: "Fees", p: [
        "Fees at private institutions in both categories are set by the institution, subject to regulation. Fee levels vary widely within each category, so do not assume that one is cheaper. Compare the total programme fee, including hostel, exam and other charges. Our [fee comparison guide](/guides/fee-structure-explained-how-to-compare-colleges) explains how.",
      ] },
      { h: "Campus, facilities and location", p: [
        "Private universities in Noida, Greater Noida and Gurugram often have large campuses with hostels. IPU-affiliated colleges are spread across Delhi, and several are in compact urban settings. Check what matters to you: hostel, laboratories, sports, library and commute. Our city pages for [Delhi](/colleges/city/delhi) and [Noida](/colleges/city/noida) list colleges by location.",
      ] },
      { h: "Degree recognition", p: [
        "Both a GGSIPU degree and a degree from a UGC-recognised private university are valid for jobs and higher studies. For regulated professions, check the specific council: AICTE for engineering and management, BCI for law, PCI for pharmacy, NCTE for B.Ed and INC for nursing. Confirm the approvals with each regulator.",
      ] },
      { h: "Flexibility", p: [
        "Private universities may offer more flexibility in electives, minors and specialisations, and sometimes in admission dates. IPU-affiliated colleges follow a university-wide calendar. Neither is necessarily better; it depends on whether you prefer structure or choice.",
      ] },
      { h: "Questions to ask any college", list: [
        "Which body awards the degree, and where can I verify that?",
        "Which regulator approvals does my programme have, and are they current?",
        "What is the total fee for all years, and what is the refund policy?",
        "Who are the permanent faculty for my branch?",
        "How do you present placement information: year-wise, with the number of students and company names?",
      ] },
      { h: "How to decide", p: [
        "Create a short list of three IPU-affiliated colleges and three private universities that offer your course. Score each on approvals, admission route, total fee, syllabus, facilities, commute and student feedback, using documents and visits. Then compare scores, not reputations. If you need help in shortlisting, [enquire here](/contact) or start with the [B.Tech](/colleges/course/btech) or [BBA](/colleges/course/bba) lists.",
      ] },
    ],
    faqs: [
      { q: "Are IPU colleges cheaper than private universities?", a: "Not always. Fees vary by college and course in both groups. Compare the total fee in writing." },
      { q: "Is a private university degree equal to an IPU degree?", a: "Both are valid if the institution is recognised. For jobs and higher studies, the programme quality and approvals matter more than the label." },
      { q: "Can I apply to both?", a: "Yes. Many students take IPU counselling and also apply to private universities, keeping a fallback in every round." },
    ],
    related: [
      { label: "IPU colleges", href: "/colleges?group=ipu" },
      { label: "Private colleges", href: "/colleges?group=ncr" },
      { label: "How to choose a B.Tech college", href: "/guides/how-to-choose-btech-college-delhi-ncr" },
      { label: "Fee structure explained", href: "/guides/fee-structure-explained-how-to-compare-colleges" },
    ],
  },
  {
    slug: "bba-vs-bca-which-to-choose",
    title: "BBA vs BCA: Which Course Should You Choose After 12th?",
    short: "BBA vs BCA",
    description: "A clear comparison of BBA and BCA: syllabus, eligibility, entrance exams, careers, higher studies and how to decide between management and computer applications.",
    category: "Courses", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance", "cuet"],
    body: [
      { p: [
        "BBA and BCA are both three-year undergraduate degrees open to students after Class 12, and both lead to a postgraduate degree two years later: MBA for BBA and MCA for BCA. The difference is in what you learn and what kind of work you will enjoy. This guide compares them. You can see colleges offering each on our [BBA](/colleges/course/bba) and [BCA](/colleges/course/bca) pages.",
      ] },
      { h: "What each course teaches", p: [
        "BBA (Bachelor of Business Administration) teaches how organisations work: accounting, economics, marketing, finance, human resources, operations and business communication. Projects, case studies and internships are central.",
        "BCA (Bachelor of Computer Applications) teaches how software is built: programming, data structures, databases, web development, operating systems and networks, with laboratory work and a software project.",
      ] },
      { h: "Eligibility", list: [
        "BBA: Class 12 in any stream, with the minimum aggregate set by the university.",
        "BCA: Class 12, and many colleges prefer or require Mathematics, Computer Science or Informatics Practices. Some accept any stream.",
      ] },
      { h: "Entrance routes", p: [
        "At IPU-affiliated colleges both courses have usually been entered through the university's [IPU CET](/exams/ipu-cet), with separate papers for each programme. Many other universities accept [CUET (UG)](/exams/cuet-ug) scores, their own tests or Class 12 merit. Check the current notice for each college. Our guide [IPU CET vs JEE Main vs CUET](/guides/ipu-cet-vs-jee-main-vs-cuet) gives the wider picture.",
      ] },
      { h: "Skills you will build", list: [
        "BBA: communication, teamwork, presentation, basic finance and an understanding of markets and people.",
        "BCA: logical thinking, programming, problem solving and the ability to build and test applications.",
      ] },
      { h: "Career paths", p: [
        "BBA graduates move into marketing, sales, business development, operations, human resources and finance support roles, or continue to an MBA. BCA graduates move into software development, testing, web development and IT support, or continue to an MCA. Both groups can start their own businesses.",
        "In both cases outcomes depend on the college, your skills and the internships you do. Be cautious about promises of guaranteed placement.",
      ] },
      { h: "Higher studies", list: [
        "After BBA: MBA or PGDM through CAT, MAT, CMAT or the university's test; also finance and analytics master's degrees.",
        "After BCA: MCA, M.Sc in computer science or data science, or an MBA.",
        "Both can pursue professional certifications and civil service exams.",
      ] },
      { h: "BCA vs B.Tech CSE", p: [
        "If you like programming and have Mathematics, you may also consider [B.Tech CSE](/colleges/course/btech-cse). It is a four-year engineering degree with a heavier mathematics and systems component, whereas BCA is a three-year degree focused on applications. Some jobs or government posts specify an engineering degree, so check your target roles.",
      ] },
      { h: "How to decide", list: [
        "Try a free online coding lesson. If you enjoy it for more than an hour, BCA fits better.",
        "Read a business case study or watch a marketing campaign teardown. If it excites you, BBA fits better.",
        "Check your strengths: Mathematics and logic point to BCA, communication and people skills point to BBA, but both need effort in both areas.",
        "Compare the two syllabi of the college you want, not only the course names.",
      ] },
      { p: ["Still undecided? [Talk to a counsellor](/contact) or read [best courses after 12th](/guides/best-courses-after-12th)."] },
    ],
    faqs: [
      { q: "Which has better scope, BBA or BCA?", a: "Both have good scope when done at a quality college with real skill-building. The right choice depends on whether you want a management or a computing career." },
      { q: "Can I do MBA after BCA?", a: "Yes. MBA accepts graduates from any discipline." },
      { q: "Can I do MCA after BBA?", a: "Only if you meet the MCA eligibility, which usually requires Mathematics at Class 12 or graduation level. Check the specific university rule." },
      { q: "Is BCA only for students with Mathematics?", a: "Not always, but many colleges prefer it. Check each college's criteria." },
    ],
    related: [
      { label: "BBA colleges", href: "/colleges/course/bba" },
      { label: "BCA colleges", href: "/colleges/course/bca" },
      { label: "Best courses after 12th", href: "/guides/best-courses-after-12th" },
      { label: "IPU CET", href: "/exams/ipu-cet" },
    ],
  },
  {
    slug: "fee-structure-explained-how-to-compare-colleges",
    title: "College Fee Structure Explained: How to Compare Colleges Fairly",
    short: "Fee structure explained",
    description: "How to read a college fee structure: tuition, hostel, exam and hidden charges, refund rules, per-year increases and a method to compare total cost across colleges.",
    category: "Fees & Scholarships", reviewed: REVIEWED, published: PUBLISHED, readMins: 6, sites: ["guidance", "jee", "cuet"],
    body: [
      { p: [
        "A college's headline fee is rarely the full cost of the programme. Charges appear under many names, increase every year and sometimes depend on your category or admission route. Comparing colleges on a fair basis takes a little work but can save a large amount of money and stress. This guide shows how. For fee details specific to this network, see the [fee structure page](/admission/fee-structure).",
      ] },
      { h: "The components of a typical fee", list: [
        "Tuition fee: the core teaching charge, usually per year or per semester.",
        "Registration, admission or enrolment fee: often one-time.",
        "Examination fee: per semester or per year, sometimes charged by the university.",
        "Development, infrastructure or laboratory fee.",
        "Library, sports, activity or technology fee.",
        "Hostel and mess charges, plus a security deposit.",
        "Transport fee, if the college provides buses.",
        "Caution money, usually refundable.",
      ] },
      { h: "Ask for the fee in writing", p: [
        "Ask the college for a year-wise fee schedule for the whole programme, covering every item above, along with the dates of payment. A written statement protects you from surprises. Approximate fees on our college pages come from official sources, but they are only indicative and may not include all items.",
      ] },
      { h: "Watch for annual increases", p: [
        "Many colleges revise fees each year. Ask what increase to expect, whether it is fixed or discretionary and whether it is mentioned in the prospectus. A college that looks cheaper in year one can cost more by year four.",
      ] },
      { h: "Understand the refund policy", p: [
        "Ask how much is refunded if you withdraw at different stages: before counselling ends, after seat allotment, after classes start. Regulators and universities publish rules on refund in many cases, and the details are in the prospectus or information bulletin. Keep every receipt and ask for a refund timeline in writing.",
      ] },
      { h: "Build a total-cost table", p: [
        "Make a table with one row per college and columns for each year. Add each fee item for each year, then total the programme. Add living costs: hostel or rent, travel, books and equipment. Subtract confirmed scholarships. Compare the totals, then compare what you receive for them.",
      ] },
      { h: "Compare value, not only price", list: [
        "Approvals and affiliation: a cheaper unapproved programme is not a saving.",
        "Faculty and labs: ask how many permanent teachers and what equipment.",
        "Admission route and seat security.",
        "Internship and placement support described in writing, not promised verbally.",
      ] },
      { h: "Government quota, management quota and scholarships", p: [
        "Some colleges offer different fee levels for different seat categories. Check which category your seat belongs to, because it can change the fee and the refund rules. Also check scholarship terms: some require you to maintain a minimum CGPA. Our guide on [scholarships for B.Tech students](/guides/scholarships-for-btech-students) lists typical options.",
      ] },
      { h: "Education loans", p: [
        "If you plan to use an education loan, compare interest rates, the moratorium period and the processing fee, and borrow only what you need. Public-sector banks and the government scheme portals publish their terms. Treat loan EMIs as part of the total cost.",
      ] },
      { h: "Red flags", list: [
        "Pressure to pay a large amount immediately to hold a seat.",
        "Payments requested to a personal account instead of the college or university.",
        "Refusal to provide a written fee schedule or receipt.",
        "Promises of guaranteed placement tied to a fee.",
      ] },
      { p: ["Want help comparing two or three colleges? [Send us an enquiry](/contact) and use our [city pages](/colleges/city/delhi) and [course pages](/colleges/course/btech) to shortlist first."] },
    ],
    faqs: [
      { q: "Why do colleges show different fees for the same course?", a: "Because of different charges included, seat categories and yearly increases. Compare the full programme fee in writing." },
      { q: "Is hostel fee included in the tuition fee?", a: "Usually not. It is charged separately along with a mess or security deposit." },
      { q: "Can colleges increase fees mid-course?", a: "Many revise fees annually within limits set by regulation or university rules. Ask about it before admission." },
      { q: "Where can I find the official fee?", a: "In the college prospectus, the university bulletin and the college's admission notice. Our listings show approximate figures with their sources." },
    ],
    related: [
      { label: "Fee structure", href: "/admission/fee-structure" },
      { label: "Scholarships for B.Tech", href: "/guides/scholarships-for-btech-students" },
      { label: "Private vs IPU colleges", href: "/guides/delhi-ncr-private-colleges-vs-ipu-colleges" },
      { label: "Browse colleges", href: "/colleges" },
    ],
  },
];
