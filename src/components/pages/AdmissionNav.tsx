import SubNav from "./SubNav";

export default function AdmissionNav() {
  return (
    <SubNav
      label="Admission sections"
      items={[
        { label: "Overview", href: "/admission" },
        { label: "Process", href: "/admission/process" },
        { label: "Fee structure", href: "/admission/fee-structure" },
        { label: "Instructions & documents", href: "/admission/instructions" },
      ]}
    />
  );
}
