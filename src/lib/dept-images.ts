/** Department card pictures (public/departments/department-<slug>.webp, 600x400 = 3:2). Matches home slugs ("engineering") and directory names/slugs ("Engineering & Technology"). */
const KEYS: [RegExp, string][] = [
  [/^engineering/, "engineering"],
  [/^medical/, "medical-allied"],
  [/^management/, "management"],
  [/^law/, "law"],
  [/^computer/, "computer-applications"],
  [/^education/, "education"],
  [/^journalism/, "journalism-media"],
  [/^design/, "design-architecture"],
];

export function deptImage(nameOrSlug: string): string | null {
  const s = nameOrSlug.toLowerCase().trim();
  const hit = KEYS.find(([re]) => re.test(s));
  return hit ? `/departments/department-${hit[1]}.webp` : null;
}
