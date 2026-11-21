// Sample questions for the demo mock test (UI only). Not an official paper; marking scheme of the real test is To be announced.
export type Mcq = { id: number; section: string; q: string; options: string[]; answer: number; explain?: string };

const JEE: Mcq[] = [
  { id: 1, section: "Physics", q: "A body of mass 2 kg moves with a velocity of 3 m/s. Its kinetic energy is:", options: ["3 J", "6 J", "9 J", "18 J"], answer: 2, explain: "KE = (1/2)mv^2 = 0.5 x 2 x 9 = 9 J." },
  { id: 2, section: "Physics", q: "The dimensional formula of work is:", options: ["MLT^-2", "ML^2T^-2", "ML^2T^-1", "ML^-1T^-2"], answer: 1, explain: "Work = force x distance = MLT^-2 x L." },
  { id: 3, section: "Physics", q: "A stone is dropped from rest. Taking g = 10 m/s^2, its speed after 2 s is:", options: ["10 m/s", "15 m/s", "20 m/s", "40 m/s"], answer: 2, explain: "v = gt = 10 x 2 = 20 m/s." },
  { id: 4, section: "Chemistry", q: "The atomic number of oxygen is:", options: ["6", "7", "8", "16"], answer: 2 },
  { id: 5, section: "Chemistry", q: "The pH of a 0.01 M solution of a strong monobasic acid such as HCl is:", options: ["1", "2", "7", "12"], answer: 1, explain: "pH = -log(0.01) = 2." },
  { id: 6, section: "Chemistry", q: "The hybridisation of carbon in methane (CH4) is:", options: ["sp", "sp2", "sp3", "sp3d"], answer: 2 },
  { id: 7, section: "Mathematics", q: "If f(x) = x^3, then f'(2) equals:", options: ["6", "8", "12", "24"], answer: 2, explain: "f'(x) = 3x^2, so f'(2) = 12." },
  { id: 8, section: "Mathematics", q: "The sum of the roots of x^2 - 5x + 6 = 0 is:", options: ["-5", "5", "6", "-6"], answer: 1, explain: "Sum of roots = -b/a = 5." },
  { id: 9, section: "Mathematics", q: "The value of sin 30 degrees is:", options: ["1/2", "1/sqrt(2)", "sqrt(3)/2", "1"], answer: 0 },
  { id: 10, section: "Mathematics", q: "The number of ways to arrange the letters of the word CAT is:", options: ["3", "6", "9", "12"], answer: 1, explain: "3! = 6." },
];

const CUET: Mcq[] = [
  { id: 1, section: "Verbal Ability & Reading Comprehension", q: "Choose the word closest in meaning to ABUNDANT:", options: ["Scarce", "Plentiful", "Rare", "Limited"], answer: 1 },
  { id: 2, section: "Verbal Ability & Reading Comprehension", q: "Choose the correct option: She ____ to school every day.", options: ["go", "going", "goes", "gone"], answer: 2 },
  { id: 3, section: "Verbal Ability & Reading Comprehension", q: "Passage: 'Regular reading improves vocabulary and concentration.' According to the passage, regular reading helps to:", options: ["Reduce sleep", "Improve vocabulary and concentration", "Increase speed of walking", "Avoid exams"], answer: 1 },
  { id: 4, section: "Quantitative Aptitude & Logical Reasoning", q: "What is 20% of 250?", options: ["25", "40", "50", "60"], answer: 2 },
  { id: 5, section: "Quantitative Aptitude & Logical Reasoning", q: "Two numbers are in the ratio 3:5 and their sum is 40. The larger number is:", options: ["15", "20", "25", "30"], answer: 2, explain: "Parts = 8, one part = 5, larger = 25." },
  { id: 6, section: "Quantitative Aptitude & Logical Reasoning", q: "Find the next term: 2, 4, 8, 16, ?", options: ["18", "24", "32", "64"], answer: 2 },
  { id: 7, section: "Quantitative Aptitude & Logical Reasoning", q: "All A are B and all B are C. Which conclusion follows?", options: ["All C are A", "All A are C", "No A is C", "Some C are not B"], answer: 1 },
  { id: 8, section: "Data Interpretation & Logical Reasoning", q: "Sales (in units) were: Jan 40, Feb 60, Mar 50. The total sales over the three months were:", options: ["130", "140", "150", "160"], answer: 2 },
  { id: 9, section: "Data Interpretation & Logical Reasoning", q: "Using the same sales data (Jan 40, Feb 60), the percentage increase from Jan to Feb is:", options: ["20%", "33%", "40%", "50%"], answer: 3, explain: "(60-40)/40 = 50%." },
  { id: 10, section: "Data Interpretation & Logical Reasoning", q: "A walks 3 km north and then 4 km east. His distance from the starting point is:", options: ["5 km", "6 km", "7 km", "1 km"], answer: 0, explain: "sqrt(3^2 + 4^2) = 5." },
];

export const MOCK_TESTS: Record<"jee" | "cuet", Mcq[]> = { jee: JEE, cuet: CUET };
export const MOCK_MINUTES = 15;
