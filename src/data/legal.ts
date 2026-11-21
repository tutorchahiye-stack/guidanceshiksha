import type { SiteConfig } from "@/sites/types";

export type LegalKind = "privacy-policy" | "terms-and-conditions" | "refund-policy" | "disclaimer";
export type LegalSection = { h: string; p?: string[]; list?: string[] };
export type LegalDoc = { title: string; description: string; updated: string; sections: LegalSection[] };

export const LEGAL_UPDATED = "21 November 2026";

// Content below is taken from the three live sites (guidanceshiksha.com, jeescholarship.com,
// cuetscholarship.com), with spelling/grammar/formatting corrected only. Each site has its own text.
// Sources used: Guidance privacy/terms/refund pages + footer disclaimer; JEE privacy/terms/refund pages;
// CUET privacy/terms/refund pages + disclaimer page.
// TODO(owner): Guidance source Terms say consultancy fees are refundable after GST deduction (18% in one clause,
// 10% in another) while the Guidance refund page says no refund under any circumstances. Source wording kept; please reconcile.
// TODO(owner): JEE/CUET live sites publish no grievance officer or support email; only the office address and phone are shown.

type Ctx = { name: string; entity: string; email: string; phone: string; address: string };

function ctx(site: SiteConfig): Ctx {
  const guidance = site.key === "guidance";
  return {
    name: site.name,
    entity: site.legalEntity,
    email: guidance ? "gipsm2019@gmail.com" : site.contact.emails[0] ?? "",
    phone: guidance ? "+91 88262 52305" : "+91 98211 00625",
    address: "Site-1, 613, 2nd Floor, Vikas Puri, New Delhi - 110018",
  };
}

const SCHOLARSHIP_PRIVACY = (n: string, entity: string, c: Ctx): LegalSection[] => [
  { h: "Introduction", p: [`At ${n}, your privacy is of utmost importance to us. This privacy policy outlines the information we collect, why we collect it, how we use it, and the measures we take to protect your data. By using our website, you agree to the terms outlined in this privacy policy.`] },
  { h: "1. Information We Collect", p: ["We collect information directly from users through application forms and other interactions with the website. The types of information collected include, but are not limited to:"], list: ["Personal Information: Name, email address, contact number, residential address and date of birth.", "Academic Information: Educational qualifications and details necessary for the scholarship process.", "Technical Information: IP address, browser type, operating system and other data collected automatically when you interact with our site."] },
  { h: "2. Why We Collect Information", p: ["The information we collect is used for:"], list: ["Processing scholarship applications and verifying eligibility.", "Providing personalised and relevant content to enhance user experience.", "Administering and improving the functionality of the website.", "Communicating updates, results and important announcements related to the scholarship.", "Analysing user behaviour to improve our services."] },
  { h: "3. Protection of Your Data", p: ["We take stringent measures to protect your data from unauthorised access, alteration, disclosure or destruction. These measures include:"], list: ["Using secure servers and encrypted connections to safeguard data transmissions.", "Limiting access to sensitive information to authorised personnel only.", "Regularly updating our security practices and protocols to combat evolving threats."] },
  { h: "4. Sharing of Information", p: [`${n} does not sell, rent or trade your personal information with third parties. Your data may be shared only under the following circumstances:`], list: ["With Service Providers: Third-party service providers who assist us in processing applications, hosting the website or conducting the examination.", "Legal Compliance: When required by law, regulation or legal process to disclose information.", "Consent: With your explicit consent for any other purpose."] },
  { h: "5. Use of IP Address and Cookies", list: ["IP Address: We collect IP addresses to help diagnose server issues, analyse trends and gather demographic data. This information is not linked to personally identifiable data.", "Cookies: Our website uses cookies to enhance user experience by storing preferences and tracking user behaviour. You can choose to disable cookies through your browser settings; however, this may limit the functionality of our site."] },
  { h: "6. Links to Other Websites", p: ["Our website may contain links to third-party websites for additional resources or services. Please note:"], list: [`${n} is not responsible for the privacy practices or content of these external websites.`, "We encourage users to read the privacy policies of linked websites to understand how they handle user information."] },
  { h: "7. Retention of Data", p: ["We retain your information for as long as necessary to fulfil the purposes outlined in this policy or as required by law. Once the information is no longer required, we securely delete or anonymise it."] },
  { h: "8. Changes to This Policy", p: [`${n} reserves the right to update this privacy policy periodically to reflect changes in practices, services or legal requirements. Any updates will be posted on this page. We encourage users to review this policy regularly to stay informed about how we protect their information.`] },
  { h: "9. Contact Us", p: ["If you have any questions or concerns about this privacy policy, please feel free to contact us. We are committed to addressing your queries and ensuring your privacy is respected.", `${entity}, ${c.address}.`], list: [`Phone: ${c.phone}`, ...(c.email ? [`Email: ${c.email}`] : [])] },
  { h: "Acknowledgment of Policy", p: [`By using the ${n} website, you acknowledge that you have read, understood and agreed to the terms of this privacy policy.`] },
];

const SCHOLARSHIP_TERMS = (n: string, portal: string, short: string, c: Ctx, seats: string): LegalSection[] => [
  { h: "Acceptance of Terms", p: [`By registering or using our website, you agree to the following terms and conditions. Please read them carefully before registration. We encourage all applicants to thoroughly review these terms and conditions before applying for the ${n} Examination. By registering and submitting your application, you acknowledge and agree to abide by these terms.`] },
  { h: "1. Introduction", p: [`${portal} is an online education-cum-scholarship assistance portal that helps students to apply for scholarships and admission guidance based on their academic performance. It is a privately managed portal and has no direct affiliation with any government body or university.`] },
  { h: "2. Registration", p: ["Students can register online by paying a non-refundable registration fee. The registration allows students to participate in scholarship-based evaluation and suggested college admission support. Students must provide accurate information during registration. Misleading or false information may result in cancellation of registration."] },
  { h: "3. Eligibility and Scholarships", p: [`The ${short} portal operates as an Admission-cum-Scholarship platform, where students can apply for admission under scholarship-based opportunities. The scholarships offered on this portal are sponsored by the respective listed colleges that are partnered with our platform. ${seats}`] },
  { h: "Website Guidelines", list: ["No Refund Policy: The application/registration fee is non-refundable, irrespective of whether the candidate appears for the examination. All payments made are non-refundable, except in rare cases of duplicate transaction.", "Form Submission: Once the application form is submitted and the fees are paid, no changes, cancellations or deferments are permitted.", "Mandatory Details: Candidates must provide accurate details, including their name, email address, contact number, schooling information, address, academic marks and parents' contact information during registration.", "Data Deletion Option: Candidates have the right to request deletion of their account and personal data from our website."] },
  { h: "Limitation of Liability", p: [`${portal} acts only as an intermediary for connecting students with scholarship and admission opportunities. We are not responsible for:`], list: ["Admission denial by any institution.", "Misrepresentation by third-party colleges or institutes.", "Internet or technical failures during registration or payment."] },
  { h: "Additional Terms and Conditions", list: ["1. Terms of Use: We reserve the right to modify or remove any content, information or documents on the website at our sole discretion.", `2. Indemnification: By using this site, you agree to indemnify and hold harmless the ${n} team, its partners and affiliates from any liability, claims or expenses resulting from your violation of these terms or misuse of the website.`, "3. Non-Transferable Rights: Your right to use the website and any associated credentials, including your password and account, is non-transferable.", "4. Disclaimer: The information and services provided on the website are on an \"as-is\" basis and may contain errors or inaccuracies. We disclaim liability for any damages resulting from the use of the website, including loss of data or profits.", "5. Use of Information: You authorise us to use the information you provide, consistent with our Privacy Policy.", "6. Links to Other Websites: Our website may contain links to third-party websites. We are not responsible for the content, accuracy or reliability of these websites. Accessing them is at your own risk.", "7. Information and Press Releases: While we strive to ensure the accuracy of information and press releases on our website, we do not guarantee updates to such materials."] },
  { h: "Contact", p: [`${c.entity}, ${c.address}.`], list: [`Phone: ${c.phone}`, ...(c.email ? [`Email: ${c.email}`] : [])] },
];

const SCHOLARSHIP_REFUND = (n: string, site: string, c: Ctx): LegalSection[] => [
  { h: "Introduction", p: [`At ${n} Examination, we strive to provide equal opportunities for all applicants and maintain the integrity of our application and scholarship process. By submitting your application and making the payment, you agree to abide by the following terms and conditions regarding refunds.`] },
  { h: "1. No Refund Policy", p: ["Strict No Refund Clause: Once the application form is submitted and the payment is successfully processed, under no circumstances will a refund be provided. This applies to all cases, including but not limited to:"], list: ["The candidate's inability to appear for the examination for any reason.", "The candidate not qualifying for the scholarship.", "The candidate not securing admission to any institution, regardless of the reason."] },
  { h: "Irrevocable Process", p: ["The application process is final, and no requests for cancellation, deferment or withdrawal will be entertained after submission."] },
  { h: "2. Non-Transferable Application", p: ["The application and associated fees are non-transferable. Candidates cannot transfer their application or payment to another individual or examination under any circumstances."] },
  { h: "3. Payment Confirmation", p: ["Candidates are required to carefully review all details before submitting the application form and making the payment. Once payment is confirmed:"], list: ["No corrections, alterations or cancellations will be allowed.", "All payments made are considered final and non-reversible."] },
  { h: "4. Force Majeure", p: ["The no-refund policy applies even in situations beyond the applicant's control, such as:"], list: ["Natural disasters, pandemics or other force majeure events.", "Technical issues, personal emergencies or other unforeseen circumstances."] },
  { h: "5. Applicant's Responsibility", p: ["By proceeding with the application, the applicant acknowledges that:"], list: ["They have thoroughly read and understood the refund policy.", "They accept that no refund or cancellation request will be considered under any circumstances.", "They are responsible for ensuring their availability and eligibility for the examination."] },
  { h: "6. Legal Compliance", p: ["This refund policy is governed by applicable laws in India and aligns with the rules and regulations of online transactions.", "Any disputes or claims arising from this policy will be subject to the jurisdiction of courts located in Delhi High Court."] },
  { h: "7. Important Advisory", p: ["Candidates are strongly advised to double-check all details and ensure their commitment to appear for the examination before making the payment.", "No exceptions will be made to this refund policy for any reason."] },
  { h: "Acceptance of Policy", p: ["By submitting the application form and completing the payment, the applicant confirms their acceptance of this Refund Policy. They also agree that they will not seek a refund under any circumstances, whether directly or indirectly.", "For further assistance or inquiries, please contact our support team. However, note that inquiries regarding refunds will not be entertained.", "This refund policy is final and binding."] },
  { h: "Disclaimer", p: [`${site} is a private educational guidance portal.`, "It is not affiliated with the National Testing Agency or any government authority.", "Scholarships and admissions are processed based on internal criteria and do not guarantee admission to any specific college."] },
  { h: "Ownership", p: [`The official website for the ${n} Examination is ${site.toLowerCase()}. The website is owned and managed by ${c.entity}.`] },
];

function guidanceDoc(kind: LegalKind, c: Ctx): LegalDoc {
  const n = "Guidance Shiksha";
  const grievance: LegalSection = {
    h: "Grievance Officer",
    p: [`If you have any query or question regarding this privacy policy or the protection of your personal data, kindly contact ${c.entity}, Manager/Grievance Officer, at the details below.`],
    list: [`${c.entity}`, `Email: ${c.email}`, `Phone: ${c.phone}`, `Address: ${c.address}`],
  };
  const disclaimerText =
    "Guidance Shiksha is solely intended for educational purposes. We do not engage in marketing any products or services. Our platform is dedicated to providing guidance, information and resources to support educational endeavours. Whatever information is given on the Guidance Shiksha portal is for information only. It has not been used for any publicity or dissemination purpose, and neither should anyone use it so. We do not endorse or promote any specific products, brands or services. Users are encouraged to verify information independently and consult relevant professionals for specific advice or recommendations. Guidance Shiksha holds no liability for any actions taken based on the information provided on our platform.";
  switch (kind) {
    case "privacy-policy":
      return {
        title: "Privacy Policy",
        description: `How ${n}, operated by ${c.entity}, collects, uses and protects your personal information.`,
        updated: LEGAL_UPDATED,
        sections: [
          { h: "Introduction", p: [`We are ${c.entity} (referred to as "GIPSM TI Private Limited"), working with affiliated companies in India that are committed to respecting online privacy and recognise the need for appropriate protection and management of personal information under applicable data protection laws and regulations. Guidanceshiksha.com is the brand name of ${c.entity}.`, "This policy is subject to the terms of the site guidanceshiksha.com and applies to everyone who registers on the platform provided by guidanceshiksha.com. It covers the information that guidanceshiksha.com receives in connection with its services, including, but not limited to, contact information of individuals associated with guidanceshiksha.com, such as partner universities, colleges and institutes."] },
          { h: "Information we collect", p: ["We collect information about you and use it to provide better services to all users. We may collect, but are not limited to, the following:"], list: ["Bank details, passport details (to assist with study-abroad programmes) and medical information.", "Your profile information, including, but not limited to, your educational background."] },
          { h: "Sharing of information", list: ["Guidanceshiksha.com does not intend to transfer personal information to third parties without your consent, except where the transfer is required to provide the relevant services or for legal purposes.", "Guidanceshiksha.com does not rent, sell or share personal information about you with other people or non-affiliated companies, except to provide the products or services you have requested, when we have your permission, or under the following circumstances.", `We provide information only to trusted partners who work on behalf of ${c.entity} under confidentiality agreements. These companies use your personal information only to help guidanceshiksha.com communicate with you, and they do not have any independent right to share this information.`, "We may respond to any legal process or court order, or establish legal rights or defend legal claims."] },
          { h: "Social media", p: ["Guidanceshiksha.com operates different channels, pages and accounts on some social media sites to inform and assist you. Guidanceshiksha.com monitors and records these interactions, and requests that you communicate with guidanceshiksha.com through such social media sites. Please do not post sensitive personal data, including special categories of personal data such as racial or ethnic origin, political opinions, religious beliefs, trade union membership, genetic or biometric data, sexual orientation or sex life, criminal convictions and offences, or national identification numbers.", "This company is not responsible for any information on those sites other than the information posted by its employees on its behalf. Guidanceshiksha.com is responsible only for its own use of the personal data received through linked sites."] },
          { h: "Changes to this policy", p: ["Guidanceshiksha.com reserves the right to change or modify this policy at any time. Changes take effect from the date of such update, change or modification."] },
          { h: "Disclaimer", p: ["\"Guidance Shiksha is an independent admission guidance platform and is not affiliated with or authorised by any university or college.\"", "\"All admissions are strictly based on merit, entrance examination rank, eligibility criteria, seat availability and university/college norms. Guidance Shiksha provides counselling and admission guidance only and does not guarantee admission.\"", "Guidanceshiksha.com is not liable for any damage or loss sustained for any reason by any disclosure of information, or by sending users' account information in relation to the credit card verification process.", "Guidanceshiksha.com is not responsible for omissions or inaccuracies in any information disclosed, whether or not in pursuance of legal process or otherwise.", "Guidanceshiksha.com does not store any details of credit and debit cards, and does not ask for such details during the registration process."] },
          grievance,
        ],
      };
    case "terms-and-conditions":
      return {
        title: "Terms and Conditions",
        description: `The terms that apply when you use ${n} and its services.`,
        updated: LEGAL_UPDATED,
        sections: [
          { h: "Introduction", p: [`These terms and conditions, with all legal notices, are located on the main website www.guidanceshiksha.com, which is owned and operated by ${c.entity} (hereafter "the company").`, "The application and website of this company are termed the platform guidanceshiksha.com. It is the place from which the company provides education-related services, and your access to and use of the platform, and of any other website through which it makes its services available (the \"site\"), is governed by these terms.", "If you access or download anything from this platform, you accept and agree to comply with these terms and the privacy policy. If you do not understand or do not agree to all of these terms and conditions and the privacy policy, do not use this platform."] },
          { h: "Eligibility", p: ["This platform is not for use by persons who are not Indian citizens; only Indian citizens may use it to access information. The candidate must be 18 years of age or above. If you are under 18 or below the age of majority in your jurisdiction, you must use the platform under the supervision of a parent, legal guardian or responsible adult. If you meet these criteria you are eligible to access the platform. Unauthorised persons cannot use this website."] },
          { h: "Services", list: ["Students register only for counselling, guidance and educational services such as admission consultancy, and queries and information about courses, universities and institutions in India and abroad.", "This platform guidanceshiksha.com does not guarantee admission; it provides guidance and counselling to students only.", "The company works only under authorisation from the college. At the time of registration the student provides educational information, date of birth, contact number and email ID. This platform does not share such information with any third party; if it needs to be shared, the student's permission will be taken. If your contact details are made available to a partner, business associate or college, you will be contacted by the partner by email, SMS, telephone or WhatsApp for additional information or any registration process.", "This platform is made only to make information available and to help and counsel students with education information, admission information of universities, information on colleges and related information provided by the universities or colleges.", "Only admission advisers, counsellors, tele-callers and office officers of this platform will contact you to share information or admission criteria.", `If any third party, fraudster or other person who does not belong to this company or platform contacts you, ${c.entity} is not responsible for any fraud by such outsiders.`, "This company only provides consultancy services. It does not sell or purchase any product, and does not use the platform for any other type of service.", "This platform is used only for admission. It provides information on admissions, courses, eligibility criteria, counselling and courses of private and government colleges and universities in India and abroad.", "This platform does not guarantee admission to any government college."] },
          { h: "Intellectual property", p: [`This platform guidanceshiksha.com, affiliated to ${c.entity}, is used only for admission. Nobody may copy any text, image or related information for any purpose. If anybody uses the content, software or images, legal action will be taken against the copier.`] },
          { h: "Accuracy of information", p: ["Students may access information on syllabus, course content, college information, entrance examination dates and other information available on this platform. This information is collected from media and other sources, so we cannot guarantee that it is accurate. If anything changes, please cross-verify with the official website of the relevant university or college."] },
          { h: "Fees and payment", list: [
            "The payment for consultancy services is 100% advance payment. Once the service is in process, the amount is not refundable at any cost; this is a service charge.",
            // TODO(owner): GST deduction below is 18% here but 10% in the final clause of the same source page; refund page says no refund at all. Reconcile.
            "If the assignment or task is not completed successfully by our team, the consultancy fee will be returned after deducting 18% GST and other office service charges.",
            "Payment is accepted only through account (non-cash) modes; cash is not accepted at any cost. Once an assignment is handed over to the team members of the platform, there is no time limit for successfully completing the task.",
            "The counselling assignment for the admission process depends completely on the guidance of the university or college. This platform gives no guarantee against the university or college; it only follows their rules.",
            "If any task or assignment is not completed, we will refund the whole consultancy amount after deducting GST, and no further action may be taken, as this is consultancy only and we give no guarantee of the task; we only help and assist you.",
          ] },
          { h: "Consultancy notice", p: ["THIS COMPANY ONLY PROVIDES CONSULTANCY FOR ADMISSION TO UNIVERSITIES AND PRIVATE UNIVERSITIES, AND INFORMATION ON COLLEGES. IT PROVIDES INFORMATION AND GUIDANCE FOR THE ADMISSION OF STUDENTS. IF THE CUSTOMER IS NOT SATISFIED, HE/SHE CAN TAKE A REFUND AFTER DEDUCTING THE GST AMOUNT. WE ASSIST YOU, GUIDE YOU AND SHARE INFORMATION ON COLLEGES AND UNIVERSITIES. THIS COMPANY DOES NOT GUARANTEE ADMISSION TO ANY GOVERNMENT COLLEGE OR GOVERNMENT UNIVERSITY. IF ANY TASK OR ASSIGNMENT IS NOT COMPLETED BY THIS COMPANY'S TEAM, THE AMOUNT WILL BE REFUNDED WITHIN 15 DAYS FROM RECEIPT OF THE AMOUNT AFTER DEDUCTING 10% GST, ON APPLICATION FOR REFUND FROM THE CLIENT."] },
          { h: "Disclaimer", p: [disclaimerText] },
          { h: "Contact", list: [`${c.entity}`, `Email: ${c.email}`, `Phone: ${c.phone}`, `Address: ${c.address}`] },
        ],
      };
    case "refund-policy": {
      const sections = SCHOLARSHIP_REFUND(n, "Guidanceshiksha.com", c).filter((s) => s.h !== "Ownership");
      return {
        title: "Refund Policy",
        description: `Refund and cancellation terms for fees paid on ${n}.`,
        updated: LEGAL_UPDATED,
        // TODO(owner): the live Guidance refund page reuses the JEE Scholarship refund text (adapted here to Guidance Shiksha)
        // and says "no refund", whereas Guidance Terms allow a refund after GST deduction (18% / 10%). Reconcile before publishing.
        sections: [
          ...sections.map((s) => ({
            ...s,
            p: s.p?.map((t) => t.replace("It is not affiliated with the National Testing Agency or any government authority.", "It is not affiliated with any university, college, the National Testing Agency or any government authority.").replace("Guidanceshiksha.com is a private educational guidance portal.", "Guidance Shiksha is a private educational guidance portal.")),
          })),
          { h: "Ownership", p: [`The official website for Guidance Shiksha is www.guidanceshiksha.com. The website is owned and managed by ${c.entity}.`] },
        ],
      };
    }
    case "disclaimer":
      return {
        title: "Disclaimer",
        description: `Important notice about the purpose and limits of the information on ${n}.`,
        updated: LEGAL_UPDATED,
        sections: [
          { h: "Educational purpose only", p: [disclaimerText] },
          { h: "Independent platform", p: ["Guidance Shiksha is an independent admission guidance platform and is not affiliated with or authorised by any university or college. All admissions are strictly based on merit, entrance examination rank, eligibility criteria, seat availability and university/college norms. Guidance Shiksha provides counselling and admission guidance only and does not guarantee admission."] },
        ],
      };
  }
}

export function getLegal(site: SiteConfig, kind: LegalKind): LegalDoc {
  const c = ctx(site);
  if (site.key === "guidance") return guidanceDoc(kind, c);

  const jee = site.key === "jee";
  const n = jee ? "JEE Scholarship" : "CUET Scholarship";
  const portal = jee ? "JEE Admission CUM Scholarship" : "CUET Admission CUM Scholarship";
  const short = jee ? "JEEScholarship.com" : "CUETScholarship.com";
  const domain = jee ? "www.jeescholarship.com" : "www.cuetscholarship.com";
  const seats = jee
    ? "These colleges have voluntarily joined the portal and agreed to offer admissions under scholarship to eligible students, as per their institutional rules and seat availability. Scholarships are based on merit and qualifying criteria determined by the JEE Admission-cum-Scholarship evaluation system. Students already admitted to any other college or university must submit valid admission proof and meet the scholarship criteria to be eligible. The decision of the JEE Admission-cum-Scholarship Committee will be final."
    : "These scholarships are made available only if the participating colleges have vacant or unfilled seats under their respective programmes at the time of admission. These colleges have voluntarily joined the portal and have agreed to provide admissions under scholarship quotas to eligible students as per their institutional policies.";

  switch (kind) {
    case "privacy-policy":
      return { title: "Privacy Policy", description: `How ${n}, operated by ${c.entity}, collects, uses and protects your personal information.`, updated: LEGAL_UPDATED, sections: SCHOLARSHIP_PRIVACY(n, c.entity, c) };
    case "terms-and-conditions": {
      const sections = SCHOLARSHIP_TERMS(n, portal, short, c, seats);
      // Source wording: scholarship tied to the suggested college list (kept as published on both sites).
      sections.splice(sections.findIndex((s) => s.h === "Contact"), 0, {
        h: "Scholarship and suggested college list",
        p: ["Scholarship is provided only on the basis of the admission-suggested college list generated by the system. If admission is denied under a listed college, there is no claim for scholarship."],
      });
      return { title: "Terms and Conditions", description: `The terms that apply when you use ${n} and its services.`, updated: LEGAL_UPDATED, sections };
    }
    case "refund-policy":
      return { title: "Refund Policy", description: `Refund and cancellation terms for fees paid on ${n}.`, updated: LEGAL_UPDATED, sections: SCHOLARSHIP_REFUND(n, short, c).map((s) => (s.h === "Ownership" ? { ...s, p: [`The official website for the ${portal} Examination is ${domain}. The website is owned and managed by ${c.entity}.`] } : s)) };
    case "disclaimer":
      // CUET live /desclaimer page has no disclaimer body of its own; the disclaimer on its refund page is used (JEE has no
      // separate disclaimer page either, so JEE mirrors the same wording from its refund page).
      return {
        title: "Disclaimer",
        description: `Important notice about the purpose and limits of the information on ${n}.`,
        updated: LEGAL_UPDATED,
        sections: [
          { h: "Disclaimer", p: [`${short} is a private educational guidance portal.`, "It is not affiliated with the National Testing Agency or any government authority.", "Scholarships and admissions are processed based on internal criteria and do not guarantee admission to any specific college."] },
          { h: "Ownership", p: [`The official website for the ${portal} Examination is ${domain}. The website is owned and managed by ${c.entity}.`] },
        ],
      };
  }
}
