/** Short course label for list rows ("Bachelor of Technology in Computer Science & Engineering" -> "B.Tech CSE"). Full names stay on detail pages. */
const DEG: [RegExp, string][] = [
  [/bachelor of technology|b\.?\s?tech/i, "B.Tech"], [/master of technology|m\.?\s?tech/i, "M.Tech"],
  [/bachelor of business administration|bba/i, "BBA"], [/master of business administration|mba/i, "MBA"],
  [/bachelor of computer applications?|bca/i, "BCA"], [/master of computer applications?|mca/i, "MCA"],
  [/bachelor of commerce|b\.?\s?com/i, "B.Com"], [/master of commerce|m\.?\s?com/i, "M.Com"],
  [/bachelor of science|b\.?\s?sc/i, "B.Sc"], [/master of science|m\.?\s?sc/i, "M.Sc"],
  [/bachelor of arts|\bb\.?a\b/i, "BA"], [/master of arts|\bm\.?a\b/i, "MA"],
  [/bachelor of pharmacy|b\.?\s?pharm/i, "B.Pharm"], [/master of pharmacy|m\.?\s?pharm/i, "M.Pharm"],
  [/bachelor of architecture|b\.?\s?arch/i, "B.Arch"], [/bachelor of design|b\.?\s?des/i, "B.Des"],
  [/bachelor of education|b\.?\s?ed/i, "B.Ed"], [/bachelor of laws?|llb/i, "LLB"], [/master of laws?|llm/i, "LLM"],
  [/bachelor of physiotherapy|bpt/i, "BPT"], [/bachelor of journalism.*|bjmc/i, "BJMC"],
];
const BR: [RegExp, string][] = [
  [/computer science (and|&) engineering|computer science/i, "CSE"], [/artificial intelligence (and|&) data science/i, "AI&DS"],
  [/artificial intelligence (and|&) machine learning/i, "AI&ML"], [/artificial intelligence/i, "AI"], [/data science/i, "DS"],
  [/information technology/i, "IT"], [/electronics (and|&) communication/i, "ECE"], [/electrical (and|&) electronics/i, "EEE"],
  [/electrical/i, "EE"], [/mechanical/i, "ME"], [/civil/i, "CE"], [/cyber ?security/i, "Cyber Security"], [/machine learning/i, "ML"],
  [/mechanical (and|&) automation/i, "MAE"], [/biotechnology/i, "Biotech"],
];
export function shortCourseName(name: string): string {
  const n = name.replace(/\s+/g, " ").trim();
  const d = DEG.find(([re]) => re.test(n));
  if (!d) return n.length > 28 ? `${n.slice(0, 26).trim()}...` : n;
  const rest = n.replace(d[0], "").replace(/\(.*?\)/g, " ").replace(/^[\s:,\-–]*(in|of|\()?\s*/i, "").replace(/\bengineering\b/gi, "").replace(/\bhons\.?\b/gi, "(Hons)").replace(/[(),]/g, (c) => (c === "(" || c === ")" ? c : " ")).replace(/\s+/g, " ").trim();
  const full = n.replace(d[0], "");
  const b = BR.find(([re]) => re.test(full));
  if (b) return `${d[1]} ${b[1]}`;
  const tail = rest.replace(/^[\s(),\-–&]+|[\s(),\-–&]+$/g, "");
  const out = tail && tail.toLowerCase() !== d[1].toLowerCase() ? `${d[1]} ${tail}` : d[1];
  return out.length > 24 ? `${out.slice(0, 22).trim()}...` : out;
}
