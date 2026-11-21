import type { SiteKey } from "@/sites/types";

export type PostBlock = { h?: string; p?: string[]; list?: string[] };
export type Post = {
  slug: string;
  type: "news" | "blog";
  title: string;
  excerpt: string;
  date: string; // ISO
  category: "Admission Guide" | "Counselling" | "Scholarship Test" | "Career Guidance" | "IPU" | "Colleges";
  sites: SiteKey[];
  readMins: number;
  body: PostBlock[];
};

export const POSTS: Post[] = [
  {
    slug: "how-to-choose-a-college-in-delhi-ncr", type: "blog",
    title: "How to choose a college in Delhi-NCR: a practical checklist",
    excerpt: "Eight questions to ask before you shortlist an IPU-affiliated or NCR private college.",
    date: "2026-10-12", category: "Admission Guide", sites: ["guidance", "jee", "cuet"], readMins: 4,
    body: [
      { p: ["Choosing a college is one of the biggest decisions after Class 12. Brand names and advertisements can be misleading, so it helps to follow a simple checklist and verify each point from official sources."] },
      { h: "Questions to ask before you shortlist", list: [
        "Is the programme approved by the relevant regulator (AICTE, BCI, PCI, NCTE) and affiliated to the university it claims?",
        "Is the college affiliated to GGSIPU, or is it a private university established under a State Act? Check the university's own list.",
        "Which entrance score does the college accept, and what is the admission process for your category?",
        "What is the complete fee for all years, including hostel, exam and other charges? Ask for it in writing.",
        "Who are the permanent faculty, and what labs and facilities exist for your branch?",
        "How easy is the commute from where you live, or what are the hostel arrangements?",
        "What do current students and alumni say? Speak to two or three of them directly.",
        "Are placement claims backed by named companies and year-wise lists rather than a single headline number?",
      ] },
      { h: "A note on cut-offs and rankings", p: ["Cut-offs change every year and differ by branch and category. Always use the latest official counselling documents instead of numbers shared on social media."] },
    ],
  },
  {
    slug: "ggsipu-cuet-for-btech-what-students-should-know", type: "news",
    title: "GGSIPU and CUET for B.Tech: what students should know",
    excerpt: "A plain-language summary of the GGSIPU notification on accepting CUET scores for B.Tech admission.",
    date: "2026-01-26", category: "Admission Guide", sites: ["guidance", "jee"], readMins: 3,
    body: [
      { p: ["Guru Gobind Singh Indraprastha University (GGSIPU) issued a notification on 24 January 2026 regarding the acceptance of CUET scores for admission to B.Tech programmes. Because the rules, subject combinations and counselling schedule can change, read the official notice on ipu.ac.in before acting."] },
      { h: "What you should do", list: ["Open the notification on the official GGSIPU website and read the eligibility and subject requirements.", "Check the CUET (UG) registration and test-subject requirements published by NTA.", "Keep your Class 12 documents and category certificates ready.", "Register for the university counselling when the schedule is announced."] },
      { p: ["Our counsellors can help you understand the process, but admission is always decided by the university and its counselling authority."] },
    ],
  },
  {
    slug: "documents-checklist-for-college-admission", type: "blog",
    title: "Documents checklist for college admission",
    excerpt: "Keep these documents ready, in original and scanned form, before counselling begins.",
    date: "2026-08-20", category: "Counselling", sites: ["guidance", "jee", "cuet"], readMins: 3,
    body: [
      { p: ["Delays in document verification are one of the most common reasons students lose time during counselling. Prepare the following early."] },
      { list: ["Class 10 and Class 12 marksheets and passing certificates", "Entrance exam scorecard and admit card", "Aadhaar card and other photo identity", "Category, EWS or PwD certificate, if applicable", "Domicile / residence proof where required", "Recent passport-size photographs and a scanned signature", "Migration and transfer certificates (as applicable)", "Bank account details of a parent or guardian for fee-related communication"] },
      { p: ["Make two photocopies and one clearly scanned PDF of each document. Check that your name and date of birth match across all documents; correct any mismatch before the counselling window."] },
    ],
  },
  {
    slug: "how-to-prepare-for-the-scholarship-test", type: "blog",
    title: "How to prepare for a scholarship test in 90 minutes a day",
    excerpt: "A realistic study routine for a 3-hour, 90-question objective test.",
    date: "2026-09-05", category: "Scholarship Test", sites: ["jee", "cuet"], readMins: 4,
    body: [
      { p: ["A 90-question objective test rewards accuracy and time management. Rather than long, irregular study sessions, a short daily routine works better for most students."] },
      { h: "A simple weekly plan", list: ["Days 1 to 4: revise one section at a time and solve topic-wise practice questions.", "Day 5: attempt a timed sectional test and note every mistake.", "Day 6: take a full-length 3-hour mock test.", "Day 7: review mistakes and rest."] },
      { h: "Test-day habits", list: ["Spend about two minutes per question on average and skip the ones that stall you.", "Attempt the sections you are strongest in first.", "Leave the last ten minutes to review marked questions."] },
      { p: ["The marking scheme and any negative marking will be published by the organisers. Read the instructions carefully when they are announced."] },
    ],
  },
  {
    slug: "counselling-round-by-round-guide", type: "blog",
    title: "Understanding counselling rounds: registration, choice filling and seat allotment",
    excerpt: "What usually happens in each stage of university counselling, and common mistakes to avoid.",
    date: "2026-07-14", category: "Counselling", sites: ["guidance", "jee", "cuet"], readMins: 4,
    body: [
      { p: ["Most university counselling processes follow the same broad stages. The exact dates, fees and rules are published by the university each year."] },
      { h: "Typical stages", list: ["Registration and fee payment for counselling", "Document upload and verification", "Choice filling, where you rank colleges and branches in order of preference", "Seat allotment based on merit and the choices you filled", "Reporting to the allotted college, document verification and fee payment", "Later or stray rounds for remaining seats"] },
      { h: "Common mistakes", list: ["Filling too few choices.", "Putting a preferred branch below a less preferred college without thinking it through.", "Missing the reporting deadline after an allotment.", "Relying on unofficial sources for dates and fees."] },
    ],
  },
  {
    slug: "choosing-between-engineering-and-management-after-class-12", type: "blog",
    title: "Engineering, BBA, BCA or Law: matching a course to your interests",
    excerpt: "A short framework to compare programmes before you apply.",
    date: "2026-06-02", category: "Career Guidance", sites: ["guidance", "cuet"], readMins: 3,
    body: [
      { p: ["There is no single best course. A good decision comes from combining your interests, your strengths and the practical realities of cost and location."] },
      { h: "Three questions to ask yourself", list: ["Which subjects do I enjoy enough to study for three or four years?", "What kind of work do I see myself doing five years from now?", "What is the full cost of the programme for my family, and is it manageable?"] },
      { p: ["Speak to people who work in the field, read the curriculum of the programme and compare at least three institutions before deciding."] },
    ],
  },
  {
    slug: "ipu-admission-guide-step-by-step", type: "blog",
    title: "IPU admission guide: a step-by-step overview for first-time applicants",
    excerpt: "From checking eligibility to reporting at the allotted college: how admission to GGSIPU-affiliated colleges usually works.",
    date: "2026-11-10", category: "IPU", sites: ["guidance", "jee", "cuet"], readMins: 5,
    body: [
      { p: ["Guru Gobind Singh Indraprastha University (GGSIPU, commonly called IPU) is a state university in Delhi. Most students apply to its affiliated colleges through the university's centralised admission and counselling process. The details change every year, so treat this article as a map and the official website, ipu.ac.in, as the source of truth."] },
      { h: "Step 1: Pick a programme and check eligibility", p: ["Each programme has its own eligibility: required subjects in Class 12, minimum marks and, for some programmes, an entrance score. Read the admission brochure or bulletin for the year you are applying."] },
      { h: "Step 2: Understand which entrance score is used", p: ["Some programmes are admitted on a national or university entrance score and others on Class 12 marks. For example, GGSIPU issued a notification on 24 January 2026 about accepting CUET scores for B.Tech. Confirm the rule for your programme on the official notice."] },
      { h: "Step 3: Register on the official portal", list: ["Create your account with your own email address and mobile number.", "Fill in personal and academic details exactly as on your documents.", "Upload photograph, signature and documents in the format asked.", "Pay the application fee shown on the official portal."] },
      { h: "Step 4: Counselling and choice filling", p: ["When counselling opens, you register again for the counselling stage, fill in your preferred colleges and programmes in order of priority and wait for seat allotment. Fill as many realistic choices as you are happy with."] },
      { h: "Step 5: Report and confirm", p: ["After allotment, pay the prescribed fee, download the allotment letter and report to the college with original documents within the deadline. Missing the reporting date can cost you the seat."] },
      { h: "Where we can help", p: ["Our counsellors can explain each stage and help you plan documents and deadlines. Admission and seat allotment are decided only by the university and its counselling authority."] },
    ],
  },
  {
    slug: "cuet-vs-ipu-cet-which-score-matters", type: "blog",
    title: "CUET vs IPU CET: which entrance score matters for you?",
    excerpt: "A plain comparison of the two entrance routes, and why you should check the official notice for your programme.",
    date: "2026-11-05", category: "IPU", sites: ["guidance", "jee", "cuet"], readMins: 4,
    body: [
      { p: ["Students often ask whether they need CUET, the IPU CET, or both. There is no single answer, because the entrance route depends on the programme and on the year. Here is how to think about it."] },
      { h: "The two exams in short", list: ["CUET (UG) is a national entrance test conducted by the National Testing Agency (NTA). Many central and participating universities use its scores.", "IPU CET is an entrance test that GGSIPU has conducted for some of its programmes. Whether it is held for a programme in a given year is announced by the university."] },
      { h: "What can change from year to year", list: ["Which programmes use an entrance score and which use Class 12 marks.", "Which entrance score is accepted, for example the 24 January 2026 GGSIPU notification on CUET scores for B.Tech.", "Subject combinations, weightage and counselling schedule."] },
      { h: "How to decide", list: ["List the two or three programmes you want.", "Open the official admission brochure or notice for each and note the accepted entrance exam.", "Register for the exam(s) required by your shortlist. If more than one route is allowed, check which one gives you more choices.", "Keep a note of registration deadlines from NTA and the university."] },
      { p: ["Do not rely on forwarded messages for these rules. Always confirm on nta.ac.in, cuet.nta.nic.in and ipu.ac.in."] },
    ],
  },
  {
    slug: "documents-class-12-appearing-vs-passed", type: "blog",
    title: "Documents for admission: Class 12 appearing vs passed",
    excerpt: "Which documents to upload if your Class 12 result is not out yet, and what changes once you have passed.",
    date: "2026-10-28", category: "Counselling", sites: ["guidance", "jee", "cuet"], readMins: 3,
    body: [
      { p: ["Many applications are filled while Class 12 is still going on. The document list is slightly different in that case."] },
      { h: "If you are appearing in Class 12", list: ["Class 11 marksheet and Class 10 marksheet.", "Board exam admit card or a school bonafide certificate as provisional proof.", "Photo identity proof, photograph and signature.", "Submit the Class 12 marksheet as soon as the result is declared. Admission is confirmed only if you meet the eligibility."] },
      { h: "If you have passed Class 12", list: ["Class 12 marksheet and passing certificate.", "Class 10 marksheet or certificate.", "Photo identity proof, photograph and signature.", "Entrance scorecard, category certificate, domicile or migration certificate where applicable."] },
      { p: ["In both cases, make sure the name, date of birth and parent names are the same across documents."] },
    ],
  },
  {
    slug: "scholarship-test-basics-what-to-check", type: "blog",
    title: "Scholarship test basics: what to check before you apply",
    excerpt: "Questions every student should ask about any admission cum scholarship test, including ours.",
    date: "2026-11-15", category: "Scholarship Test", sites: ["guidance", "jee", "cuet"], readMins: 4,
    body: [
      { p: ["Scholarship tests can be a useful way to reduce the cost of education, but they differ widely. Before you pay an application fee, check the following."] },
      { h: "Questions to ask", list: ["Who conducts the test, and is it a government exam or a private one? Private tests are not the same as JEE Main, CUET (UG) or any exam run by the NTA.", "What are the scholarship slabs, and are they published in writing? If they are not yet announced, expect a clear 'To be announced' rather than a promise.", "Which institutes honour the scholarship, and for which programmes?", "Is the scholarship valid for all years of the course or only the first year, and what conditions apply?", "What is the fee, and what is the refund policy?"] },
      { h: "Our two tests", p: ["Our group runs the JEE Scholarship (B.Tech, jeescholarship.com) and the CUET Scholarship (UG, cuetscholarship.com). Both are private, merit-based tests; scholarships and admission are not guaranteed. See the Scholarships page for details."] },
      { h: "Keep your admission plans independent", p: ["Do not skip official entrance exams or counselling because of a private scholarship test. Treat it as an additional opportunity."] },
    ],
  },
  {
    slug: "jee-scholarship-test-syllabus-overview", type: "blog",
    title: "JEE Scholarship test: syllabus and pattern overview",
    excerpt: "What the 3-hour, 90-question test covers and how to organise your revision across Physics, Chemistry and Mathematics.",
    date: "2026-11-12", category: "Scholarship Test", sites: ["jee"], readMins: 3,
    body: [
      { p: ["The Joint Entrance Exam Admission cum Scholarship Test is a private, online test of 90 multiple-choice questions in 3 hours. Its syllabus follows the JEE Main syllabus. It is not JEE Main or JEE Advanced and is not conducted by the NTA."] },
      { h: "Subjects", list: ["Physics: mechanics, thermodynamics, electricity and magnetism, optics and modern physics.", "Chemistry: physical, inorganic and organic chemistry.", "Mathematics: algebra, coordinate geometry, calculus, vectors and 3D, probability and statistics."] },
      { h: "How to revise", list: ["Start from the NCERT Class 11 and 12 textbooks and make short formula notes.", "Solve topic-wise MCQs, then timed sets.", "Use the demo mock test on the examination portal to get used to the interface and timer."] },
      { p: ["The marking scheme, dates and scholarship slabs are To be announced. Read the instructions on your admit card carefully when they are published."] },
    ],
  },
  {
    slug: "btech-admission-routes-in-delhi-ncr", type: "blog",
    title: "B.Tech admission routes in Delhi-NCR: what to know",
    excerpt: "Entrance scores, counselling and private university routes explained simply, with pointers to official sources.",
    date: "2026-11-08", category: "Admission Guide", sites: ["guidance", "jee"], readMins: 4,
    body: [
      { p: ["B.Tech admission in Delhi-NCR happens through several routes. Which one applies depends on the institution."] },
      { h: "Common routes", list: ["University counselling for affiliated colleges (for example GGSIPU), based on the entrance score that the university accepts for that year.", "National counselling for central and centrally funded institutes, based on JEE Main.", "Direct admission or institute-level tests at private universities, as per their own notices."] },
      { h: "What to do", list: ["Shortlist institutes and note the exact entrance exam each accepts.", "Verify AICTE approval and university affiliation on official websites.", "Keep Class 12 Physics, Chemistry and Mathematics eligibility in mind.", "Ask for the complete fee for all years in writing."] },
      { p: ["Rules change every year. Use the Notices page and the official websites for current information."] },
    ],
  },
  {
    slug: "cuet-scholarship-test-sections-explained", type: "blog",
    title: "CUET Scholarship test: the three sections explained",
    excerpt: "Verbal ability, quantitative aptitude and data interpretation: what each section checks and how to practise.",
    date: "2026-11-12", category: "Scholarship Test", sites: ["cuet"], readMins: 3,
    body: [
      { p: ["The Common University Admission cum Scholarship Test is a private, online test of 90 multiple-choice questions in 3 hours. It is not the CUET (UG) conducted by the NTA."] },
      { h: "The three sections", list: ["Verbal Ability and Reading Comprehension: passages, vocabulary, grammar and sentence correction.", "Quantitative Aptitude and Logical Reasoning: arithmetic, algebra basics, series and syllogisms.", "Data Interpretation and Logical Reasoning: tables, graphs, data sufficiency and puzzles."] },
      { h: "Practice tips", list: ["Read one editorial or article daily and note unfamiliar words.", "Revise Class 8 to 10 mathematics formulas and practise mental arithmetic.", "Attempt the demo mock test on the examination portal to practise managing time."] },
      { p: ["The marking scheme, dates and scholarship slabs are To be announced."] },
    ],
  },
  {
    slug: "ug-courses-after-class-12-bba-bca-bcom", type: "blog",
    title: "UG courses after Class 12: BBA, BCA, B.Com, BA and B.Sc compared",
    excerpt: "A short comparison to help you choose an undergraduate programme that suits your strengths.",
    date: "2026-11-03", category: "Career Guidance", sites: ["guidance", "cuet"], readMins: 3,
    body: [
      { p: ["Undergraduate programmes differ in subjects, skills and what you can do next. Here is a quick view."] },
      { h: "At a glance", list: ["BBA: management basics, marketing, finance and HR; leads to MBA or entry-level business roles.", "BCA: programming, databases and software development; leads to MCA or IT roles.", "B.Com: accounting, taxation and finance; leads to CA, CMA, M.Com or finance roles.", "BA: humanities and social sciences with many specialisations; suits civil services, media and teaching paths.", "B.Sc: science subjects with a research or technical focus."] },
      { p: ["Check the eligibility and entrance requirement for each programme and compare the complete fee before deciding."] },
    ],
  },
];

export function postsForSite(key: SiteKey) {
  return POSTS.filter((p) => p.sites.includes(key)).sort((a, b) => b.date.localeCompare(a.date));
}
export function getPost(slug: string) {
  return POSTS.find((p) => p.slug === slug);
}
