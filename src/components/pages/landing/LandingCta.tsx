import EnquiryForm from "@/components/pages/EnquiryForm";

/** Lead-capture block: short pitch + enquiry form. `source` labels the lead (e.g. "City Page: noida"). */
export default function LandingCta({ title, text, courses, defaultCourse, source }: { title: string; text: string; courses: string[]; defaultCourse?: string; source: string }) {
  return (
    <section id="enquire" className="mt-10 scroll-mt-24 overflow-hidden rounded-2xl bg-[var(--navy,#0B2559)] p-5 text-white sm:p-8" aria-labelledby="enquire-h">
      <div className="grid gap-6 md:grid-cols-[1fr_minmax(0,420px)] md:items-start">
        <div className="min-w-0">
          <h2 id="enquire-h" className="!text-xl !text-white sm:!text-2xl">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-200">{text}</p>
          <ul className="mt-4 space-y-1.5 text-sm text-slate-100">
            <li>Free shortlisting by course, fee and eligibility</li>
            <li>Help with the entrance route, counselling and documents</li>
            <li>No guarantee of admission: seats are allotted by the university or college</li>
          </ul>
        </div>
        <div className="min-w-0 rounded-xl bg-white p-4 text-slate-900">
          <EnquiryForm courses={courses} defaultCourse={defaultCourse} heading="Get free counselling" compact source={source} />
        </div>
      </div>
    </section>
  );
}
