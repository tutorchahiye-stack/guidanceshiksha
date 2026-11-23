/** "Bachelor of Technology in Computer Science and Engineering" -> "B.Tech CSE" style short labels (plain text, no cards). */
const SHORT: [RegExp, string][] = [
  [/^bachelor of technology\s*(\(b\.?tech\))?\s*(in|-|:)?\s*/i, "B.Tech "], [/^b\.?\s?tech\.?\s*(in|-|:)?\s*/i, "B.Tech "], [/^b\.?\s?e\.?\s*(in|-|:)\s*/i, "B.E. "],
  [/^bachelor of business administration/i, "BBA"], [/^bachelor of computer applications?/i, "BCA"], [/^bachelor of commerce/i, "B.Com"],
  [/^bachelor of arts/i, "BA"], [/^bachelor of science/i, "B.Sc"], [/^master of business administration/i, "MBA"], [/^master of computer applications?/i, "MCA"],
  [/^master of technology/i, "M.Tech"], [/^bachelor of laws?/i, "LLB"], [/^bachelor of pharmacy/i, "B.Pharm"], [/^bachelor of design/i, "B.Des"],
];
const ABBR: [RegExp, string][] = [
  [/\s*\(diploma\/degree\)/i, ""], [/medical laboratory technology/i, "MLT"], [/hospitality (and|&) hotel administration/i, "Hospitality"], [/computer science (and|&) engineering/i, "CSE"], [/information technology/i, "IT"], [/electronics (and|&) communication(s)?( engineering)?/i, "ECE"],
  [/electrical (and|&) electronics( engineering)?/i, "EEE"], [/electrical engineering/i, "EE"], [/mechanical( and automation)?( engineering)?/i, "ME"], [/civil engineering/i, "CE"],
  [/artificial intelligence (and|&) data science/i, "AI & DS"], [/artificial intelligence (and|&) machine learning/i, "AI & ML"], [/cyber ?security/i, "Cyber Security"],
  [/data science/i, "Data Science"], [/computer science\b(?! ?(and|&) ?eng)/i, "CS"], [/journalism (and|&) mass communications?/i, "JMC"], [/\bL\.?L\.?B\b\.?/i, "LLB"], [/\bL\.?L\.?M\b\.?/i, "LLM"], [/\s*engineering$/i, ""],
];
export function shortCourse(name: string): string {
  let n = name.trim();
  for (const [re, to] of SHORT) if (re.test(n)) { n = n.replace(re, to); break; }
  for (const [re, to] of ABBR) n = n.replace(re, to);
  n = n.replace(/^(B\.Tech|B\.E\.|M\.Tech)\s*\(([^()]+)\)$/i, "$1 $2");
  return n.replace(/\s{2,}/g, " ").replace(/\s*\(\s*\)/g, "").trim() || name;
}

