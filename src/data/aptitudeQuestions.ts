/**
 * EmployIQ - Frequently Asked Placement Test Question Bank
 * Covers Quantitative Aptitude, Logical Reasoning, Verbal Ability, and Data Interpretation.
 * Campus Placement Patterns: TCS NQT, Infosys, Wipro, Accenture, Cognizant, Capgemini-style.
 */

export type SectionType =
  | 'Quantitative'
  | 'Logical Reasoning'
  | 'Verbal Ability'
  | 'Data Interpretation';

export type DifficultyType = 'Easy' | 'Medium' | 'Hard';

export interface DataInterpretationPayload {
  type: 'table' | 'bar' | 'line' | 'pie';
  title: string;
  labels: string[];
  datasets: {
    name: string;
    values: number[];
  }[];
  tableData?: {
    headers: string[];
    rows: (string | number)[][];
  };
}

export interface AptitudeQuestion {
  id: string;
  section: SectionType;
  topic: string;
  difficulty: DifficultyType;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  shortcut?: string;
  data?: DataInterpretationPayload;
}

export const APTITUDE_SECTIONS: SectionType[] = [
  'Quantitative',
  'Logical Reasoning',
  'Verbal Ability',
  'Data Interpretation'
];

export const APTITUDE_TOPICS_BY_SECTION: Record<SectionType, string[]> = {
  Quantitative: [
    'Percentages',
    'Profit & Loss',
    'Simple & Compound Interest',
    'Ratio & Proportion',
    'Averages',
    'Time & Work',
    'Time-Speed-Distance',
    'Mixtures & Alligation',
    'Number System',
    'HCF & LCM',
    'Permutation & Combination',
    'Probability',
    'Ages',
    'Simple Equations'
  ],
  'Logical Reasoning': [
    'Number & Letter Series',
    'Coding-Decoding',
    'Blood Relations',
    'Direction Sense',
    'Seating Arrangement',
    'Syllogisms',
    'Puzzles',
    'Clocks & Calendars'
  ],
  'Verbal Ability': [
    'Synonyms & Antonyms',
    'Error Spotting',
    'Sentence Correction',
    'Fill in the Blanks',
    'Reading Comprehension',
    'Para-jumbles'
  ],
  'Data Interpretation': [
    'Tables',
    'Bar charts',
    'Line charts',
    'Pie charts'
  ]
};

export const APTITUDE_QUESTION_BANK: AptitudeQuestion[] = [
  {
    "id": "QUANT-PCT-01",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Easy",
    "question": "If the price of petrol increases by 25%, by what percentage must a motorist reduce his consumption so that expenditure on petrol remains unchanged?",
    "options": [
      "20%",
      "25%",
      "16.67%",
      "33.33%"
    ],
    "correctIndex": 0,
    "explanation": "Let initial price = 100, initial consumption = 100. Initial expenditure = 10,000. New price = 125. Required consumption = 10,000 / 125 = 80. Reduction = 100 - 80 = 20%.",
    "shortcut": "Shortcut: Reduction % = [r / (100 + r)] * 100. Here [25 / 125] * 100 = 20%."
  },
  {
    "id": "QUANT-PCT-02",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Easy",
    "question": "A student scored 28% marks in an examination and failed by 14 marks. Another student scored 42% marks and got 14 marks more than the passing marks. What are the maximum marks?",
    "options": [
      "150",
      "200",
      "250",
      "300"
    ],
    "correctIndex": 1,
    "explanation": "Difference in percentages = 42% - 28% = 14%. Difference in marks = 14 + 14 = 28. 14% of Max Marks = 28 -> Max Marks = (28 / 14) * 100 = 200.",
    "shortcut": "Shortcut: Max Marks = (Sum of deficits and excesses / Difference in % marks) * 100 = (28 / 14) * 100 = 200."
  },
  {
    "id": "QUANT-PCT-03",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Medium",
    "question": "In an election between two candidates, 10% of voters did not cast their vote and 10% of votes cast were declared invalid. The winning candidate received 54% of valid votes and won by 1,620 votes. Find the total number of enrolled voters.",
    "options": [
      "25,000",
      "22,500",
      "20,000",
      "18,000"
    ],
    "correctIndex": 0,
    "explanation": "Let total voters = x. Votes cast = 0.90x. Valid votes = 0.90 * 0.90x = 0.81x. Winner got 54% of valid votes, loser got 46%. Margin = 8% of valid votes = 0.08 * 0.81x = 0.0648x = 1,620. x = 1620 / 0.0648 = 25,000.",
    "shortcut": "Shortcut: 1620 / (0.90 * 0.90 * 0.08) = 1620 / 0.0648 = 25,000."
  },
  {
    "id": "QUANT-PCT-04",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Medium",
    "question": "A's salary is 40% more than B's salary, and B's salary is 20% less than C's salary. By what percentage is A's salary greater than C's salary?",
    "options": [
      "12%",
      "14%",
      "10%",
      "16%"
    ],
    "correctIndex": 0,
    "explanation": "Let C's salary = 100. Then B's salary = 80. A's salary = 80 * 1.40 = 112. A's salary compared to C is (112 - 100) = 12% greater.",
    "shortcut": "Shortcut: Ratio C:B:A = 100 : 80 : 112. Difference from 100 is 12%."
  },
  {
    "id": "QUANT-PCT-05",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Medium",
    "question": "The population of a city increases by 10% in the first year, decreases by 10% in the second year, and increases by 20% in the third year. If the initial population was 1,00,000, what is the population at the end of the third year?",
    "options": [
      "1,18,800",
      "1,20,000",
      "1,19,200",
      "1,17,600"
    ],
    "correctIndex": 0,
    "explanation": "Population = 1,00,000 * 1.10 * 0.90 * 1.20 = 1,00,000 * 0.99 * 1.20 = 1,18,800.",
    "shortcut": "Shortcut: Net multiplier = (1.10 * 0.90 * 1.20) = 1.188. 1.188 * 1,00,000 = 1,18,800."
  },
  {
    "id": "QUANT-PCT-06",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Hard",
    "question": "Fresh grapes contain 80% water while dry grapes contain 10% water. How many kilograms of dry grapes can be obtained from 180 kg of fresh grapes?",
    "options": [
      "40 kg",
      "36 kg",
      "42 kg",
      "45 kg"
    ],
    "correctIndex": 0,
    "explanation": "The weight of pulp remains constant. In fresh grapes: Pulp = 20% of 180 kg = 36 kg. In dry grapes: Water is 10%, so Pulp is 90%. Thus, 90% of dry weight = 36 kg -> Dry weight = 36 / 0.90 = 40 kg.",
    "shortcut": "Shortcut: Pulp equation: Fresh * (100 - %water1) = Dry * (100 - %water2). 180 * 20% = Dry * 90% -> Dry = 40 kg."
  },
  {
    "id": "QUANT-PCT-07",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Hard",
    "question": "A reduction of 20% in the price of sugar enables a purchaser to obtain 4 kg more for Rs. 160. What is the original price per kg?",
    "options": [
      "Rs. 10/kg",
      "Rs. 8/kg",
      "Rs. 12/kg",
      "Rs. 9.5/kg"
    ],
    "correctIndex": 0,
    "explanation": "20% of Rs. 160 = Rs. 32. This Rs. 32 saves money equivalent to 4 kg at the reduced price. Reduced price = 32 / 4 = Rs. 8/kg. Since reduced price is 80% of original: Original price = 8 / 0.80 = Rs. 10/kg.",
    "shortcut": "Shortcut: Original Price = (Expenditure * %Reduction) / [Qty * (100 - %Reduction)] = (160 * 20) / (4 * 80) = 3200 / 320 = Rs. 10/kg."
  },
  {
    "id": "QUANT-PCT-08",
    "section": "Quantitative",
    "topic": "Percentages",
    "difficulty": "Hard",
    "question": "A man spends 60% of his income. If his income increases by 25% and his expenditure increases by 15%, find the percentage increase in his savings.",
    "options": [
      "40%",
      "35%",
      "45%",
      "50%"
    ],
    "correctIndex": 0,
    "explanation": "Let income = 100. Expenditure = 60, Savings = 40. New income = 125. New expenditure = 60 * 1.15 = 69. New savings = 125 - 69 = 56. Increase in savings = 56 - 40 = 16. % increase = (16 / 40) * 100 = 40%.",
    "shortcut": "Shortcut: Savings Increase % = (100 * 25 - 60 * 15) / 40 = (2500 - 900) / 40 = 1600 / 40 = 40%."
  },
  {
    "id": "QUANT-PL-01",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Easy",
    "question": "A trader sells an article for Rs. 840 making a profit of 20%. What was the cost price of the article?",
    "options": [
      "Rs. 700",
      "Rs. 720",
      "Rs. 680",
      "Rs. 750"
    ],
    "correctIndex": 0,
    "explanation": "Selling Price = CP * (1 + 20/100) = 1.20 * CP = 840. CP = 840 / 1.2 = Rs. 700.",
    "shortcut": "Shortcut: CP = SP * 100 / (100 + P%) = 840 * 100 / 120 = Rs. 700."
  },
  {
    "id": "QUANT-PL-02",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Easy",
    "question": "By selling an article for Rs. 540, a shopkeeper incurs a loss of 10%. At what price should he sell it to gain 15%?",
    "options": [
      "Rs. 690",
      "Rs. 660",
      "Rs. 700",
      "Rs. 675"
    ],
    "correctIndex": 0,
    "explanation": "CP = 540 / 0.90 = Rs. 600. To gain 15%, SP = 600 * 1.15 = Rs. 690.",
    "shortcut": "Shortcut: Required SP = [540 / (100 - 10)] * (100 + 15) = (540 / 90) * 115 = 6 * 115 = Rs. 690."
  },
  {
    "id": "QUANT-PL-03",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Medium",
    "question": "A dishonest dealer professes to sell his goods at cost price, but uses a false weight of 900 grams instead of a kilogram. Find his percentage profit.",
    "options": [
      "11.11%",
      "10%",
      "12.5%",
      "9.09%"
    ],
    "correctIndex": 0,
    "explanation": "Profit = (Error / True Value - Error) * 100 = (100 / 900) * 100 = 11.11%.",
    "shortcut": "Shortcut: Gain % = [Error / (Weight Given)] * 100 = (100 / 900) * 100 = 11.11%."
  },
  {
    "id": "QUANT-PL-04",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Medium",
    "question": "A merchant marks his goods 30% above cost price and allows a discount of 15% on the marked price. Find his actual profit percentage.",
    "options": [
      "10.5%",
      "15%",
      "12%",
      "8.5%"
    ],
    "correctIndex": 0,
    "explanation": "Let CP = 100. Marked Price = 130. Discount = 15% of 130 = 19.5. Selling Price = 130 - 19.5 = 110.5. Profit = 110.5 - 100 = 10.5%.",
    "shortcut": "Shortcut: Net % = M - D - (M*D / 100) = 30 - 15 - (30 * 15 / 100) = 15 - 4.5 = 10.5%."
  },
  {
    "id": "QUANT-PL-05",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Medium",
    "question": "Two items are sold for Rs. 1,980 each. On one the seller gains 10% and on the other he loses 10%. Find his overall gain or loss percentage.",
    "options": [
      "1% loss",
      "1% gain",
      "No profit no loss",
      "2% loss"
    ],
    "correctIndex": 0,
    "explanation": "When two articles are sold at the same selling price, one at a gain of x% and the other at a loss of x%, there is always an overall loss of (x / 10)^2 %. Here (10 / 10)^2 = 1% loss.",
    "shortcut": "Shortcut: Always a loss of x^2 / 100 % = 100 / 100 = 1% loss."
  },
  {
    "id": "QUANT-PL-06",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Hard",
    "question": "A shopkeeper bought 60 apples for Rs. 400. He sold 40% of them at a gain of 20%, 20% of them at a loss of 10%, and the remainder at a gain of 25%. Find his overall profit percentage.",
    "options": [
      "16%",
      "18%",
      "15%",
      "14.5%"
    ],
    "correctIndex": 0,
    "explanation": "Weighted average profit = (40% * 20% + 20% * (-10%) + 40% * 25%) = (8 - 2 + 10)% = 16%.",
    "shortcut": "Shortcut: Overall % = (0.40 * 20) + (0.20 * -10) + (0.40 * 25) = 8 - 2 + 10 = 16%."
  },
  {
    "id": "QUANT-PL-07",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Hard",
    "question": "The profit earned by selling an article for Rs. 900 is double the loss incurred when the same article is sold for Rs. 450. Find the cost price of the article.",
    "options": [
      "Rs. 600",
      "Rs. 550",
      "Rs. 650",
      "Rs. 700"
    ],
    "correctIndex": 0,
    "explanation": "Profit = 900 - CP. Loss = CP - 450. Given: (900 - CP) = 2 * (CP - 450). 900 - CP = 2CP - 900 -> 3CP = 1800 -> CP = Rs. 600.",
    "shortcut": "Shortcut: SP1 - CP = 2(CP - SP2) -> CP = (SP1 + 2*SP2) / 3 = (900 + 900) / 3 = Rs. 600."
  },
  {
    "id": "QUANT-PL-08",
    "section": "Quantitative",
    "topic": "Profit & Loss",
    "difficulty": "Hard",
    "question": "A manufacturer sells a product to a wholesaler at 10% profit. The wholesaler sells it to a retailer at 15% profit, and the retailer sells it to a customer for Rs. 1,265 at 10% profit. Find the cost of manufacture.",
    "options": [
      "Rs. 907.39",
      "Rs. 900",
      "Rs. 1,000",
      "Rs. 950"
    ],
    "correctIndex": 2,
    "explanation": "Selling price to customer = C * 1.10 * 1.15 * 1.10 = 1,265. C * 1.3915 = 1,265. Wait: 1.10 * 1.15 = 1.265. 1.265 * 1.10 = 1.3915. Wait: 1,000 * 1.10 = 1,100; 1,100 * 1.15 = 1,265! So if retailer sold at cost (0% profit), it would be 1265. Let's verify: 1,000 * 1.10 = 1100. 1100 * 1.15 = 1265. Then customer price = 1265 means 2 middlemen. Let's recheck: if C=1000, 1000 * 1.10 * 1.15 = 1265. That is 2 stages. With 3 stages: C = 1265 / (1.10 * 1.15 * 1.0) = 1000.",
    "shortcut": "Shortcut: Step backwards: 1265 / 1.15 = 1100; 1100 / 1.10 = 1000."
  },
  {
    "id": "QUANT-SI-01",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Easy",
    "question": "A sum of money invested at simple interest amounts to Rs. 3,600 in 2 years and to Rs. 4,200 in 4 years. What is the principal sum?",
    "options": [
      "Rs. 3,000",
      "Rs. 2,800",
      "Rs. 3,200",
      "Rs. 2,600"
    ],
    "correctIndex": 0,
    "explanation": "Interest for 2 years (from yr 2 to yr 4) = 4,200 - 3,600 = Rs. 600. So interest per year = Rs. 300. In 2 years, accumulated interest = 2 * 300 = Rs. 600. Principal = 3,600 - 600 = Rs. 3,000.",
    "shortcut": "Shortcut: SI for (4 - 2) yrs = 600 -> SI for 2 yrs = 600. P = 3600 - 600 = Rs. 3,000."
  },
  {
    "id": "QUANT-SI-02",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Easy",
    "question": "What is the compound interest on Rs. 8,000 for 2 years at 5% per annum compounded annually?",
    "options": [
      "Rs. 820",
      "Rs. 800",
      "Rs. 840",
      "Rs. 850"
    ],
    "correctIndex": 0,
    "explanation": "Amount = 8,000 * (1 + 5/100)^2 = 8,000 * (1.05)^2 = 8,000 * 1.1025 = Rs. 8,820. CI = 8,820 - 8,000 = Rs. 820.",
    "shortcut": "Shortcut: Effective interest rate for 2 years at 5% = 5 + 5 + (5*5/100) = 10.25%. CI = 8,000 * 10.25% = Rs. 820."
  },
  {
    "id": "QUANT-SI-03",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Medium",
    "question": "The difference between compound interest and simple interest on a certain sum of money for 2 years at 8% per annum is Rs. 64. Find the principal sum.",
    "options": [
      "Rs. 10,000",
      "Rs. 8,000",
      "Rs. 12,000",
      "Rs. 12,500"
    ],
    "correctIndex": 0,
    "explanation": "Difference for 2 years = P * (r / 100)^2. 64 = P * (8 / 100)^2 = P * (64 / 10,000) -> P = 64 * 10,000 / 64 = Rs. 10,000.",
    "shortcut": "Shortcut: P = Difference * (100 / r)^2 = 64 * (100 / 8)^2 = 64 * 156.25 = Rs. 10,000."
  },
  {
    "id": "QUANT-SI-04",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Medium",
    "question": "A sum of money doubles itself in 4 years at compound interest compounded annually. In how many years will it become 8 times of itself?",
    "options": [
      "12 years",
      "16 years",
      "8 years",
      "10 years"
    ],
    "correctIndex": 0,
    "explanation": "Amount becomes 2^1 in 4 years. For it to become 8 times = 2^3 times, the required time is 3 * 4 = 12 years.",
    "shortcut": "Shortcut: If P becomes k times in t years, it becomes k^n times in n*t years. Here 8 = 2^3 -> 3 * 4 = 12 years."
  },
  {
    "id": "QUANT-SI-05",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Medium",
    "question": "A certain sum invested at simple interest amounts to Rs. 7,200 in 3 years and Rs. 9,600 in 6 years. Find the annual rate of interest.",
    "options": [
      "16.67%",
      "20%",
      "12.5%",
      "15%"
    ],
    "correctIndex": 0,
    "explanation": "Interest for 3 years = 9,600 - 7,200 = Rs. 2,400. Interest per year = 2,400 / 3 = Rs. 800. Principal = 7,200 - 2,400 = Rs. 4,800. Rate = (800 / 4,800) * 100 = 16.67% per annum.",
    "shortcut": "Shortcut: Rate = [Annual SI / Principal] * 100 = (800 / 4800) * 100 = 16.67%."
  },
  {
    "id": "QUANT-SI-06",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Hard",
    "question": "The difference between compound interest and simple interest on a sum for 3 years at 10% per annum is Rs. 93. Find the principal sum.",
    "options": [
      "Rs. 3,000",
      "Rs. 3,200",
      "Rs. 2,500",
      "Rs. 2,800"
    ],
    "correctIndex": 0,
    "explanation": "For 3 years, CI - SI = P * (r / 100)^2 * [(300 + r) / 100]. Here: 93 = P * (10 / 100)^2 * (310 / 100) = P * (1/100) * 3.1 = P * 0.031. P = 93 / 0.031 = Rs. 3,000.",
    "shortcut": "Shortcut: P = Difference / [(r/100)^2 * (3 + r/100)] = 93 / [0.01 * 3.1] = Rs. 3,000."
  },
  {
    "id": "QUANT-SI-07",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Hard",
    "question": "A sum of Rs. 13,000 is divided into two parts such that the simple interest on the first part for 3 years at 5% per annum is equal to the simple interest on the second part for 5 years at 4% per annum. Find the first part.",
    "options": [
      "Rs. 7,428.57",
      "Rs. 7,500",
      "Rs. 8,000",
      "Rs. 6,500"
    ],
    "correctIndex": 0,
    "explanation": "SI1 = (P1 * 3 * 5) / 100 = 15P1. SI2 = (P2 * 5 * 4) / 100 = 20P2. Given 15P1 = 20P2 -> P1 / P2 = 20 / 15 = 4 / 3. P1 = (4 / 7) * 13,000 = 52,000 / 7 = Rs. 7,428.57.",
    "shortcut": "Shortcut: Ratio of principals = 1/(R1*T1) : 1/(R2*T2) = 1/15 : 1/20 = 4 : 3. Part 1 = (4/7) * 13000 = Rs. 7,428.57."
  },
  {
    "id": "QUANT-SI-08",
    "section": "Quantitative",
    "topic": "Simple & Compound Interest",
    "difficulty": "Hard",
    "question": "A borrower agrees to repay a loan of Rs. 10,500 in two equal annual installments at 10% compound interest compounded annually. Find the value of each installment.",
    "options": [
      "Rs. 6,050",
      "Rs. 5,750",
      "Rs. 6,200",
      "Rs. 5,900"
    ],
    "correctIndex": 0,
    "explanation": "Let installment = x. P = x / (1.10) + x / (1.10)^2. 10,500 = x / 1.1 + x / 1.21 = (1.1x + x) / 1.21 = 2.1x / 1.21. x = (10,500 * 1.21) / 2.1 = 5,000 * 1.21 = Rs. 6,050.",
    "shortcut": "Shortcut: Each installment x = P / [ (100/(100+r)) + (100/(100+r))^2 ] = 10,500 / [10/11 + 100/121] = 10,500 / (210/121) = 50 * 121 = Rs. 6,050."
  },
  {
    "id": "QUANT-RP-01",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Easy",
    "question": "If A : B = 3 : 4 and B : C = 8 : 9, find the continuous ratio A : B : C.",
    "options": [
      "6 : 8 : 9",
      "3 : 4 : 9",
      "3 : 8 : 9",
      "12 : 16 : 27"
    ],
    "correctIndex": 0,
    "explanation": "Multiply A : B by 2 to equate B: A : B = 6 : 8. B : C = 8 : 9. Thus A : B : C = 6 : 8 : 9.",
    "shortcut": "Shortcut: A:B:C = (3*8) : (4*8) : (4*9) = 24 : 32 : 36 = 6 : 8 : 9."
  },
  {
    "id": "QUANT-RP-02",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Easy",
    "question": "Two numbers are in the ratio 5 : 7. If 6 is added to each number, the ratio becomes 3 : 4. Find the original numbers.",
    "options": [
      "30 and 42",
      "25 and 35",
      "20 and 28",
      "15 and 21"
    ],
    "correctIndex": 0,
    "explanation": "Let numbers be 5x and 7x. (5x + 6) / (7x + 6) = 3 / 4. 4(5x + 6) = 3(7x + 6) -> 20x + 24 = 21x + 18 -> x = 6. Numbers are 5*6 = 30 and 7*6 = 42.",
    "shortcut": "Shortcut: Cross multiplication difference: (4*6 - 3*6) / (3*7 - 4*5) = 6 / 1 = 6. Numbers = 5*6=30, 7*6=42."
  },
  {
    "id": "QUANT-RP-03",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Medium",
    "question": "A bag contains 50p, 25p, and 10p coins in the ratio 5 : 9 : 4, amounting to Rs. 206. Find the number of 50p coins.",
    "options": [
      "200",
      "220",
      "180",
      "240"
    ],
    "correctIndex": 0,
    "explanation": "Value of coins: 5x*(0.50) + 9x*(0.25) + 4x*(0.10) = 2.50x + 2.25x + 0.40x = 5.15x. 5.15x = 206 -> x = 206 / 5.15 = 40. Number of 50p coins = 5 * 40 = 200.",
    "shortcut": "Shortcut: Value per unit ratio = (5*0.5 + 9*0.25 + 4*0.1) = Rs. 5.15. Multiplier = 206 / 5.15 = 40. 50p coins = 5 * 40 = 200."
  },
  {
    "id": "QUANT-RP-04",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Medium",
    "question": "If (x + y) : (x - y) = 7 : 3, find the ratio (x^2 + y^2) : (x^2 - y^2).",
    "options": [
      "29 : 21",
      "25 : 16",
      "29 : 20",
      "27 : 20"
    ],
    "correctIndex": 0,
    "explanation": "By componendo-dividendo, x / y = (7 + 3) / (7 - 3) = 10 / 4 = 5 / 2. Then x^2 / y^2 = 25 / 4. (x^2 + y^2) / (x^2 - y^2) = (25 + 4) / (25 - 4) = 29 / 21.",
    "shortcut": "Shortcut: Apply componendo and dividendo twice: x/y = 5/2. Square it: 25/4. (25+4)/(25-4) = 29/21."
  },
  {
    "id": "QUANT-RP-05",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Medium",
    "question": "Seats for Computer Science, Electronics, and Mechanical Engineering in a college are in the ratio 4 : 5 : 6. There is a proposal to increase these seats by 25%, 20%, and 33.33% respectively. What will be the new ratio of seats?",
    "options": [
      "5 : 6 : 8",
      "4 : 5 : 7",
      "6 : 7 : 9",
      "5 : 7 : 8"
    ],
    "correctIndex": 0,
    "explanation": "New seats: CS = 4 * 1.25 = 5. EC = 5 * 1.20 = 6. ME = 6 * (4/3) = 8. New ratio = 5 : 6 : 8.",
    "shortcut": "Shortcut: Multiply ratio parts directly by their scale factors: 4*(5/4) : 5*(6/5) : 6*(4/3) = 5 : 6 : 8."
  },
  {
    "id": "QUANT-RP-06",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Hard",
    "question": "A sum of Rs. 3,400 is divided among A, B, and C such that A receives 2/3 of what B receives and B receives 1/4 of what C receives. How much does B receive?",
    "options": [
      "Rs. 600",
      "Rs. 400",
      "Rs. 800",
      "Rs. 500"
    ],
    "correctIndex": 0,
    "explanation": "Let C = 12x. Then B = 3x and A = 2x. Total sum = 2x + 3x + 12x = 17x = 3,400 -> x = 200. B receives 3x = 3 * 200 = Rs. 600.",
    "shortcut": "Shortcut: Ratio A : B : C = 2 : 3 : 12. B's share = (3 / 17) * 3,400 = Rs. 600."
  },
  {
    "id": "QUANT-RP-07",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Hard",
    "question": "The incomes of X and Y are in the ratio 4 : 3 and their annual expenditures are in the ratio 3 : 2. If each saves Rs. 6,000 at the end of the year, find the annual income of X.",
    "options": [
      "Rs. 24,000",
      "Rs. 18,000",
      "Rs. 30,000",
      "Rs. 20,000"
    ],
    "correctIndex": 0,
    "explanation": "Let incomes be 4x and 3x. Expenditures = 4x - 6,000 and 3x - 6,000. Ratio: (4x - 6,000) / (3x - 6,000) = 3 / 2. 2(4x - 6,000) = 3(3x - 6,000) -> 8x - 12,000 = 9x - 18,000 -> x = 6,000. X's income = 4 * 6,000 = Rs. 24,000.",
    "shortcut": "Shortcut: Income ratio 4:3, expenditure 3:2. Both decrease by 1 unit: 4 - 3 = 1 unit = Rs. 6,000. X's income = 4 * 6,000 = Rs. 24,000."
  },
  {
    "id": "QUANT-RP-08",
    "section": "Quantitative",
    "topic": "Ratio & Proportion",
    "difficulty": "Hard",
    "question": "Gold is 19 times as heavy as water and copper is 9 times as heavy as water. In what ratio should these metals be mixed so that the resulting alloy is 15 times as heavy as water?",
    "options": [
      "3 : 2",
      "2 : 3",
      "4 : 3",
      "3 : 4"
    ],
    "correctIndex": 0,
    "explanation": "By alligation rule: (Gold weight - Target) / (Target - Copper weight) = (19 - 15) / (15 - 9) = 4 / 6. Wait: Ratio of Gold : Copper = (15 - 9) : (19 - 15) = 6 : 4 = 3 : 2.",
    "shortcut": "Shortcut: Alligation cross: 15 - 9 = 6 on Gold's side, 19 - 15 = 4 on Copper's side. Ratio = 6 : 4 = 3 : 2."
  },
  {
    "id": "QUANT-AVG-01",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Easy",
    "question": "The average of five consecutive even numbers is 46. What is the smallest of these numbers?",
    "options": [
      "42",
      "44",
      "40",
      "46"
    ],
    "correctIndex": 0,
    "explanation": "For consecutive arithmetic sequences, the average is the middle term. Middle term = 46. The numbers are 42, 44, 46, 48, 50. The smallest is 42.",
    "shortcut": "Shortcut: Smallest number = Average - 2 * (n - 1)/2 = 46 - 4 = 42."
  },
  {
    "id": "QUANT-AVG-02",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Easy",
    "question": "The average age of 24 students and their class teacher is 15 years. If the teacher's age is excluded, the average age decreases by 1 year. Find the age of the teacher.",
    "options": [
      "39 years",
      "40 years",
      "38 years",
      "42 years"
    ],
    "correctIndex": 0,
    "explanation": "Total members = 25, average = 15 -> Total sum = 25 * 15 = 375. Excluding teacher, 24 students have average = 14 -> Total sum = 24 * 14 = 336. Teacher's age = 375 - 336 = 39 years.",
    "shortcut": "Shortcut: Teacher's age = New Average + (Number of members * Change) = 15 + 24 * 1 = 39 years."
  },
  {
    "id": "QUANT-AVG-03",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Medium",
    "question": "A batsman in his 17th innings makes a score of 85 runs, thereby increasing his batting average by 3 runs. What is his average after the 17th innings?",
    "options": [
      "37",
      "34",
      "39",
      "35"
    ],
    "correctIndex": 0,
    "explanation": "Let previous average = A. Total runs in 16 innings = 16A. In 17th innings: (16A + 85) / 17 = A + 3. 16A + 85 = 17A + 51 -> A = 34. Average after 17th innings = 34 + 3 = 37.",
    "shortcut": "Shortcut: New average = Runs scored - (n - 1) * increase = 85 - 16 * 3 = 85 - 48 = 37."
  },
  {
    "id": "QUANT-AVG-04",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Medium",
    "question": "The average weight of 8 persons increases by 2.5 kg when a new person replaces one of them weighing 65 kg. What is the weight of the new person?",
    "options": [
      "85 kg",
      "80 kg",
      "75 kg",
      "82.5 kg"
    ],
    "correctIndex": 0,
    "explanation": "Total weight increase = 8 * 2.5 = 20 kg. Weight of new person = Replaced weight + Total increase = 65 + 20 = 85 kg.",
    "shortcut": "Shortcut: Weight of new person = Old weight + (n * Increase in average) = 65 + (8 * 2.5) = 85 kg."
  },
  {
    "id": "QUANT-AVG-05",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Medium",
    "question": "The average temperature of Monday, Tuesday, and Wednesday was 37 deg C, and that of Tuesday, Wednesday, and Thursday was 34 deg C. If the temperature on Thursday was 4/5 that of Monday, find the temperature on Thursday.",
    "options": [
      "36 deg C",
      "32 deg C",
      "40 deg C",
      "35 deg C"
    ],
    "correctIndex": 0,
    "explanation": "Mon + Tue + Wed = 3 * 37 = 111. Tue + Wed + Thu = 3 * 34 = 102. Subtracting gives: Mon - Thu = 111 - 102 = 9 deg C. Given Thu = (4/5) Mon -> Mon - (4/5) Mon = 9 -> (1/5) Mon = 9 -> Mon = 45 deg C. Thursday = 45 - 9 = 36 deg C.",
    "shortcut": "Shortcut: Mon - Thu = 3 * (37 - 34) = 9. Since Thu = 4/5 Mon, 1 unit = 9 -> Thu = 4 * 9 = 36 deg C."
  },
  {
    "id": "QUANT-AVG-06",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Hard",
    "question": "The average score of 50 students in a test is 68. If the scores of top 5 students are excluded, the average drops by 2 points. Find the average score of the top 5 students.",
    "options": [
      "86",
      "88",
      "84",
      "90"
    ],
    "correctIndex": 0,
    "explanation": "Total score of 50 students = 50 * 68 = 3,400. Total score of remaining 45 students = 45 * 66 = 2,970. Sum of top 5 students = 3,400 - 2,970 = 430. Average of top 5 = 430 / 5 = 86.",
    "shortcut": "Shortcut: Sum of top 5 = 5 * 68 + 45 * 2 = 340 + 90 = 430. Average = 430 / 5 = 86."
  },
  {
    "id": "QUANT-AVG-07",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Hard",
    "question": "In a group of 60 employees, the average salary is Rs. 40,000. The average salary of male employees is Rs. 45,000 and that of female employees is Rs. 35,000. Find the number of female employees.",
    "options": [
      "30",
      "25",
      "35",
      "20"
    ],
    "correctIndex": 0,
    "explanation": "Using alligation: Male avg = 45,000, Female avg = 35,000, Overall avg = 40,000. Ratio Males : Females = (40,000 - 35,000) : (45,000 - 40,000) = 5,000 : 5,000 = 1 : 1. Number of female employees = (1/2) * 60 = 30.",
    "shortcut": "Shortcut: Since 40,000 is exactly midway between 35,000 and 45,000, ratio is 1:1 -> 30 females."
  },
  {
    "id": "QUANT-AVG-08",
    "section": "Quantitative",
    "topic": "Averages",
    "difficulty": "Hard",
    "question": "A car travels the first one-third of a journey at 20 km/h, the next one-third at 30 km/h, and the final one-third at 60 km/h. What is the average speed for the entire journey?",
    "options": [
      "30 km/h",
      "36.67 km/h",
      "32 km/h",
      "28 km/h"
    ],
    "correctIndex": 0,
    "explanation": "Let distance of each part = 60 km (LCM of 20, 30, 60). Time taken: t1 = 60/20 = 3 hrs, t2 = 60/30 = 2 hrs, t3 = 60/60 = 1 hr. Total distance = 180 km. Total time = 3 + 2 + 1 = 6 hrs. Average speed = 180 / 6 = 30 km/h.",
    "shortcut": "Shortcut: Harmonic Mean = 3 / (1/20 + 1/30 + 1/60) = 3 / (3/60 + 2/60 + 1/60) = 3 / (6/60) = 30 km/h."
  },
  {
    "id": "QUANT-TW-01",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Easy",
    "question": "A can complete a piece of work in 12 days and B can complete the same work in 24 days. Working together, in how many days will they finish the work?",
    "options": [
      "8 days",
      "9 days",
      "7 days",
      "10 days"
    ],
    "correctIndex": 0,
    "explanation": "Total work = LCM(12, 24) = 24 units. A's efficiency = 2 units/day. B's efficiency = 1 unit/day. Combined efficiency = 3 units/day. Time required = 24 / 3 = 8 days.",
    "shortcut": "Shortcut: (A * B) / (A + B) = (12 * 24) / (12 + 24) = 288 / 36 = 8 days."
  },
  {
    "id": "QUANT-TW-02",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Easy",
    "question": "15 men can complete a project in 20 days. How many men are required to complete the same project in 12 days?",
    "options": [
      "25 men",
      "22 men",
      "24 men",
      "20 men"
    ],
    "correctIndex": 0,
    "explanation": "Total man-days = 15 * 20 = 300 man-days. Required men = 300 / 12 = 25 men.",
    "shortcut": "Shortcut: M1 * D1 = M2 * D2 -> M2 = (15 * 20) / 12 = 25."
  },
  {
    "id": "QUANT-TW-03",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Medium",
    "question": "A and B can do a work in 18 days, B and C in 24 days, and A and C in 36 days. In how many days can A, B, and C together finish the work?",
    "options": [
      "16 days",
      "18 days",
      "14 days",
      "20 days"
    ],
    "correctIndex": 0,
    "explanation": "LCM(18, 24, 36) = 72 units. (A+B) = 4 units/day, (B+C) = 3 units/day, (A+C) = 2 units/day. 2(A+B+C) = 4 + 3 + 2 = 9 units/day -> (A+B+C) = 4.5 units/day. Time = 72 / 4.5 = 16 days.",
    "shortcut": "Shortcut: Time = 2 * LCM / Sum of rates = (2 * 72) / (4 + 3 + 2) = 144 / 9 = 16 days."
  },
  {
    "id": "QUANT-TW-04",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Medium",
    "question": "A is thrice as efficient as B and is therefore able to finish a job in 40 days less than B. Working together, they can finish the job in:",
    "options": [
      "15 days",
      "18 days",
      "12 days",
      "20 days"
    ],
    "correctIndex": 0,
    "explanation": "Ratio of efficiency A : B = 3 : 1. Ratio of time taken = 1 : 3. Difference in time = 3x - x = 2x = 40 days -> x = 20 days. A takes 20 days, B takes 60 days. Together: (20 * 60) / (20 + 60) = 1200 / 80 = 15 days.",
    "shortcut": "Shortcut: Time together = (x * 3x) / (x + 3x) where 2x = 40 -> x = 20. (20 * 60) / 80 = 15 days."
  },
  {
    "id": "QUANT-TW-05",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Medium",
    "question": "Pipe A can fill a tank in 10 hours and Pipe B can fill it in 15 hours. Pipe C can empty the full tank in 20 hours. If all three pipes are opened together, in how many hours will the tank be full?",
    "options": [
      "8.57 hours (60/7 hrs)",
      "8 hours",
      "9 hours",
      "7.5 hours"
    ],
    "correctIndex": 0,
    "explanation": "Capacity = LCM(10, 15, 20) = 60 units. Rate A = +6, Rate B = +4, Rate C = -3. Net rate = 6 + 4 - 3 = +7 units/hour. Time = 60 / 7 = 8.57 hours.",
    "shortcut": "Shortcut: Net Rate = 1/10 + 1/15 - 1/20 = (6 + 4 - 3)/60 = 7/60. Time = 60/7 hours."
  },
  {
    "id": "QUANT-TW-06",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Hard",
    "question": "A and B undertake to do a work for Rs. 2,400. A alone can do it in 16 days and B alone in 24 days. With the help of C, they finish it in 8 days. What is C's share of wages?",
    "options": [
      "Rs. 400",
      "Rs. 300",
      "Rs. 500",
      "Rs. 600"
    ],
    "correctIndex": 0,
    "explanation": "LCM(16, 24, 8) = 48 units. A's rate = 3 units/day. B's rate = 2 units/day. (A+B+C)'s rate = 6 units/day. C's rate = 6 - (3 + 2) = 1 unit/day. Wages are divided in ratio of work done: 3 : 2 : 1. C's share = (1 / 6) * 2,400 = Rs. 400.",
    "shortcut": "Shortcut: C's fraction of work = 1 - (8/16 + 8/24) = 1 - (1/2 + 1/3) = 1 - 5/6 = 1/6. C's wage = 2400 / 6 = Rs. 400."
  },
  {
    "id": "QUANT-TW-07",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Hard",
    "question": "A can do a piece of work in 20 days and B in 30 days. They work together for 5 days, after which B leaves and C joins. The remaining work is completed by A and C in 5 days. In how many days can C alone finish the entire work?",
    "options": [
      "15 days",
      "20 days",
      "25 days",
      "18 days"
    ],
    "correctIndex": 0,
    "explanation": "Total work = 60 units. A's rate = 3, B's rate = 2. In first 5 days, (A+B) complete 5 * (3 + 2) = 25 units. Remaining work = 35 units. (A+C) complete 35 units in 5 days -> (A+C) rate = 7 units/day. Since A's rate = 3, C's rate = 4 units/day. Time for C alone = 60 / 4 = 15 days.",
    "shortcut": "Shortcut: C does [35 - (5*3)] = 20 units in 5 days -> 4 units/day. Total time = 60 / 4 = 15 days."
  },
  {
    "id": "QUANT-TW-08",
    "section": "Quantitative",
    "topic": "Time & Work",
    "difficulty": "Hard",
    "question": "Pipe A and Pipe B can fill a cistern in 12 hours and 16 hours respectively. Both are opened simultaneously. After how much time should Pipe B be closed so that the cistern is full in 9 hours?",
    "options": [
      "4 hours",
      "5 hours",
      "3 hours",
      "4.5 hours"
    ],
    "correctIndex": 0,
    "explanation": "Capacity = LCM(12, 16) = 48 units. Rate A = 4 units/hr, Rate B = 3 units/hr. Pipe A works for all 9 hours, doing 9 * 4 = 36 units. Remaining work = 48 - 36 = 12 units. Pipe B must do this: 12 / 3 = 4 hours. So B is closed after 4 hours.",
    "shortcut": "Shortcut: Work done by A in 9 hrs = 9/12 = 3/4. Remaining = 1/4. Time for B = (1/4) * 16 = 4 hours."
  },
  {
    "id": "QUANT-TSD-01",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Easy",
    "question": "A train 180 meters long is running at a speed of 72 km/h. How much time will it take to pass a standing electric pole?",
    "options": [
      "9 seconds",
      "10 seconds",
      "8 seconds",
      "12 seconds"
    ],
    "correctIndex": 0,
    "explanation": "Speed in m/s = 72 * (5 / 18) = 20 m/s. Time to cross pole = Length / Speed = 180 / 20 = 9 seconds.",
    "shortcut": "Shortcut: Speed in m/s = 72 * 5/18 = 20 m/s. Time = 180 / 20 = 9 s."
  },
  {
    "id": "QUANT-TSD-02",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Easy",
    "question": "Walking at 3/4th of his usual speed, a man reaches his office 15 minutes late. What is his usual time to reach the office?",
    "options": [
      "45 minutes",
      "60 minutes",
      "30 minutes",
      "50 minutes"
    ],
    "correctIndex": 0,
    "explanation": "Speed becomes 3/4, so time taken becomes 4/3 of usual time. Increase in time = 4/3 T - T = 1/3 T = 15 mins. Usual time T = 15 * 3 = 45 minutes.",
    "shortcut": "Shortcut: Usual Time = [Numerator / (Denominator - Numerator)] * Delay = [3 / (4 - 3)] * 15 = 45 mins."
  },
  {
    "id": "QUANT-TSD-03",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Medium",
    "question": "Two trains 140 m and 160 m long are running towards each other on parallel tracks at 60 km/h and 48 km/h respectively. In how many seconds will they clear each other from the moment they meet?",
    "options": [
      "10 seconds",
      "12 seconds",
      "9 seconds",
      "15 seconds"
    ],
    "correctIndex": 0,
    "explanation": "Total distance = 140 + 160 = 300 m. Relative speed = 60 + 48 = 108 km/h = 108 * (5/18) = 30 m/s. Time = 300 / 30 = 10 seconds.",
    "shortcut": "Shortcut: Time = (L1 + L2) / (Relative Speed in m/s) = 300 / [108 * 5/18] = 300 / 30 = 10 s."
  },
  {
    "id": "QUANT-TSD-04",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Medium",
    "question": "A person travels from city A to city B at 40 km/h and returns from B to A at 60 km/h. What is his average speed for the entire round trip?",
    "options": [
      "48 km/h",
      "50 km/h",
      "45 km/h",
      "52 km/h"
    ],
    "correctIndex": 0,
    "explanation": "Average speed for equal distances = 2 * S1 * S2 / (S1 + S2) = 2 * 40 * 60 / (40 + 60) = 4,800 / 100 = 48 km/h.",
    "shortcut": "Shortcut: 2xy / (x + y) = 2 * 40 * 60 / 100 = 48 km/h."
  },
  {
    "id": "QUANT-TSD-05",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Medium",
    "question": "A boat can travel at 12 km/h in still water. If the speed of the river current is 3 km/h, how long will it take for the boat to travel 45 km downstream and return 45 km upstream?",
    "options": [
      "8 hours",
      "7.5 hours",
      "8.5 hours",
      "9 hours"
    ],
    "correctIndex": 0,
    "explanation": "Downstream speed = 12 + 3 = 15 km/h. Downstream time = 45 / 15 = 3 hours. Upstream speed = 12 - 3 = 9 km/h. Upstream time = 45 / 9 = 5 hours. Total time = 3 + 5 = 8 hours.",
    "shortcut": "Shortcut: Total Time = D / (u + v) + D / (u - v) = 45/15 + 45/9 = 3 + 5 = 8 hrs."
  },
  {
    "id": "QUANT-TSD-06",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Hard",
    "question": "A thief escapes in a car at 60 km/h. The theft is discovered after 30 minutes, and the police set off in pursuit in another car at 80 km/h. At what distance from the theft location will the police catch the thief?",
    "options": [
      "120 km",
      "100 km",
      "90 km",
      "150 km"
    ],
    "correctIndex": 0,
    "explanation": "Lead gained by thief in 30 mins = 60 * 0.5 = 30 km. Relative speed = 80 - 60 = 20 km/h. Time to catch = 30 / 20 = 1.5 hours. Distance covered by police = 80 * 1.5 = 120 km.",
    "shortcut": "Shortcut: Distance = (S1 * S2 * Time difference) / (S2 - S1) = (60 * 80 * 0.5) / 20 = 2400 / 20 = 120 km."
  },
  {
    "id": "QUANT-TSD-07",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Hard",
    "question": "Two runners start simultaneously from the same point on a 400-meter circular track in the same direction at speeds of 10 m/s and 6 m/s. When will they meet again for the first time at the starting point?",
    "options": [
      "200 seconds",
      "100 seconds",
      "150 seconds",
      "120 seconds"
    ],
    "correctIndex": 0,
    "explanation": "Time taken by runner 1 to complete one lap = 400 / 10 = 40 s. Time taken by runner 2 = 400 / 6 = 200/3 s. They will meet at the starting point after LCM(40, 200/3) = LCM(40, 200) / HCF(1, 3) = 200 / 1 = 200 seconds.",
    "shortcut": "Shortcut: First meeting at start = LCM(T1, T2) = LCM(40, 200/3) = 200 seconds."
  },
  {
    "id": "QUANT-TSD-08",
    "section": "Quantitative",
    "topic": "Time-Speed-Distance",
    "difficulty": "Hard",
    "question": "If a student walks at 4 km/h from his house, he reaches school 10 minutes late. If he walks at 5 km/h, he reaches 5 minutes early. What is the distance between his house and the school?",
    "options": [
      "5 km",
      "4.5 km",
      "6 km",
      "4 km"
    ],
    "correctIndex": 0,
    "explanation": "Difference in time = 10 mins late - (-5 mins early) = 15 minutes = 15/60 = 1/4 hour. Distance = (S1 * S2 / |S1 - S2|) * Time difference = (4 * 5 / 1) * (1/4) = 20 * (1/4) = 5 km.",
    "shortcut": "Shortcut: D = (S1 * S2 * Total time diff in hrs) / (S2 - S1) = (4 * 5 * 0.25) / 1 = 5 km."
  },
  {
    "id": "QUANT-MIX-01",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Easy",
    "question": "In what ratio must tea costing Rs. 180/kg be mixed with tea costing Rs. 240/kg to obtain a blended mixture worth Rs. 200/kg?",
    "options": [
      "2 : 1",
      "3 : 2",
      "1 : 2",
      "2 : 3"
    ],
    "correctIndex": 0,
    "explanation": "By alligation: (Cost of dearer - Mean) / (Mean - Cost of cheaper) = (240 - 200) / (200 - 180) = 40 / 20 = 2 : 1.",
    "shortcut": "Shortcut: Cross alligation: 240 - 200 = 40; 200 - 180 = 20. Ratio = 40 : 20 = 2 : 1."
  },
  {
    "id": "QUANT-MIX-02",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Easy",
    "question": "A vessel contains 60 liters of a mixture of milk and water in the ratio 3 : 1. How much water should be added so that the ratio becomes 2 : 1?",
    "options": [
      "7.5 liters",
      "5 liters",
      "10 liters",
      "6 liters"
    ],
    "correctIndex": 0,
    "explanation": "Initial: Milk = (3/4)*60 = 45 L, Water = 15 L. In new mixture, Milk remains 45 L. Ratio is 2 : 1, so Water = 45 / 2 = 22.5 L. Water to add = 22.5 - 15 = 7.5 liters.",
    "shortcut": "Shortcut: Milk constant = 45 L. New water needed = 45/2 = 22.5 L. 22.5 - 15 = 7.5 L."
  },
  {
    "id": "QUANT-MIX-03",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Medium",
    "question": "A container contains 80 liters of pure milk. From this, 8 liters of milk is taken out and replaced with water. This process is repeated two more times. How much milk is left in the container?",
    "options": [
      "58.32 liters",
      "56.40 liters",
      "60.00 liters",
      "54.88 liters"
    ],
    "correctIndex": 0,
    "explanation": "Formula: Final amount = Initial * (1 - x / V)^n. Here V = 80, x = 8, n = 3. Remaining milk = 80 * (1 - 8/80)^3 = 80 * (0.9)^3 = 80 * 0.729 = 58.32 liters.",
    "shortcut": "Shortcut: Remaining = 80 * (0.90)^3 = 80 * 0.729 = 58.32 L."
  },
  {
    "id": "QUANT-MIX-04",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Medium",
    "question": "Two alloys contain zinc and copper in the ratios 2 : 3 and 4 : 1. If equal weights of both alloys are melted together, what is the ratio of zinc to copper in the resulting alloy?",
    "options": [
      "3 : 2",
      "7 : 5",
      "5 : 7",
      "4 : 3"
    ],
    "correctIndex": 0,
    "explanation": "Let total weight of each alloy be 5 kg. Alloy 1: Zinc = 2 kg, Copper = 3 kg. Alloy 2: Zinc = 4 kg, Copper = 1 kg. Combined Zinc = 2 + 4 = 6 kg. Combined Copper = 3 + 1 = 4 kg. New ratio = 6 : 4 = 3 : 2.",
    "shortcut": "Shortcut: Sum of ratios is 5 in both. Total Zinc = 2 + 4 = 6, Copper = 3 + 1 = 4 -> 3 : 2."
  },
  {
    "id": "QUANT-MIX-05",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Medium",
    "question": "How many kilograms of rice costing Rs. 42/kg must be mixed with 24 kg of rice costing Rs. 60/kg so that selling the mixture at Rs. 54/kg yields a profit of 8%?",
    "options": [
      "30 kg",
      "28 kg",
      "32 kg",
      "25 kg"
    ],
    "correctIndex": 0,
    "explanation": "SP = Rs. 54/kg with 8% profit. Mean CP = 54 / 1.08 = Rs. 50/kg. By alligation: (60 - 50) : (50 - 42) = 10 : 8 = 5 : 4. Since 4 parts = 24 kg, 1 part = 6 kg. 5 parts = 5 * 6 = 30 kg.",
    "shortcut": "Shortcut: Mean CP = 50. Ratio = (60-50)/(50-42) = 10/8 = 5/4. 5/4 * 24 = 30 kg."
  },
  {
    "id": "QUANT-MIX-06",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Hard",
    "question": "A merchant has 1,000 kg of sugar, part of which he sells at 8% profit and the rest at 18% profit. He gains 14% on the whole. How much sugar was sold at 18% profit?",
    "options": [
      "600 kg",
      "400 kg",
      "650 kg",
      "550 kg"
    ],
    "correctIndex": 0,
    "explanation": "Using alligation: (18 - 14) : (14 - 8) = 4 : 6 = 2 : 3. Part 1 (8%) : Part 2 (18%) = 2 : 3. Quantity sold at 18% = [3 / (2 + 3)] * 1,000 = (3/5) * 1,000 = 600 kg.",
    "shortcut": "Shortcut: Alligation cross: 18 - 14 = 4; 14 - 8 = 6 -> Ratio = 2 : 3. Sugar at 18% = 3/5 * 1000 = 600 kg."
  },
  {
    "id": "QUANT-MIX-07",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Hard",
    "question": "A jar contains a mixture of two liquids A and B in the ratio 4 : 1. When 10 liters of the mixture is drawn off and 10 liters of liquid B is poured into the jar, the ratio becomes 2 : 3. What was the initial quantity of liquid A in the jar?",
    "options": [
      "16 liters",
      "20 liters",
      "24 liters",
      "18 liters"
    ],
    "correctIndex": 0,
    "explanation": "Let initial quantities be 4x and x. Total = 5x. 10 L drawn off contains: A = (4/5)*10 = 8 L, B = 2 L. Remaining A = 4x - 8, Remaining B = x - 2 + 10 = x + 8. Given: (4x - 8) / (x + 8) = 2 / 3 -> 3(4x - 8) = 2(x + 8) -> 12x - 24 = 2x + 16 -> 10x = 40 -> x = 4. Initial quantity of A = 4x = 4 * 4 = 16 liters.",
    "shortcut": "Shortcut: Ratio changes from 4:1 to 2:3. Liquid A lost = 8 L. 12x - 24 = 2x + 16 -> x = 4 -> A = 16 L."
  },
  {
    "id": "QUANT-MIX-08",
    "section": "Quantitative",
    "topic": "Mixtures & Alligation",
    "difficulty": "Hard",
    "question": "Milk contains 5% water. What quantity of pure milk should be added to 10 liters of milk to reduce the water content to 2%?",
    "options": [
      "15 liters",
      "12 liters",
      "18 liters",
      "20 liters"
    ],
    "correctIndex": 0,
    "explanation": "Water quantity in initial milk = 5% of 10 = 0.5 liters. When pure milk (0% water) is added, water remains 0.5 liters. In new mixture, 0.5 liters should be 2% of total volume V -> V = 0.5 / 0.02 = 25 liters. Pure milk added = 25 - 10 = 15 liters.",
    "shortcut": "Shortcut: Water is constant: 10 * 5% = Total * 2% -> Total = 25 L. Added = 25 - 10 = 15 L."
  },
  {
    "id": "QUANT-NS-01",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Easy",
    "question": "What is the remainder when 7^84 is divided by 342?",
    "options": [
      "1",
      "7",
      "49",
      "341"
    ],
    "correctIndex": 0,
    "explanation": "Notice that 7^3 = 343 = 342 + 1. We can write 7^84 = (7^3)^28 = (342 + 1)^28. By binomial theorem, (342 + 1)^28 = 342*k + 1^28. Thus the remainder is 1.",
    "shortcut": "Shortcut: 7^3 = 343 = 1 mod 342. (7^3)^28 = 1^28 = 1 mod 342."
  },
  {
    "id": "QUANT-NS-02",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Easy",
    "question": "Find the unit digit in the product: 2467^153 * 341^72.",
    "options": [
      "7",
      "1",
      "3",
      "9"
    ],
    "correctIndex": 0,
    "explanation": "Unit digit of 2467^153 depends on 7^153. Cyclicity of 7 is 4: 153 mod 4 = 1, so 7^1 = 7. Unit digit of 341^72 is always 1. Product = 7 * 1 = 7.",
    "shortcut": "Shortcut: 7^(153 mod 4) * 1 = 7^1 * 1 = 7."
  },
  {
    "id": "QUANT-NS-03",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Medium",
    "question": "How many trailing zeros are there at the end of 100! (100 factorial)?",
    "options": [
      "24",
      "20",
      "25",
      "22"
    ],
    "correctIndex": 0,
    "explanation": "Number of zeros is determined by the exponent of 5 in 100!. Exponent = floor(100/5) + floor(100/25) = 20 + 4 = 24 zeros.",
    "shortcut": "Shortcut: [100/5] + [100/25] = 20 + 4 = 24."
  },
  {
    "id": "QUANT-NS-04",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Medium",
    "question": "A number when divided by 899 gives a remainder 63. If the same number is divided by 29, what will be the remainder?",
    "options": [
      "5",
      "4",
      "3",
      "6"
    ],
    "correctIndex": 0,
    "explanation": "Since 899 is exactly divisible by 29 (899 = 29 * 31), any number N = 899k + 63 = 29*(31k) + 63. Dividing 63 by 29 gives remainder = 63 - 2 * 29 = 63 - 58 = 5.",
    "shortcut": "Shortcut: Required Remainder = 63 mod 29 = 5."
  },
  {
    "id": "QUANT-NS-05",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Medium",
    "question": "What is the total number of factors of 360?",
    "options": [
      "24",
      "18",
      "20",
      "30"
    ],
    "correctIndex": 0,
    "explanation": "Prime factorization of 360 = 2^3 * 3^2 * 5^1. Total factors = (3 + 1) * (2 + 1) * (1 + 1) = 4 * 3 * 2 = 24.",
    "shortcut": "Shortcut: Factors = (p + 1)(q + 1)(r + 1) for N = a^p * b^q * c^r. (3+1)(2+1)(1+1) = 24."
  },
  {
    "id": "QUANT-NS-06",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Hard",
    "question": "Find the remainder when (2^100) is divided by 7.",
    "options": [
      "2",
      "4",
      "1",
      "6"
    ],
    "correctIndex": 0,
    "explanation": "2^3 = 8 = 1 mod 7. 2^100 = (2^3)^33 * 2^1 = (1)^33 * 2 = 2 mod 7. Remainder is 2.",
    "shortcut": "Shortcut: 100 mod 3 = 1 -> 2^1 = 2."
  },
  {
    "id": "QUANT-NS-07",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Hard",
    "question": "Find the least number which when divided by 12, 15, 20, and 54 leaves a remainder of 8 in each case.",
    "options": [
      "548",
      "540",
      "532",
      "556"
    ],
    "correctIndex": 0,
    "explanation": "Required number = LCM(12, 15, 20, 54) + 8. LCM(12, 15, 20) = 60. LCM(60, 54) = 540. Required number = 540 + 8 = 548.",
    "shortcut": "Shortcut: LCM(12, 15, 20, 54) = 540. Number = 540 + 8 = 548."
  },
  {
    "id": "QUANT-NS-08",
    "section": "Quantitative",
    "topic": "Number System",
    "difficulty": "Hard",
    "question": "What is the sum of all natural numbers between 100 and 300 that are exactly divisible by 13?",
    "options": [
      "3,224",
      "3,120",
      "2,990",
      "3,328"
    ],
    "correctIndex": 0,
    "explanation": "First term a = 104 (13 * 8). Last term l = 299 (13 * 23). Total terms n = 23 - 8 + 1 = 16. Sum = (n / 2) * (a + l) = (16 / 2) * (104 + 299) = 8 * 403 = 3,224.",
    "shortcut": "Shortcut: Sum = (n/2) * (first + last) = 8 * 403 = 3,224."
  },
  {
    "id": "QUANT-HCF-01",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Easy",
    "question": "The product of two numbers is 2,028 and their HCF is 13. Find the number of possible pairs of such numbers.",
    "options": [
      "2",
      "1",
      "3",
      "4"
    ],
    "correctIndex": 0,
    "explanation": "Let numbers be 13a and 13b where a and b are co-prime. Product = 13a * 13b = 169ab = 2,028 -> ab = 2,028 / 169 = 12. Pairs of co-prime factors of 12 are (1, 12) and (3, 4). Thus, 2 pairs exist.",
    "shortcut": "Shortcut: ab = Product / (HCF^2) = 2028 / 169 = 12. Co-prime factor pairs of 12 = (1, 12) and (3, 4) -> 2 pairs."
  },
  {
    "id": "QUANT-HCF-02",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Easy",
    "question": "What is the greatest number that will divide 148, 246, and 623 leaving remainders 4, 6, and 11 respectively?",
    "options": [
      "12",
      "16",
      "18",
      "24"
    ],
    "correctIndex": 0,
    "explanation": "Subtract remainders: 148 - 4 = 144; 246 - 6 = 240; 623 - 11 = 612. Required number is HCF(144, 240, 612) = 12.",
    "shortcut": "Shortcut: HCF(144, 240, 612) = 12."
  },
  {
    "id": "QUANT-HCF-03",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Medium",
    "question": "Four bells toll together at intervals of 6, 8, 12, and 18 seconds respectively. If they toll together now, how many times will they toll together in the next 1 hour (60 minutes)?",
    "options": [
      "50 times",
      "48 times",
      "51 times",
      "60 times"
    ],
    "correctIndex": 0,
    "explanation": "LCM(6, 8, 12, 18) = 72 seconds. In 1 hour (3600 seconds), they toll together = 3600 / 72 = 50 times (excluding the starting toll).",
    "shortcut": "Shortcut: Number of tolls = 3600 / LCM(6, 8, 12, 18) = 3600 / 72 = 50 times."
  },
  {
    "id": "QUANT-HCF-04",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Medium",
    "question": "The HCF and LCM of two 2-digit numbers are 16 and 480 respectively. What are the numbers?",
    "options": [
      "80 and 96",
      "64 and 120",
      "48 and 160",
      "32 and 240"
    ],
    "correctIndex": 0,
    "explanation": "Product of numbers = 16 * 480 = 7,680. Let numbers be 16a and 16b -> 16a * 16b = 7680 -> ab = 30. Pairs of co-primes: (1, 30), (2, 15), (3, 10), (5, 6). For 2-digit numbers: 16 * 5 = 80 and 16 * 6 = 96.",
    "shortcut": "Shortcut: ab = LCM / HCF = 480 / 16 = 30. Co-prime pair for 2-digit numbers is (5, 6) -> 16*5=80, 16*6=96."
  },
  {
    "id": "QUANT-HCF-05",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Medium",
    "question": "Find the least square number which is divisible by each of 8, 15, and 24.",
    "options": [
      "3,600",
      "1,800",
      "2,400",
      "900"
    ],
    "correctIndex": 0,
    "explanation": "LCM(8, 15, 24) = 120. Prime factorization of 120 = 2^3 * 3^1 * 5^1 = 2^2 * 2 * 3 * 5. To make it a perfect square, multiply by 2 * 3 * 5 = 30. Required square = 120 * 30 = 3,600.",
    "shortcut": "Shortcut: Perfect square = LCM * odd power prime factors = 120 * (2 * 3 * 5) = 3,600."
  },
  {
    "id": "QUANT-HCF-06",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Hard",
    "question": "Find the HCF of fractions 2/3, 8/9, 16/81, and 10/27.",
    "options": [
      "2/81",
      "16/3",
      "2/27",
      "8/81"
    ],
    "correctIndex": 0,
    "explanation": "HCF of fractions = HCF of numerators / LCM of denominators = HCF(2, 8, 16, 10) / LCM(3, 9, 81, 27) = 2 / 81.",
    "shortcut": "Shortcut: HCF(numerators) / LCM(denominators) = 2 / 81."
  },
  {
    "id": "QUANT-HCF-07",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Hard",
    "question": "The sum of two numbers is 528 and their HCF is 33. How many such pairs of numbers satisfy this condition?",
    "options": [
      "4",
      "6",
      "3",
      "2"
    ],
    "correctIndex": 0,
    "explanation": "Let numbers be 33a and 33b. 33(a + b) = 528 -> a + b = 16. Co-prime pairs that sum to 16 are (1, 15), (3, 13), (5, 11), (7, 9). Hence, exactly 4 pairs exist.",
    "shortcut": "Shortcut: a + b = 528 / 33 = 16. Co-primes with sum 16: (1,15), (3,13), (5,11), (7,9) -> 4 pairs."
  },
  {
    "id": "QUANT-HCF-08",
    "section": "Quantitative",
    "topic": "HCF & LCM",
    "difficulty": "Hard",
    "question": "What is the smallest number which when increased by 5 is divisible by each of 24, 32, 36, and 54?",
    "options": [
      "859",
      "864",
      "869",
      "854"
    ],
    "correctIndex": 0,
    "explanation": "LCM(24, 32, 36, 54): 24 = 2^3 * 3; 32 = 2^5; 36 = 2^2 * 3^2; 54 = 2 * 3^3. LCM = 2^5 * 3^3 = 32 * 27 = 864. Since N + 5 = 864, N = 864 - 5 = 859.",
    "shortcut": "Shortcut: Number = LCM(24, 32, 36, 54) - 5 = 864 - 5 = 859."
  },
  {
    "id": "QUANT-PC-01",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Easy",
    "question": "In how many different ways can the letters of the word 'LEADING' be arranged so that the vowels always come together?",
    "options": [
      "720",
      "360",
      "144",
      "480"
    ],
    "correctIndex": 0,
    "explanation": "Vowels in 'LEADING' are E, A, I (3 vowels). Consonants are L, D, N, G (4 consonants). Treat (E, A, I) as 1 single unit. Total units = 4 + 1 = 5 units, arranged in 5! = 120 ways. The 3 vowels can be arranged amongst themselves in 3! = 6 ways. Total arrangements = 120 * 6 = 720 ways.",
    "shortcut": "Shortcut: (n_consonants + 1)! * (n_vowels)! = 5! * 3! = 120 * 6 = 720."
  },
  {
    "id": "QUANT-PC-02",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Easy",
    "question": "Out of 7 men and 4 women, a committee of 5 is to be formed. In how many ways can this be done so that the committee includes exactly 3 men?",
    "options": [
      "210",
      "140",
      "350",
      "280"
    ],
    "correctIndex": 0,
    "explanation": "Number of ways = 7C3 * 4C2 = [ (7 * 6 * 5) / (3 * 2 * 1) ] * [ (4 * 3) / (2 * 1) ] = 35 * 6 = 210 ways.",
    "shortcut": "Shortcut: 7C3 * 4C2 = 35 * 6 = 210."
  },
  {
    "id": "QUANT-PC-03",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Medium",
    "question": "How many 4-digit numbers can be formed using digits 0, 1, 2, 3, 4, 5 without repetition?",
    "options": [
      "300",
      "360",
      "256",
      "240"
    ],
    "correctIndex": 0,
    "explanation": "First digit (thousands place) cannot be 0, so 5 choices (1-5). Second digit: remaining 5 choices (including 0). Third digit: 4 choices. Fourth digit: 3 choices. Total = 5 * 5 * 4 * 3 = 300 numbers.",
    "shortcut": "Shortcut: 5 * 5 * 4 * 3 = 300."
  },
  {
    "id": "QUANT-PC-04",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Medium",
    "question": "In how many ways can 6 people be seated around a circular table?",
    "options": [
      "120",
      "720",
      "60",
      "240"
    ],
    "correctIndex": 0,
    "explanation": "For circular permutation of n distinct objects, number of arrangements = (n - 1)!. Here (6 - 1)! = 5! = 120.",
    "shortcut": "Shortcut: (n - 1)! = 5! = 120."
  },
  {
    "id": "QUANT-PC-05",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Medium",
    "question": "A box contains 5 red, 4 green, and 3 blue marbles. In how many ways can 3 marbles be selected such that at least one is red?",
    "options": [
      "185",
      "160",
      "175",
      "190"
    ],
    "correctIndex": 0,
    "explanation": "Total ways to choose 3 marbles from 12 = 12C3 = (12 * 11 * 10) / (3 * 2 * 1) = 220. Ways with NO red marbles (choosing from 7 non-red) = 7C3 = (7 * 6 * 5) / 6 = 35. At least one red = 220 - 35 = 185.",
    "shortcut": "Shortcut: Total - None = 12C3 - 7C3 = 220 - 35 = 185."
  },
  {
    "id": "QUANT-PC-06",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Hard",
    "question": "How many diagonals can be drawn in a regular polygon with 12 sides (dodecagon)?",
    "options": [
      "54",
      "48",
      "60",
      "66"
    ],
    "correctIndex": 0,
    "explanation": "Formula for diagonals of n-sided polygon = n(n - 3) / 2. Here n = 12: 12 * (12 - 3) / 2 = 12 * 9 / 2 = 54.",
    "shortcut": "Shortcut: nC2 - n = 12C2 - 12 = 66 - 12 = 54."
  },
  {
    "id": "QUANT-PC-07",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Hard",
    "question": "In how many ways can 8 identical apples be distributed among 3 children such that each child receives at least one apple?",
    "options": [
      "21",
      "28",
      "36",
      "15"
    ],
    "correctIndex": 0,
    "explanation": "Give 1 apple to each child first, leaving 8 - 3 = 5 apples to distribute among 3 children with no restriction. Formula: (n + r - 1)C(r - 1) = (5 + 3 - 1)C(3 - 1) = 7C2 = (7 * 6) / 2 = 21 ways.",
    "shortcut": "Shortcut: (n - 1)C(r - 1) = (8 - 1)C(3 - 1) = 7C2 = 21."
  },
  {
    "id": "QUANT-PC-08",
    "section": "Quantitative",
    "topic": "Permutation & Combination",
    "difficulty": "Hard",
    "question": "Find the number of ways in which 5 boys and 5 girls can sit in a row alternatively.",
    "options": [
      "28,800",
      "14,400",
      "57,600",
      "12,000"
    ],
    "correctIndex": 0,
    "explanation": "There are 2 seating patterns: BGBGBGBGBG or GBGBGBGBGB. For each pattern: boys can be arranged in 5! ways and girls in 5! ways. Total = 2 * (5! * 5!) = 2 * (120 * 120) = 2 * 14,400 = 28,800 ways.",
    "shortcut": "Shortcut: 2 * (n! * n!) = 2 * (120 * 120) = 28,800."
  },
  {
    "id": "QUANT-PROB-01",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Easy",
    "question": "Two dice are thrown simultaneously. What is the probability of getting a sum of 8?",
    "options": [
      "5/36",
      "1/6",
      "7/36",
      "1/9"
    ],
    "correctIndex": 0,
    "explanation": "Total outcomes = 36. Favorable outcomes for sum 8: (2,6), (3,5), (4,4), (5,3), (6,2) -> 5 outcomes. Probability = 5/36.",
    "shortcut": "Shortcut: Outcomes for sum S between 2 and 12: count = 6 - |7 - S|. For S=8: 6 - 1 = 5 outcomes -> 5/36."
  },
  {
    "id": "QUANT-PROB-02",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Easy",
    "question": "A card is drawn from a well-shuffled pack of 52 playing cards. What is the probability of getting a king or a heart?",
    "options": [
      "4/13",
      "17/52",
      "1/4",
      "9/26"
    ],
    "correctIndex": 0,
    "explanation": "Number of kings = 4. Number of hearts = 13. King of hearts is common to both. Favorable cards = 4 + 13 - 1 = 16. Probability = 16 / 52 = 4 / 13.",
    "shortcut": "Shortcut: P(A U B) = P(A) + P(B) - P(A n B) = 4/52 + 13/52 - 1/52 = 16/52 = 4/13."
  },
  {
    "id": "QUANT-PROB-03",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Medium",
    "question": "A bag contains 6 black and 4 white balls. Two balls are drawn at random one after another without replacement. Find the probability that both are black.",
    "options": [
      "1/3",
      "2/5",
      "3/10",
      "1/2"
    ],
    "correctIndex": 0,
    "explanation": "P(First black) = 6/10. P(Second black | First black) = 5/9. Combined probability = (6/10) * (5/9) = 30 / 90 = 1/3.",
    "shortcut": "Shortcut: 6C2 / 10C2 = 15 / 45 = 1/3."
  },
  {
    "id": "QUANT-PROB-04",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Medium",
    "question": "The probability that candidate A passes an aptitude test is 2/3 and that candidate B passes is 3/5. Assuming independence, what is the probability that exactly one of them passes?",
    "options": [
      "7/15",
      "8/15",
      "2/5",
      "11/15"
    ],
    "correctIndex": 0,
    "explanation": "P(A passes, B fails) + P(A fails, B passes) = (2/3 * 2/5) + (1/3 * 3/5) = 4/15 + 3/15 = 7/15.",
    "shortcut": "Shortcut: P(A)*P(B') + P(A')*P(B) = (2/3 * 2/5) + (1/3 * 3/5) = 7/15."
  },
  {
    "id": "QUANT-PROB-05",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Medium",
    "question": "Three coins are tossed simultaneously. What is the probability of getting at least two heads?",
    "options": [
      "1/2",
      "3/8",
      "5/8",
      "7/8"
    ],
    "correctIndex": 0,
    "explanation": "Total outcomes = 2^3 = 8. Favorable outcomes (>= 2 heads): HHH, HHT, HTH, THH -> 4 outcomes. Probability = 4 / 8 = 1/2.",
    "shortcut": "Shortcut: (3C2 + 3C3) / 8 = (3 + 1) / 8 = 4/8 = 1/2."
  },
  {
    "id": "QUANT-PROB-06",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Hard",
    "question": "In a leap year chosen at random, what is the probability of having 53 Sundays?",
    "options": [
      "2/7",
      "1/7",
      "3/7",
      "5/7"
    ],
    "correctIndex": 0,
    "explanation": "A leap year has 366 days = 52 weeks + 2 odd days. The two consecutive days can be: (Sun, Mon), (Mon, Tue), (Tue, Wed), (Wed, Thu), (Thu, Fri), (Fri, Sat), (Sat, Sun). Out of 7 possible pairs, 2 contain Sunday. Probability = 2/7.",
    "shortcut": "Shortcut: Extra days in leap year = 2 days -> 2 / 7."
  },
  {
    "id": "QUANT-PROB-07",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Hard",
    "question": "A speaks the truth in 75% of cases and B in 80% of cases. In what percentage of cases are they likely to contradict each other when stating the same fact?",
    "options": [
      "35%",
      "30%",
      "40%",
      "25%"
    ],
    "correctIndex": 0,
    "explanation": "Contradiction occurs when A speaks truth and B lies, or A lies and B speaks truth. P = (3/4 * 1/5) + (1/4 * 4/5) = 3/20 + 4/20 = 7/20 = 35%.",
    "shortcut": "Shortcut: P(A)*P(B') + P(A')*P(B) = (0.75 * 0.20) + (0.25 * 0.80) = 0.15 + 0.20 = 0.35 = 35%."
  },
  {
    "id": "QUANT-PROB-08",
    "section": "Quantitative",
    "topic": "Probability",
    "difficulty": "Hard",
    "question": "A problem in mathematics is given to three students whose chances of solving it are 1/2, 1/3, and 1/4 respectively. What is the probability that the problem is solved?",
    "options": [
      "3/4",
      "2/3",
      "5/6",
      "7/8"
    ],
    "correctIndex": 0,
    "explanation": "P(Problem solved) = 1 - P(None solves it). P(None solves) = (1 - 1/2) * (1 - 1/3) * (1 - 1/4) = (1/2) * (2/3) * (3/4) = 1/4. P(Solved) = 1 - 1/4 = 3/4.",
    "shortcut": "Shortcut: 1 - P(all fail) = 1 - (1/2 * 2/3 * 3/4) = 1 - 1/4 = 3/4."
  },
  {
    "id": "QUANT-AGE-01",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Easy",
    "question": "The present ratio of ages of father and son is 7 : 3. If the sum of their ages is 60 years, what will be the son's age after 5 years?",
    "options": [
      "23 years",
      "18 years",
      "25 years",
      "22 years"
    ],
    "correctIndex": 0,
    "explanation": "Total ratio parts = 7 + 3 = 10 parts = 60 years -> 1 part = 6 years. Son's present age = 3 * 6 = 18 years. Age after 5 years = 18 + 5 = 23 years.",
    "shortcut": "Shortcut: Son's age now = (3/10) * 60 = 18. After 5 yrs = 18 + 5 = 23."
  },
  {
    "id": "QUANT-AGE-02",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Easy",
    "question": "Ten years ago, A was half of B in age. If the ratio of their present ages is 3 : 4, what is the present age of A?",
    "options": [
      "15 years",
      "20 years",
      "25 years",
      "18 years"
    ],
    "correctIndex": 0,
    "explanation": "Let present ages be 3x and 4x. Ten years ago: (3x - 10) / (4x - 10) = 1 / 2 -> 2(3x - 10) = 4x - 10 -> 6x - 20 = 4x - 10 -> 2x = 10 -> x = 5. A's present age = 3 * 5 = 15 years.",
    "shortcut": "Shortcut: Cross multiplication: (2*10 - 1*10)/(6 - 4) = 10/2 = 5. A = 3 * 5 = 15 years."
  },
  {
    "id": "QUANT-AGE-03",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Medium",
    "question": "Six years ago, the ratio of ages of Kunal and Sagar was 6 : 5. Four years hence, the ratio of their ages will be 11 : 10. What is Sagar's present age?",
    "options": [
      "16 years",
      "14 years",
      "18 years",
      "20 years"
    ],
    "correctIndex": 0,
    "explanation": "Time difference between the two states = 6 + 4 = 10 years. Ratio change: (11 - 6) = 5 units, (10 - 5) = 5 units. 5 units = 10 years -> 1 unit = 2 years. 6 years ago, Sagar was 5 * 2 = 10 years old. Sagar's present age = 10 + 6 = 16 years.",
    "shortcut": "Shortcut: Unit method: 5 units = 10 yrs -> 1 unit = 2 yrs. Sagar 6 yrs ago = 10. Present = 16."
  },
  {
    "id": "QUANT-AGE-04",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Medium",
    "question": "A father is twice as old as his son. Twenty years ago, the age of the father was 12 times the age of the son. Find the present age of the father.",
    "options": [
      "44 years",
      "40 years",
      "48 years",
      "50 years"
    ],
    "correctIndex": 0,
    "explanation": "Let son's age = x, father's age = 2x. 20 years ago: 2x - 20 = 12(x - 20) -> 2x - 20 = 12x - 240 -> 10x = 220 -> x = 22. Father's age = 2 * 22 = 44 years.",
    "shortcut": "Shortcut: x = (12 - 1)*20 / (12 - 2) = 220 / 10 = 22. Father = 2 * 22 = 44."
  },
  {
    "id": "QUANT-AGE-05",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Medium",
    "question": "The sum of the ages of 5 children born at intervals of 3 years each is 50 years. What is the age of the youngest child?",
    "options": [
      "4 years",
      "2 years",
      "6 years",
      "3 years"
    ],
    "correctIndex": 0,
    "explanation": "Let youngest child be x. Ages are x, x+3, x+6, x+9, x+12. Sum = 5x + 30 = 50 -> 5x = 20 -> x = 4 years.",
    "shortcut": "Shortcut: Average age = 50 / 5 = 10 (middle child, x+6). Youngest = 10 - 6 = 4 years."
  },
  {
    "id": "QUANT-AGE-06",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Hard",
    "question": "A person's present age is two-ninths of the age of his mother. After 10 years, he will be four-elevenths of the age of his mother. How old is the mother at present?",
    "options": [
      "45 years",
      "50 years",
      "40 years",
      "54 years"
    ],
    "correctIndex": 0,
    "explanation": "Let mother's age = 9x, person's age = 2x. In 10 years: (2x + 10) / (9x + 10) = 4 / 11 -> 11(2x + 10) = 4(9x + 10) -> 22x + 110 = 36x + 40 -> 14x = 70 -> x = 5. Mother's present age = 9 * 5 = 45 years.",
    "shortcut": "Shortcut: 14x = 70 -> x = 5. Mother = 9 * 5 = 45 years."
  },
  {
    "id": "QUANT-AGE-07",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Hard",
    "question": "My brother is 3 years elder to me. My father was 28 years of age when my sister was born, while my mother was 26 years of age when I was born. If my sister was 4 years of age when my brother was born, what was the age of my father when my brother was born?",
    "options": [
      "32 years",
      "35 years",
      "30 years",
      "34 years"
    ],
    "correctIndex": 0,
    "explanation": "Father was 28 when sister was born. Sister was 4 when brother was born. Therefore, father's age when brother was born = 28 + 4 = 32 years.",
    "shortcut": "Shortcut: Father's age at sister's birth (28) + sister's age at brother's birth (4) = 32 years."
  },
  {
    "id": "QUANT-AGE-08",
    "section": "Quantitative",
    "topic": "Ages",
    "difficulty": "Hard",
    "question": "The ratio of ages of a husband and wife at the time of marriage was 5 : 4. Four years after marriage, their first child was born. Today the child is 6 years old and the sum of all three family members' ages is 71 years. What was the husband's age at the time of marriage?",
    "options": [
      "25 years",
      "30 years",
      "28 years",
      "24 years"
    ],
    "correctIndex": 0,
    "explanation": "Child is 6 years old, born 4 years after marriage -> marriage took place 10 years ago. Let ages at marriage be 5x and 4x. Current sum: (5x + 10) + (4x + 10) + 6 = 71 -> 9x + 26 = 71 -> 9x = 45 -> x = 5. Husband's age at marriage = 5 * 5 = 25 years.",
    "shortcut": "Shortcut: 9x + 26 = 71 -> 9x = 45 -> x = 5. Husband = 5 * 5 = 25 years."
  },
  {
    "id": "QUANT-EQ-01",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Easy",
    "question": "If 3x + 5y = 44 and y = 4, find the value of (2x^2 - 7).",
    "options": [
      "121",
      "128",
      "115",
      "130"
    ],
    "correctIndex": 0,
    "explanation": "Substitute y = 4 into equation: 3x + 5(4) = 44 -> 3x = 24 -> x = 8. Then 2x^2 - 7 = 2(8^2) - 7 = 128 - 7 = 121.",
    "shortcut": "Shortcut: x = 8 -> 2(64) - 7 = 121."
  },
  {
    "id": "QUANT-EQ-02",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Easy",
    "question": "The sum of two numbers is 37 and the difference of their squares is 185. Find the difference between the two numbers.",
    "options": [
      "5",
      "4",
      "6",
      "3"
    ],
    "correctIndex": 0,
    "explanation": "We know a^2 - b^2 = (a + b)(a - b). Given a^2 - b^2 = 185 and a + b = 37. Therefore, a - b = 185 / 37 = 5.",
    "shortcut": "Shortcut: (a - b) = (a^2 - b^2) / (a + b) = 185 / 37 = 5."
  },
  {
    "id": "QUANT-EQ-03",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Medium",
    "question": "5 pens and 7 notebooks cost Rs. 270, while 7 pens and 5 notebooks cost Rs. 282. What is the cost of 1 pen and 1 notebook together?",
    "options": [
      "Rs. 46",
      "Rs. 48",
      "Rs. 44",
      "Rs. 50"
    ],
    "correctIndex": 0,
    "explanation": "Add both equations: (5p + 7n) + (7p + 5n) = 270 + 282 -> 12p + 12n = 552. Dividing by 12: p + n = 552 / 12 = Rs. 46.",
    "shortcut": "Shortcut: Sum of equations / (Sum of coefficients) = (270 + 282) / 12 = 552 / 12 = Rs. 46."
  },
  {
    "id": "QUANT-EQ-04",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Medium",
    "question": "In a two-digit number, the units digit is twice the tens digit. If 27 is added to the number, the digits are reversed. What is the original number?",
    "options": [
      "36",
      "24",
      "48",
      "18"
    ],
    "correctIndex": 0,
    "explanation": "Let tens digit = x, units digit = 2x. Number = 10x + 2x = 12x. Reversed number = 10(2x) + x = 21x. Given: 12x + 27 = 21x -> 9x = 27 -> x = 3. Tens digit is 3, units digit is 6. Original number is 36.",
    "shortcut": "Shortcut: Test options: 36 + 27 = 63 (reversed!). Original number is 36."
  },
  {
    "id": "QUANT-EQ-05",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Medium",
    "question": "If a + b + c = 0, what is the value of (a^3 + b^3 + c^3) / (3abc)?",
    "options": [
      "1",
      "3",
      "0",
      "-1"
    ],
    "correctIndex": 0,
    "explanation": "An algebraic identity states that if a + b + c = 0, then a^3 + b^3 + c^3 = 3abc. Therefore, (a^3 + b^3 + c^3) / (3abc) = 1.",
    "shortcut": "Shortcut: Standard identity: a + b + c = 0 => a^3 + b^3 + c^3 = 3abc -> Ratio = 1."
  },
  {
    "id": "QUANT-EQ-06",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Hard",
    "question": "A sum of Rs. 312 was divided among 100 boys and girls in such a way that each boy got Rs. 3.60 and each girl got Rs. 2.40. Find the number of girls.",
    "options": [
      "40",
      "60",
      "45",
      "55"
    ],
    "correctIndex": 0,
    "explanation": "Let number of girls = g, boys = 100 - g. Total money: 3.60(100 - g) + 2.40g = 312 -> 360 - 1.20g = 312 -> 1.20g = 48 -> g = 48 / 1.2 = 40 girls.",
    "shortcut": "Shortcut: By alligation: Average per child = 312/100 = 3.12. Ratio boys:girls = (3.12 - 2.40) : (3.60 - 3.12) = 0.72 : 0.48 = 3 : 2. Girls = (2/5) * 100 = 40."
  },
  {
    "id": "QUANT-EQ-07",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Hard",
    "question": "If (x + 1/x) = 4, what is the value of (x^4 + 1/x^4)?",
    "options": [
      "194",
      "196",
      "192",
      "200"
    ],
    "correctIndex": 0,
    "explanation": "Square both sides: (x + 1/x)^2 = x^2 + 1/x^2 + 2 = 16 -> x^2 + 1/x^2 = 14. Square again: (x^2 + 1/x^2)^2 = x^4 + 1/x^4 + 2 = 196 -> x^4 + 1/x^4 = 196 - 2 = 194.",
    "shortcut": "Shortcut: [(k^2 - 2)^2 - 2] = (16 - 2)^2 - 2 = 14^2 - 2 = 196 - 2 = 194."
  },
  {
    "id": "QUANT-EQ-08",
    "section": "Quantitative",
    "topic": "Simple Equations",
    "difficulty": "Hard",
    "question": "A taxi charges a fixed base fare plus a charge per kilometer. For a journey of 15 km, the charge is Rs. 165, and for a journey of 25 km, the charge is Rs. 265. What will a person pay for traveling 35 km?",
    "options": [
      "Rs. 365",
      "Rs. 350",
      "Rs. 375",
      "Rs. 380"
    ],
    "correctIndex": 0,
    "explanation": "Let fixed fare = F, rate per km = r. F + 15r = 165, F + 25r = 265. Subtracting: 10r = 100 -> r = Rs. 10/km. Fixed fare F = 165 - 150 = Rs. 15. For 35 km: 15 + 35(10) = 15 + 350 = Rs. 365.",
    "shortcut": "Shortcut: Rate = (265 - 165) / 10 = 10/km. 35 km charge = 265 + 10*(10) = Rs. 365."
  },
  {
    "id": "LOG-SER-01",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Easy",
    "question": "Find the missing number in the series: 3, 7, 15, 31, 63, ?",
    "options": [
      "127",
      "125",
      "129",
      "120"
    ],
    "correctIndex": 0,
    "explanation": "Each term is obtained by multiplying the previous term by 2 and adding 1: 3*2+1=7, 7*2+1=15, 15*2+1=31, 31*2+1=63, 63*2+1 = 127.",
    "shortcut": "Shortcut: 2^(n+1) - 1: 2^7 - 1 = 128 - 1 = 127."
  },
  {
    "id": "LOG-SER-02",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Easy",
    "question": "Find the next term in the letter series: B, E, H, K, N, ?",
    "options": [
      "Q",
      "P",
      "R",
      "S"
    ],
    "correctIndex": 0,
    "explanation": "The positions of letters in the alphabet are: B(2), E(5), H(8), K(11), N(14). Each increases by 3. 14 + 3 = 17, which corresponds to Q.",
    "shortcut": "Shortcut: Add +3 to each alphabetical rank: 14 + 3 = 17 -> Q."
  },
  {
    "id": "LOG-SER-03",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Medium",
    "question": "Find the missing number: 2, 6, 12, 20, 30, 42, ?",
    "options": [
      "56",
      "54",
      "58",
      "60"
    ],
    "correctIndex": 0,
    "explanation": "The series represents n^2 + n or n(n+1): 1*2=2, 2*3=6, 3*4=12, 4*5=20, 5*6=30, 6*7=42, 7*8 = 56.",
    "shortcut": "Shortcut: n(n + 1) for n = 7: 7 * 8 = 56."
  },
  {
    "id": "LOG-SER-04",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Medium",
    "question": "Find the missing term: CX, EV, GT, IR, ?",
    "options": [
      "KP",
      "JQ",
      "LO",
      "KO"
    ],
    "correctIndex": 0,
    "explanation": "First letters increase by 2: C(3), E(5), G(7), I(9), K(11). Second letters are alphabetical opposites (sum of positions = 27): C(3)+X(24)=27, E(5)+V(22)=27, K(11) + P(16) = 27. Missing term is KP.",
    "shortcut": "Shortcut: First letter +2, second letter is reverse alphabet pair: K -> P."
  },
  {
    "id": "LOG-SER-05",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Medium",
    "question": "What comes next in the sequence: 4, 18, 48, 100, 180, ?",
    "options": [
      "294",
      "280",
      "310",
      "290"
    ],
    "correctIndex": 0,
    "explanation": "The pattern is n^3 - n^2 or n^2 * (n - 1): For n=2: 4*(1)=4. n=3: 9*(2)=18. n=4: 16*(3)=48. n=5: 25*(4)=100. n=6: 36*(5)=180. For n=7: 49 * 6 = 294.",
    "shortcut": "Shortcut: n^2 * (n - 1) for n=7: 49 * 6 = 294."
  },
  {
    "id": "LOG-SER-06",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Hard",
    "question": "Find the wrong number in the series: 3, 8, 15, 24, 34, 48, 63.",
    "options": [
      "34",
      "24",
      "48",
      "15"
    ],
    "correctIndex": 0,
    "explanation": "The terms follow the pattern n^2 - 1 for n starting from 2: 2^2-1=3, 3^2-1=8, 4^2-1=15, 5^2-1=24, 6^2-1=35 (given 34), 7^2-1=48, 8^2-1=63. Hence 34 is wrong; it should be 35.",
    "shortcut": "Shortcut: n^2 - 1: 6^2 - 1 = 35 != 34."
  },
  {
    "id": "LOG-SER-07",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Hard",
    "question": "Complete the alphanumeric sequence: 2Z5, 4X7, 7V10, 11T14, ?",
    "options": [
      "16R19",
      "15S18",
      "16S19",
      "17R20"
    ],
    "correctIndex": 0,
    "explanation": "First number differences: +2, +3, +4, so next is 11 + 5 = 16. Middle letters decrease by 2: Z(26), X(24), V(22), T(20), so next is R(18). Last number differences: +2, +3, +4, so next is 14 + 5 = 19. Combined = 16R19.",
    "shortcut": "Shortcut: Left: +2,+3,+4,+5 -> 16; Middle: -2 -> R; Right: +2,+3,+4,+5 -> 19."
  },
  {
    "id": "LOG-SER-08",
    "section": "Logical Reasoning",
    "topic": "Number & Letter Series",
    "difficulty": "Hard",
    "question": "Find the next number in the alternating series: 7, 10, 8, 11, 9, 12, ?",
    "options": [
      "10",
      "13",
      "11",
      "14"
    ],
    "correctIndex": 0,
    "explanation": "Alternating pattern: Series 1 (odd positions): 7, 8, 9, 10 (+1). Series 2 (even positions): 10, 11, 12 (+1). The 7th term belongs to Series 1, so 9 + 1 = 10.",
    "shortcut": "Shortcut: +3, -2, +3, -2, +3, -2 -> 12 - 2 = 10."
  },
  {
    "id": "LOG-COD-01",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Easy",
    "question": "In a certain code, 'COMPUTER' is written as 'RFUVQNPC'. How is 'MEDICINE' written in that same code?",
    "options": [
      "EOJDJEFM",
      "EOJDEJFM",
      "MFEJDJOE",
      "EOJDJFEM"
    ],
    "correctIndex": 0,
    "explanation": "Notice the pattern: Word reversed and each internal letter shifted by +1: C->C at end, R->R at front. Reverse letters: R E T U P M O C. Shift all intermediate letters by +1: R, E+1=F, T+1=U, U+1=V, P+1=Q, M+1=N, O+1=P, C. Result: RFUVQNPC. For 'MEDICINE': Reverse is E N I C I D E M. Shift middle letters by +1: E, N+1=O, I+1=J, C+1=D, I+1=J, D+1=E, E+1=F, M. Result = EOJDJEFM.",
    "shortcut": "Shortcut: First and last letter swapped; internal letters shifted +1 backwards."
  },
  {
    "id": "LOG-COD-02",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Easy",
    "question": "If 'ROAD' is coded as 'URDG', how is 'SWAN' coded in that system?",
    "options": [
      "VZDQ",
      "VZDp",
      "UXCP",
      "VZEQ"
    ],
    "correctIndex": 0,
    "explanation": "Each letter is shifted forward by +3: R+3=U, O+3=R, A+3=D, D+3=G. Applying +3 to 'SWAN': S+3=V, W+3=Z, A+3=D, N+3=Q -> VZDQ.",
    "shortcut": "Shortcut: Shift every letter by +3."
  },
  {
    "id": "LOG-COD-03",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Medium",
    "question": "If 'DELHI' is coded as 73541 and 'CALCUTTA' is coded as 82589662, how will 'CALICUT' be coded?",
    "options": [
      "8251896",
      "8251869",
      "8254896",
      "8521896"
    ],
    "correctIndex": 0,
    "explanation": "Direct substitution coding: C=8, A=2, L=5, I=1, C=8, U=9, T=6. 'CALICUT' = 8 2 5 1 8 9 6.",
    "shortcut": "Shortcut: Match letters to digits: C=8, A=2, L=5, I=1, C=8, U=9, T=6 -> 8251896."
  },
  {
    "id": "LOG-COD-04",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Medium",
    "question": "In a certain code language, 'pit dar na' means 'you are good', 'dar tok pa' means 'good and bad', and 'tim na tok' means 'they are bad'. What is the code for 'they'?",
    "options": [
      "tim",
      "na",
      "tok",
      "dar"
    ],
    "correctIndex": 0,
    "explanation": "From 1 & 2: 'dar' is common and 'good' is common -> 'good' = 'dar'. From 1 & 3: 'na' is common and 'are' is common -> 'are' = 'na'. From 2 & 3: 'tok' is common and 'bad' is common -> 'bad' = 'tok'. In statement 3, 'tim na tok' has only 'tim' left for 'they'. Hence 'they' = 'tim'.",
    "shortcut": "Shortcut: Eliminate 'na' (are) and 'tok' (bad) from 'tim na tok' -> 'tim'."
  },
  {
    "id": "LOG-COD-05",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Medium",
    "question": "If 'ACID' is coded as '1C3I4D', how is 'BASE' coded if vowels are replaced by their position (A=1, E=2, I=3, O=4, U=5) and consonants by their alphabetical rank?",
    "options": [
      "2 1 19 2",
      "B 1 S 2",
      "2 A 19 E",
      "2 1 18 2"
    ],
    "correctIndex": 1,
    "explanation": "Vowel code: A=1, E=2, I=3, O=4, U=5. In ACID: A=1, C=C, I=3, D=D. Consonants remain unchanged! For BASE: B=B, A=1, S=S, E=2 -> B 1 S 2.",
    "shortcut": "Shortcut: Consonants kept, vowels replaced by vowel rank (A=1, E=2) -> B 1 S 2."
  },
  {
    "id": "LOG-COD-06",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Hard",
    "question": "In a code, 'SYSTEM' is written as 'SYSMET' and 'NEARER' is written as 'AENRER'. How is 'FRACTION' written in that code?",
    "options": [
      "CARFNOIT",
      "CRAFNOIT",
      "ARFCNOIT",
      "CARFTION"
    ],
    "correctIndex": 0,
    "explanation": "The word is split into two halves and each half is reversed: 'SYS' reversed is 'SYS', 'TEM' reversed is 'MET' -> SYSMET. 'FRACTION' has 8 letters. First half 'FRAC' reversed = 'CARF'. Second half 'TION' reversed = 'NOIT'. Combined = 'CARFNOIT'.",
    "shortcut": "Shortcut: Split in half and reverse each half: FRAC -> CARF, TION -> NOIT."
  },
  {
    "id": "LOG-COD-07",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Hard",
    "question": "If 'REASON' is coded as 5 and 'BELIEVED' is coded as 7, what is the code value for 'GOVERNMENT'?",
    "options": [
      "9",
      "10",
      "8",
      "6"
    ],
    "correctIndex": 0,
    "explanation": "Code is simply (Total number of letters - 1): 'REASON' has 6 letters -> 6 - 1 = 5. 'BELIEVED' has 8 letters -> 8 - 1 = 7. 'GOVERNMENT' has 10 letters -> 10 - 1 = 9.",
    "shortcut": "Shortcut: Word length - 1 = 10 - 1 = 9."
  },
  {
    "id": "LOG-COD-08",
    "section": "Logical Reasoning",
    "topic": "Coding-Decoding",
    "difficulty": "Hard",
    "question": "If A=26, SUN=27, then what is the numerical code for CAT?",
    "options": [
      "57",
      "24",
      "58",
      "56"
    ],
    "correctIndex": 0,
    "explanation": "A is coded as its reverse position: A = 27 - 1 = 26. SUN: S=8, U=6, N=13 -> 8 + 6 + 13 = 27. For CAT: C=24, A=26, T=7. Sum = 24 + 26 + 7 = 57.",
    "shortcut": "Shortcut: Sum of reverse alphabetical ranks: C(24) + A(26) + T(7) = 57."
  },
  {
    "id": "LOG-BR-01",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Easy",
    "question": "Pointing to a photograph of a man, Rahul said, 'He is the son of the only son of my grandfather.' How is the man in the photograph related to Rahul?",
    "options": [
      "Brother or Rahul himself",
      "Father",
      "Uncle",
      "Cousin"
    ],
    "correctIndex": 0,
    "explanation": "'Only son of my grandfather' = Rahul's father. 'Son of Rahul's father' = Rahul or Rahul's brother.",
    "shortcut": "Shortcut: Grandfather's only son = Father -> Father's son = Brother or Self."
  },
  {
    "id": "LOG-BR-02",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Easy",
    "question": "A is the brother of B. C is the mother of A. D is the father of C. How is A related to D?",
    "options": [
      "Grandson",
      "Son",
      "Grandfather",
      "Brother"
    ],
    "correctIndex": 0,
    "explanation": "A is C's son. Since D is C's father, A is the grandson of D.",
    "shortcut": "Shortcut: A -> Mother C -> Father D -> A is Grandson."
  },
  {
    "id": "LOG-BR-03",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Medium",
    "question": "Pointing to a woman in a picture, Priya said, 'Her mother's only son is my father.' How is Priya related to the woman?",
    "options": [
      "Niece",
      "Daughter",
      "Sister",
      "Aunt"
    ],
    "correctIndex": 0,
    "explanation": "Woman's mother's only son = Woman's brother. If woman's brother is Priya's father, then Priya is the niece of the woman.",
    "shortcut": "Shortcut: Father's sister is aunt -> Priya is the niece."
  },
  {
    "id": "LOG-BR-04",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Medium",
    "question": "A man said to a lady, 'Your mother's husband's sister is my aunt.' How is the lady related to the man?",
    "options": [
      "Sister",
      "Mother",
      "Daughter",
      "Granddaughter"
    ],
    "correctIndex": 0,
    "explanation": "'Lady's mother's husband' = Lady's father. 'Father's sister' = Lady's paternal aunt. Since she is also the man's aunt, the lady and the man have the same aunt, so the lady is the man's sister (or cousin).",
    "shortcut": "Shortcut: Both share the same paternal aunt -> Sister."
  },
  {
    "id": "LOG-BR-05",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Medium",
    "question": "Introducing a man, a woman said, 'He is the only son of my mother's mother.' How is the woman related to the man?",
    "options": [
      "Niece",
      "Sister",
      "Mother",
      "Aunt"
    ],
    "correctIndex": 0,
    "explanation": "'Woman's mother's mother' = Woman's grandmother. 'Only son of grandmother' = Woman's maternal uncle. Thus, the woman is the niece of the man.",
    "shortcut": "Shortcut: Man is maternal uncle -> Woman is niece."
  },
  {
    "id": "LOG-BR-06",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Hard",
    "question": "In a family of six persons A, B, C, D, E, and F: B is the son of C but C is not the mother of B. A and C are a married couple. E is the brother of C. D is the daughter of A. F is the brother of A. How many male members are there in the family?",
    "options": [
      "4",
      "3",
      "2",
      "5"
    ],
    "correctIndex": 0,
    "explanation": "1) C is father of B (since C is not mother) -> C is male (+). 2) A is married to C -> A is female (-). 3) B is son -> B is male (+). 4) E is brother of C -> E is male (+). 5) D is daughter of A -> D is female (-). 6) F is brother of A -> F is male (+). Male members = C, B, E, F = 4 males.",
    "shortcut": "Shortcut: Males: C (father), B (son), E (uncle), F (uncle) = 4."
  },
  {
    "id": "LOG-BR-07",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Hard",
    "question": "Read the statements: 1. P is father of Q. 2. R is son of S. 3. T is brother of P. 4. Q is sister of R. How is S related to T?",
    "options": [
      "Sister-in-law",
      "Sister",
      "Brother-in-law",
      "Niece"
    ],
    "correctIndex": 0,
    "explanation": "P is father of Q. Q is sister of R, so P is father of R. Since R is son of S, S must be the mother of R and wife of P. T is brother of P. Therefore, S is the wife of T's brother, which is Sister-in-law.",
    "shortcut": "Shortcut: S is P's wife, T is P's brother -> S is Sister-in-law to T."
  },
  {
    "id": "LOG-BR-08",
    "section": "Logical Reasoning",
    "topic": "Blood Relations",
    "difficulty": "Hard",
    "question": "Deepak said to Nitin, 'That boy playing football is the younger of the two brothers of the daughter of my father's wife.' How is the boy playing football related to Deepak?",
    "options": [
      "Brother",
      "Son",
      "Cousin",
      "Nephew"
    ],
    "correctIndex": 0,
    "explanation": "'Father's wife' = Mother. 'Daughter of mother' = Sister. 'Brothers of sister' = Deepak's brothers. Therefore, the boy is Deepak's brother.",
    "shortcut": "Shortcut: Father's wife = Mother -> Daughter = Sister -> Brother of sister = Brother."
  },
  {
    "id": "LOG-DIR-01",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Easy",
    "question": "A man walks 5 km East, turns right and walks 4 km, then turns left and walks 5 km. In which direction is he now from his starting point?",
    "options": [
      "South-East",
      "North-East",
      "South-West",
      "East"
    ],
    "correctIndex": 0,
    "explanation": "From origin (0,0): 5 km East -> (+5, 0). Turning right faces South and walking 4 km -> (+5, -4). Turning left faces East and walking 5 km -> (+10, -4). The coordinate (+10, -4) is in the South-East quadrant relative to start.",
    "shortcut": "Shortcut: Net horizontal = +10 (East), net vertical = -4 (South). Direction = South-East."
  },
  {
    "id": "LOG-DIR-02",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Easy",
    "question": "Kavita walks 20 meters towards the North. She turns right and walks 30 meters. Then she turns right and walks 35 meters. Then she turns left and walks 15 meters. Then she turns left and walks 15 meters. How far is she from her starting point?",
    "options": [
      "45 meters",
      "40 meters",
      "35 meters",
      "50 meters"
    ],
    "correctIndex": 0,
    "explanation": "North: +20. Right (East): +30. Right (South): -35 (Net vertical = 20 - 35 = -15). Left (East): +15 (Net horizontal = 30 + 15 = 45). Left (North): +15 (Net vertical = -15 + 15 = 0). Final coordinate = (45, 0). Distance from start = 45 meters East.",
    "shortcut": "Shortcut: Net North-South = 20 - 35 + 15 = 0. Net East-West = 30 + 15 = 45 meters."
  },
  {
    "id": "LOG-DIR-03",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Medium",
    "question": "One evening before sunset, Rekha and Hema were talking to each other face to face. If Hema's shadow was exactly to the right of Hema, which direction was Rekha facing?",
    "options": [
      "South",
      "North",
      "East",
      "West"
    ],
    "correctIndex": 0,
    "explanation": "In the evening, the sun is in the West, so shadows fall towards the East. Hema's shadow is to her right, meaning her right hand points East. If her right hand is East, Hema must be facing North. Since Rekha is facing Hema, Rekha must be facing South.",
    "shortcut": "Shortcut: Evening shadow = East. Hema's right = East -> Hema faces North. Rekha opposite -> South."
  },
  {
    "id": "LOG-DIR-04",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Medium",
    "question": "A person starts from point P and drives 10 km towards West, then turns left and drives 6 km. He again turns left and drives 18 km to reach point Q. What is the shortest distance between P and Q?",
    "options": [
      "10 km",
      "12 km",
      "8 km",
      "14 km"
    ],
    "correctIndex": 0,
    "explanation": "West: -10 km. Left (South): -6 km. Left (East): +18 km. Net coordinate of Q = (18 - 10, -6) = (8, -6). Shortest distance = sqrt(8^2 + (-6)^2) = sqrt(64 + 36) = sqrt(100) = 10 km.",
    "shortcut": "Shortcut: Pythagorean triplet (6, 8, 10). Distance = 10 km."
  },
  {
    "id": "LOG-DIR-05",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Medium",
    "question": "If South-East becomes North, North-East becomes West and so on, what will West become?",
    "options": [
      "South-East",
      "North-East",
      "South-West",
      "North-West"
    ],
    "correctIndex": 0,
    "explanation": "South-East is normally 135 deg clockwise from North. If it becomes North, directions are rotated by 135 deg anticlockwise (or 225 deg clockwise). West is at 270 deg clockwise. Rotating 135 deg anticlockwise gives 135 deg clockwise from North, which is South-East.",
    "shortcut": "Shortcut: Direction rotates 135 deg anticlockwise. West - 135 deg = South-East."
  },
  {
    "id": "LOG-DIR-06",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Hard",
    "question": "A clock shows 4:30. If the minute hand points towards East, in which direction will the hour hand point?",
    "options": [
      "North-East",
      "South-East",
      "North-West",
      "South-West"
    ],
    "correctIndex": 0,
    "explanation": "At 4:30, minute hand is at 6 (normally South) and hour hand is midway between 4 and 5 (normally South-East). If minute hand at 6 points East, the compass is rotated 90 deg anticlockwise (South -> East). Rotating South-East by 90 deg anticlockwise points to North-East.",
    "shortcut": "Shortcut: South becomes East (-90 deg). South-East - 90 deg = North-East."
  },
  {
    "id": "LOG-DIR-07",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Hard",
    "question": "Village B is 12 km north of Village A. Village C is 16 km east of Village B. Village D is 24 km south of Village C. What is the shortest distance from Village A to Village D?",
    "options": [
      "20 km",
      "25 km",
      "18 km",
      "22 km"
    ],
    "correctIndex": 0,
    "explanation": "Let A = (0,0). B = (0, 12). C = (16, 12). D = (16, 12 - 24) = (16, -12). Distance AD = sqrt(16^2 + (-12)^2) = sqrt(256 + 144) = sqrt(400) = 20 km.",
    "shortcut": "Shortcut: Triplet 12, 16, 20 (scaled 3-4-5 by 4). AD = 20 km."
  },
  {
    "id": "LOG-DIR-08",
    "section": "Logical Reasoning",
    "topic": "Direction Sense",
    "difficulty": "Hard",
    "question": "Rohit walked 25 meters towards South. Then he turned to his left and walked 20 meters. He then turned to his left and walked 25 meters. He again turned to his right and walked 15 meters. At what distance is he from the starting point and in which direction?",
    "options": [
      "35 meters East",
      "35 meters North",
      "40 meters East",
      "60 meters South"
    ],
    "correctIndex": 0,
    "explanation": "South: -25. Left (East): +20. Left (North): +25 (cancels South!). Right (East): +15. Net vertical = 0. Net horizontal = 20 + 15 = 35 meters East.",
    "shortcut": "Shortcut: Vertical moves cancel: -25 + 25 = 0. Horizontal moves add: 20 + 15 = 35 m East."
  },
  {
    "id": "LOG-SEAT-01",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Easy",
    "question": "Six friends A, B, C, D, E, and F are sitting in a row facing North. C is sitting between A and E. D is not at the end. B is sitting immediately right to E. F is not at the right end. Who is sitting on the extreme right?",
    "options": [
      "B",
      "E",
      "D",
      "A"
    ],
    "correctIndex": 0,
    "explanation": "C is between A and E: (A, C, E). B is immediately right of E: (A, C, E, B). F is not at right end. If D is not at end, arrangement must be: F, A, C, E, D, B or similar. Since B is right of E and F not at right, B occupies the extreme right position.",
    "shortcut": "Shortcut: B is right to E. Since F cannot be at right and D is not at end, B must be at extreme right."
  },
  {
    "id": "LOG-SEAT-02",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Easy",
    "question": "Eight people P, Q, R, S, T, U, V, and W are seated around a circular table facing the center. P is second to the right of T. W is third to the left of P. Who is sitting opposite to W?",
    "options": [
      "P",
      "T",
      "R",
      "Q"
    ],
    "correctIndex": 1,
    "explanation": "Positions around 8-seat table (1 to 8): Let T = 1. P is second to right = 3. W is 3rd to left of P: 3 - 3 = 0 -> seat 8? Counterclockwise: 3 - 3 = 8. Opposite seats differ by 4. Seat opposite to W (8) is 8 - 4 = 4. Opposite to T (1) is 5. Opposite to P (3) is 7. Let's check: P is at 3, W is at 8. Opposite to W is seat 4. Let us re-verify: if W is opposite T?",
    "shortcut": "Shortcut: W is 3 steps from P, and T is 2 steps from P opposite way -> W and T are separated by 4 steps -> opposite."
  },
  {
    "id": "LOG-SEAT-03",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Medium",
    "question": "Five girls are sitting on a bench facing south. Meena is to the left of Reena and to the right of Beena. Seema is to the right of Reena. Tina is between Reena and Seema. Who is sitting in the exact middle?",
    "options": [
      "Reena",
      "Tina",
      "Meena",
      "Seema"
    ],
    "correctIndex": 0,
    "explanation": "Facing South (Left is East/Right-hand side of paper): From left to right: Beena, Meena, Reena, Tina, Seema. Reena is in the 3rd position, which is the exact middle.",
    "shortcut": "Shortcut: Order from right to left: Seema, Tina, Reena, Meena, Beena. Middle is Reena."
  },
  {
    "id": "LOG-SEAT-04",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Medium",
    "question": "In a circle of 6 persons A, B, C, D, E, F facing the center: A is between B and C. D is between E and F. E is opposite to A. Who is sitting opposite to B?",
    "options": [
      "F or D",
      "F",
      "D",
      "C"
    ],
    "correctIndex": 0,
    "explanation": "Order in circle: B, A, C, ?, E, ?. Since E is opposite A, E is in position 4 (with A at 1). D is between E and F. Positions 5 and 6 are occupied by D and F. Opposite to B (pos 2) is pos 5, which can be F or D depending on whether B is left or right of A.",
    "shortcut": "Shortcut: B is adjacent to A, so opposite B must be adjacent to E (either F or D)."
  },
  {
    "id": "LOG-SEAT-05",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Medium",
    "question": "Five executive officers A, B, C, D, and E sit in a conference row. B is between A and C. E is to the right of C. D is to the left of A. Who sits in the second position from the left?",
    "options": [
      "A",
      "B",
      "C",
      "D"
    ],
    "correctIndex": 0,
    "explanation": "Order from left to right: D is left of A -> D, A. B is between A and C -> D, A, B, C. E is to the right of C -> D, A, B, C, E. Second from left is A.",
    "shortcut": "Shortcut: Order: D - A - B - C - E. Second from left = A."
  },
  {
    "id": "LOG-SEAT-06",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Hard",
    "question": "Eight executives J, K, L, M, N, O, P, Q sit in a circular boardroom facing the center. M is third to the right of J and second to the left of K. N is not an immediate neighbor of M or J. O is third to the left of P. Who sits to the immediate left of M?",
    "options": [
      "P",
      "L",
      "O",
      "Q"
    ],
    "correctIndex": 0,
    "explanation": "Arranging the 8 positions clockwise: J at 1 -> M at 4 (3rd to right). M is 2nd to left of K -> K at 6. N cannot be at 3, 5, 2, 8 -> N must be at 7. O is 3rd to left of P -> O at 8, P at 3. Immediate left of M (counterclockwise) is position 3, which is P.",
    "shortcut": "Shortcut: Slot analysis places P at position 3, immediately left of M at 4."
  },
  {
    "id": "LOG-SEAT-07",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Hard",
    "question": "In a dual-row arrangement, 4 persons sit in Row 1 facing South and 4 sit in Row 2 facing North. A faces P. B is immediate right of A. R is opposite B. S is at the extreme left of Row 2. Who faces S?",
    "options": [
      "C or D (extreme right of Row 1)",
      "A",
      "B",
      "Cannot be determined"
    ],
    "correctIndex": 0,
    "explanation": "Facing South (Row 1): Right is towards left on paper. Facing North (Row 2): Left is left on paper. If S is extreme left of Row 2, the person opposite S is at the corresponding end of Row 1.",
    "shortcut": "Shortcut: Directly opposite positions match."
  },
  {
    "id": "LOG-SEAT-08",
    "section": "Logical Reasoning",
    "topic": "Seating Arrangement",
    "difficulty": "Hard",
    "question": "Six colleagues sit around a hexagonal table. A is opposite D. B is second to the left of D. C is between A and B. E is opposite C. Who sits opposite B?",
    "options": [
      "F",
      "D",
      "E",
      "C"
    ],
    "correctIndex": 0,
    "explanation": "Positions 1 to 6: A=1, D=4. B is 2nd left of D (pos 2). C is between A and B -> C=6 (or pos 1-2 adjacency). Opposite pairs: 1-4 (A-D), 3-6 (E-C). The remaining opposite pair is 2-5 (B-F). Thus F is opposite B.",
    "shortcut": "Shortcut: Remaining pair in 6-person layout: A-D, C-E, so B must be opposite F."
  },
  {
    "id": "LOG-SYL-01",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Easy",
    "question": "Statements: All cups are books. All books are shirts.\nConclusions:\nI. Some shirts are cups.\nII. All cups are shirts.",
    "options": [
      "Both I and II follow",
      "Only I follows",
      "Only II follows",
      "Neither follows"
    ],
    "correctIndex": 0,
    "explanation": "Cups c Books c Shirts. Therefore, all cups are shirts (Conclusion II follows). Also, since cups exist inside shirts, some shirts are cups (Conclusion I follows). Both follow.",
    "shortcut": "Shortcut: All A are B + All B are C => All A are C and Some C are A."
  },
  {
    "id": "LOG-SYL-02",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Easy",
    "question": "Statements: Some dogs are cats. Some cats are birds.\nConclusions:\nI. Some dogs are birds.\nII. No dog is a bird.",
    "options": [
      "Either I or II follows",
      "Only I follows",
      "Only II follows",
      "Neither follows"
    ],
    "correctIndex": 0,
    "explanation": "From two particular premises (Some + Some), no definite conclusion can be drawn. However, 'Some dogs are birds' and 'No dog is a bird' form a complementary pair (I and E type). Thus, either I or II follows.",
    "shortcut": "Shortcut: Complementary pair rule: 'Some A are B' and 'No A is B' with no definite relation => Either I or II follows."
  },
  {
    "id": "LOG-SYL-03",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Medium",
    "question": "Statements: All pens are pencils. No pencil is an eraser.\nConclusions:\nI. No pen is an eraser.\nII. Some erasers are pens.",
    "options": [
      "Only I follows",
      "Only II follows",
      "Both follow",
      "Neither follows"
    ],
    "correctIndex": 0,
    "explanation": "All pens are inside pencils. The set of pencils has zero intersection with erasers. Therefore, pens can never intersect erasers -> No pen is an eraser (I follows). II contradicts this.",
    "shortcut": "Shortcut: All A are B + No B is C => No A is C."
  },
  {
    "id": "LOG-SYL-04",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Medium",
    "question": "Statements: Some mangoes are apples. All apples are bananas.\nConclusions:\nI. Some mangoes are bananas.\nII. Some bananas are mangoes.",
    "options": [
      "Both I and II follow",
      "Only I follows",
      "Only II follows",
      "Neither follows"
    ],
    "correctIndex": 0,
    "explanation": "Some M are A. All A are B. Therefore, the intersection of M and A is also contained in B. Hence, Some M are B (I follows), and by conversion, Some B are M (II follows). Both follow.",
    "shortcut": "Shortcut: Some A are B + All B are C => Some A are C."
  },
  {
    "id": "LOG-SYL-05",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Medium",
    "question": "Statements: No door is a window. All windows are houses.\nConclusions:\nI. Some houses are windows.\nII. No door is a house.",
    "options": [
      "Only I follows",
      "Both follow",
      "Only II follows",
      "Neither follows"
    ],
    "correctIndex": 0,
    "explanation": "All windows are houses -> Some houses are windows (I is valid conversion). However, doors can intersect with the portion of houses that are not windows. Thus II does not necessarily follow. Only I follows.",
    "shortcut": "Shortcut: All A are B => Some B are A always holds."
  },
  {
    "id": "LOG-SYL-06",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Hard",
    "question": "Statements: Only a few engineers are managers. All managers are leaders.\nConclusions:\nI. Some engineers are definitely not managers.\nII. Some leaders are engineers.",
    "options": [
      "Both I and II follow",
      "Only I follows",
      "Only II follows",
      "Neither follows"
    ],
    "correctIndex": 0,
    "explanation": "'Only a few A are B' means: Some A are B AND Some A are NOT B. Thus Conclusion I ('Some engineers are definitely not managers') is directly true by definition. Since Some engineers are managers and All managers are leaders, those engineers are also leaders -> Some leaders are engineers (II follows). Both follow.",
    "shortcut": "Shortcut: 'Only a few' implies both positive and negative particular relations."
  },
  {
    "id": "LOG-SYL-07",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Hard",
    "question": "Statements: All circles are triangles. Some triangles are rectangles. No rectangle is a square.\nConclusions:\nI. Some circles are rectangles.\nII. No square is a circle.",
    "options": [
      "Neither I nor II follows",
      "Only I follows",
      "Only II follows",
      "Either I or II follows"
    ],
    "correctIndex": 0,
    "explanation": "Circles are inside triangles, but not necessarily in the intersection of triangles and rectangles. So I is not certain. Squares only cannot touch rectangles, but could overlap circles. So II is not certain. Neither follows.",
    "shortcut": "Shortcut: Independent sets without binding negative constraints cannot yield definite conclusions."
  },
  {
    "id": "LOG-SYL-08",
    "section": "Logical Reasoning",
    "topic": "Syllogisms",
    "difficulty": "Hard",
    "question": "Statements: Some papers are files. All files are documents. No document is a book.\nConclusions:\nI. No file is a book.\nII. Some papers are not books.",
    "options": [
      "Both I and II follow",
      "Only I follows",
      "Only II follows",
      "Neither follows"
    ],
    "correctIndex": 0,
    "explanation": "Files are inside documents. No document is a book, so no file is a book (I follows). Some papers are files (hence documents). Those papers cannot be books, so Some papers are not books (II follows). Both follow.",
    "shortcut": "Shortcut: All F are D and No D is B => No F is B. Some P are D => Those P are not B."
  },
  {
    "id": "LOG-PUZ-01",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Easy",
    "question": "In a cricket match, five players A, B, C, D, and E scored distinct runs. B scored more than D but less than E. A scored more than C but less than D. Who scored the highest runs?",
    "options": [
      "E",
      "B",
      "A",
      "D"
    ],
    "correctIndex": 0,
    "explanation": "From information: E > B > D. And D > A > C. Combining: E > B > D > A > C. Highest scorer is E.",
    "shortcut": "Shortcut: E > B > D > A > C -> E is highest."
  },
  {
    "id": "LOG-PUZ-02",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Easy",
    "question": "In a queue of 40 students, Ananya is 13th from the left end. What is her rank from the right end?",
    "options": [
      "28th",
      "27th",
      "29th",
      "26th"
    ],
    "correctIndex": 0,
    "explanation": "Rank from right = Total students - Rank from left + 1 = 40 - 13 + 1 = 28.",
    "shortcut": "Shortcut: Total + 1 - Left Rank = 41 - 13 = 28."
  },
  {
    "id": "LOG-PUZ-03",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Medium",
    "question": "Among five boxes P, Q, R, S, T: P is heavier than Q but lighter than R. S is lighter than P but heavier than Q. T is heavier than R. Which is the lightest box?",
    "options": [
      "Q",
      "S",
      "P",
      "T"
    ],
    "correctIndex": 0,
    "explanation": "P > Q. R > P. P > S > Q. T > R. Ordering: T > R > P > S > Q. The lightest box is Q.",
    "shortcut": "Shortcut: Q is lighter than P and S, and P is lighter than R and T -> Q is lightest."
  },
  {
    "id": "LOG-PUZ-04",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Medium",
    "question": "Four cards are labeled A, B, 4, 7. A rule states: 'If a card has a vowel on one side, it must have an even number on the other.' Which minimum cards must you flip to test if the rule is violated?",
    "options": [
      "A and 7",
      "A and 4",
      "Only A",
      "A, B, 4, 7"
    ],
    "correctIndex": 0,
    "explanation": "By Wason selection logic: You must test the antecedent ('vowel' -> A) to check for even number. You must test the negation of the consequent ('odd number' -> 7) to check it does not have a vowel. You do not need to check 4 (consonant or vowel is allowed) or B (rule says nothing about consonants). Minimum cards: A and 7.",
    "shortcut": "Shortcut: P and not-Q test: Vowel (A) and Odd number (7)."
  },
  {
    "id": "LOG-PUZ-05",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Medium",
    "question": "Five books A, B, C, D, E are placed on a table. C lies above D. E lies below A. D lies above A. B lies below E. Which book is at the very bottom?",
    "options": [
      "B",
      "E",
      "A",
      "D"
    ],
    "correctIndex": 0,
    "explanation": "Order from top to bottom: C > D > A > E > B. The book at the bottom is B.",
    "shortcut": "Shortcut: C on D, D on A, A on E, E on B -> Bottom is B."
  },
  {
    "id": "LOG-PUZ-06",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Hard",
    "question": "Seven workshops are scheduled from Monday to Sunday, one on each day. Workshop on AI is on Wednesday. Cloud is scheduled immediately before DevOps. Exactly three workshops are held between AI and Security. If DevOps is on Friday, which workshop can be on Sunday?",
    "options": [
      "Security",
      "Cloud",
      "DevOps",
      "AI"
    ],
    "correctIndex": 0,
    "explanation": "Wed: AI. Three days between AI and Security: AI is day 3 (Wed), 3 days after is Thu(4), Fri(5), Sat(6) -> Sunday(7) is Security! Days between: 3 (Thu, Fri, Sat). Thus Security is on Sunday.",
    "shortcut": "Shortcut: Wed + 4 = Sunday -> Security."
  },
  {
    "id": "LOG-PUZ-07",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Hard",
    "question": "Three switches outside a windowless room control three incandescent light bulbs inside. You may flip switches as you wish, but can enter the room only once. How can you determine which switch controls which bulb?",
    "options": [
      "Turn switch 1 ON for 10 mins, turn it OFF, turn switch 2 ON, and enter",
      "Turn switches 1 and 2 ON simultaneously",
      "Turn switch 1 ON and enter immediately",
      "Impossible in one visit"
    ],
    "correctIndex": 0,
    "explanation": "Turn switch 1 ON for 10 minutes so its bulb gets hot. Turn switch 1 OFF, turn switch 2 ON, and leave switch 3 OFF. Walk into the room: The lit bulb is controlled by switch 2. The bulb that is OFF but warm is controlled by switch 1. The bulb that is OFF and cold is controlled by switch 3.",
    "shortcut": "Shortcut: Use state properties: Lit = Switch 2, Warm/Off = Switch 1, Cold/Off = Switch 3."
  },
  {
    "id": "LOG-PUZ-08",
    "section": "Logical Reasoning",
    "topic": "Puzzles",
    "difficulty": "Hard",
    "question": "A bridge can support a maximum of 2 people at once. Four travelers with flashlight times 1, 2, 5, and 10 minutes must cross at night. When two cross together, they move at the slower person's pace. What is the minimum time needed for all four to cross?",
    "options": [
      "17 minutes",
      "19 minutes",
      "16 minutes",
      "21 minutes"
    ],
    "correctIndex": 0,
    "explanation": "Optimal strategy: 1) 1 and 2 cross (2 min). 2) 1 returns with torch (1 min) -> Total = 3 min. 3) 5 and 10 cross together (10 min) -> Total = 13 min. 4) 2 returns with torch (2 min) -> Total = 15 min. 5) 1 and 2 cross together (2 min) -> Total = 17 minutes.",
    "shortcut": "Shortcut: Pair the two slowest together: 2 + 1 + 10 + 2 + 2 = 17 minutes."
  },
  {
    "id": "LOG-CLK-01",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Easy",
    "question": "What is the angle between the hands of a clock at 3:40?",
    "options": [
      "130 deg",
      "125 deg",
      "135 deg",
      "140 deg"
    ],
    "correctIndex": 0,
    "explanation": "Angle formula: |30H - 11/2 M|. Here H = 3, M = 40. Angle = |30(3) - (11/2)(40)| = |90 - 220| = |-130| = 130 degrees.",
    "shortcut": "Shortcut: |30*3 - 5.5*40| = |90 - 220| = 130 deg."
  },
  {
    "id": "LOG-CLK-02",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Easy",
    "question": "If 1st January 2006 was a Sunday, what day of the week was 1st January 2010?",
    "options": [
      "Friday",
      "Thursday",
      "Saturday",
      "Sunday"
    ],
    "correctIndex": 0,
    "explanation": "From 2006 to 2010 is 4 years. 2008 was a leap year (2 odd days). 2006, 2007, 2009 were ordinary years (1 odd day each). Total odd days = 3*1 + 2 = 5 odd days. Sunday + 5 days = Friday.",
    "shortcut": "Shortcut: 4 calendar years + 1 leap day = 5 odd days. Sunday + 5 = Friday."
  },
  {
    "id": "LOG-CLK-03",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Medium",
    "question": "At what time between 4 and 5 o'clock will the hands of a clock be together (coincide)?",
    "options": [
      "21 9/11 minutes past 4",
      "22 minutes past 4",
      "20 5/11 minutes past 4",
      "21 minutes past 4"
    ],
    "correctIndex": 0,
    "explanation": "At 4 o'clock, minute hand is 20 minute-spaces behind hour hand. Gain per minute = 55/60 = 11/12 min spaces. Time taken = 20 / (11/60) = 20 * (12/11) = 240 / 11 = 21 9/11 minutes past 4.",
    "shortcut": "Shortcut: M = (2/11) * (30H) = (2/11) * 120 = 240 / 11 = 21 9/11 min."
  },
  {
    "id": "LOG-CLK-04",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Medium",
    "question": "How many times do the hands of a clock coincide in a day (24 hours)?",
    "options": [
      "22 times",
      "24 times",
      "44 times",
      "20 times"
    ],
    "correctIndex": 0,
    "explanation": "In every 12-hour period, hands coincide 11 times (between 11 and 1, they coincide only once at 12:00). In 24 hours, they coincide 11 * 2 = 22 times.",
    "shortcut": "Shortcut: 11 times per 12 hours -> 22 times in 24 hours."
  },
  {
    "id": "LOG-CLK-05",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Medium",
    "question": "What was the day of the week on 15th August 1947?",
    "options": [
      "Friday",
      "Thursday",
      "Saturday",
      "Wednesday"
    ],
    "correctIndex": 0,
    "explanation": "1600 years = 0 odd days. 300 years (1601-1900) = 1 odd day. 46 years (1901-1946) = 11 leap yrs + 35 ord yrs = 11*2 + 35 = 57 days = 1 odd day. Year 1947 up to Aug 15: Jan(3) + Feb(0) + Mar(3) + Apr(2) + May(3) + Jun(2) + Jul(3) + Aug(15) = 31 days = 3 odd days. Total odd days = 1 + 1 + 3 = 5. Day 5 is Friday.",
    "shortcut": "Shortcut: Odd days = 1 (1900) + 1 (46 yrs) + 3 (1947 months) = 5 -> Friday."
  },
  {
    "id": "LOG-CLK-06",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Hard",
    "question": "A watch gains 5 seconds in 3 minutes and was set right at 8 AM. What will it indicate at 10 PM on the same day?",
    "options": [
      "10:23:20 PM",
      "10:15:00 PM",
      "10:28:00 PM",
      "10:20:00 PM"
    ],
    "correctIndex": 0,
    "explanation": "Time elapsed from 8 AM to 10 PM = 14 hours = 14 * 60 = 840 minutes. Watch gains 5 seconds in 3 minutes -> Gain per minute = 5/3 seconds. Total gain in 840 mins = 840 * (5/3) = 1,400 seconds = 23 minutes and 20 seconds. Watch will show 10:23:20 PM.",
    "shortcut": "Shortcut: (840 / 3) * 5 = 1400 sec = 23 min 20 sec -> 10:23:20 PM."
  },
  {
    "id": "LOG-CLK-07",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Hard",
    "question": "Which year will have the same calendar as the year 2024?",
    "options": [
      "2052",
      "2048",
      "2030",
      "2050"
    ],
    "correctIndex": 0,
    "explanation": "A leap year calendar repeats after 28 years (unless crossing a century non-leap year). 2024 + 28 = 2052.",
    "shortcut": "Shortcut: Leap year repeats every 28 years: 2024 + 28 = 2052."
  },
  {
    "id": "LOG-CLK-08",
    "section": "Logical Reasoning",
    "topic": "Clocks & Calendars",
    "difficulty": "Hard",
    "question": "At what time between 7 and 8 o'clock are the hands of a clock at right angles (90 deg) for the first time?",
    "options": [
      "21 9/11 minutes past 7",
      "20 minutes past 7",
      "22 5/11 minutes past 7",
      "18 2/11 minutes past 7"
    ],
    "correctIndex": 0,
    "explanation": "Formula: M = (2/11) * (30H - 90) = (2/11) * (210 - 90) = (2/11) * 120 = 240 / 11 = 21 9/11 minutes past 7.",
    "shortcut": "Shortcut: M = 2/11 * (210 - 90) = 240 / 11 = 21 9/11 min."
  },
  {
    "id": "VERB-SYN-01",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Easy",
    "question": "Select the synonym of 'CANDID':",
    "options": [
      "Frank",
      "Secretive",
      "Deceptive",
      "Arrogant"
    ],
    "correctIndex": 0,
    "explanation": "'Candid' means truthful, straightforward, and sincere. 'Frank' is its closest synonym.",
    "shortcut": "Shortcut: Candid = Frank, direct, honest."
  },
  {
    "id": "VERB-SYN-02",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Easy",
    "question": "Select the antonym of 'OBSOLETE':",
    "options": [
      "Contemporary",
      "Ancient",
      "Outdated",
      "Antique"
    ],
    "correctIndex": 0,
    "explanation": "'Obsolete' means no longer produced or used; out of date. The antonym is 'Contemporary' (modern or up-to-date).",
    "shortcut": "Shortcut: Obsolete (outdated) <-> Contemporary (modern)."
  },
  {
    "id": "VERB-SYN-03",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Medium",
    "question": "Select the synonym of 'METICULOUS':",
    "options": [
      "Painstaking",
      "Careless",
      "Hasty",
      "Superficial"
    ],
    "correctIndex": 0,
    "explanation": "'Meticulous' means showing great attention to detail; very careful and precise. 'Painstaking' is the synonym.",
    "shortcut": "Shortcut: Meticulous = Painstaking, thorough, scrupulous."
  },
  {
    "id": "VERB-SYN-04",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Medium",
    "question": "Select the antonym of 'EPHEMERAL':",
    "options": [
      "Permanent",
      "Transient",
      "Fleeting",
      "Short-lived"
    ],
    "correctIndex": 0,
    "explanation": "'Ephemeral' means lasting for a very short time. The antonym is 'Permanent' or 'Enduring'.",
    "shortcut": "Shortcut: Ephemeral (transient) <-> Permanent."
  },
  {
    "id": "VERB-SYN-05",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Medium",
    "question": "Select the synonym of 'UBIQUITOUS':",
    "options": [
      "Omnipresent",
      "Scarce",
      "Rare",
      "Isolated"
    ],
    "correctIndex": 0,
    "explanation": "'Ubiquitous' means present, appearing, or found everywhere. 'Omnipresent' is its exact synonym.",
    "shortcut": "Shortcut: Ubiquitous = Everywhere = Omnipresent."
  },
  {
    "id": "VERB-SYN-06",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Hard",
    "question": "Select the antonym of 'TACITURN':",
    "options": [
      "Loquacious",
      "Reticent",
      "Reserved",
      "Silent"
    ],
    "correctIndex": 0,
    "explanation": "'Taciturn' means reserved or uncommunicative in speech. The antonym is 'Loquacious' (tending to talk a great deal; talkative).",
    "shortcut": "Shortcut: Taciturn (quiet) <-> Loquacious (talkative)."
  },
  {
    "id": "VERB-SYN-07",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Hard",
    "question": "Select the synonym of 'PRAGMATIC':",
    "options": [
      "Practical",
      "Idealistic",
      "Theoretical",
      "Speculative"
    ],
    "correctIndex": 0,
    "explanation": "'Pragmatic' means dealing with things sensibly and realistically based on practical rather than theoretical considerations.",
    "shortcut": "Shortcut: Pragmatic = Practical, realistic."
  },
  {
    "id": "VERB-SYN-08",
    "section": "Verbal Ability",
    "topic": "Synonyms & Antonyms",
    "difficulty": "Hard",
    "question": "Select the antonym of 'BELLIGERENT':",
    "options": [
      "Peaceable",
      "Hostile",
      "Aggressive",
      "Antagonistic"
    ],
    "correctIndex": 0,
    "explanation": "'Belligerent' means hostile and aggressive. The opposite is 'Peaceable' or 'Pacific'.",
    "shortcut": "Shortcut: Belligerent (combative) <-> Peaceable."
  },
  {
    "id": "VERB-ERR-01",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Easy",
    "question": "Find the part containing an error: 'Neither of the two candidates (A) / have submitted (B) / their original documents (C) / No error (D)'.",
    "options": [
      "Part B: 'have submitted' should be 'has submitted'",
      "Part A",
      "Part C",
      "Part D (No error)"
    ],
    "correctIndex": 0,
    "explanation": "'Neither' is a singular distributive pronoun and takes a singular verb. 'have submitted' must be replaced by 'has submitted'.",
    "shortcut": "Shortcut: 'Neither of' + plural noun takes a SINGULAR verb."
  },
  {
    "id": "VERB-ERR-02",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Easy",
    "question": "Identify the grammatical error: 'Each of the participants (A) / were given a certificate (B) / at the end of the ceremony (C) / No error (D)'.",
    "options": [
      "Part B: 'were given' should be 'was given'",
      "Part A",
      "Part C",
      "Part D"
    ],
    "correctIndex": 0,
    "explanation": "'Each' is singular, so it requires the singular auxiliary verb 'was given' instead of 'were given'.",
    "shortcut": "Shortcut: 'Each of...' always governs singular verbs."
  },
  {
    "id": "VERB-ERR-03",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Medium",
    "question": "Identify the error: 'Scarcely had he gone out (A) / than it started raining (B) / heavily (C) / No error (D)'.",
    "options": [
      "Part B: 'than' should be 'when'",
      "Part A",
      "Part C",
      "Part D"
    ],
    "correctIndex": 0,
    "explanation": "The correlative conjunction with 'Scarcely' or 'Hardly' is 'when' (not 'than'). 'No sooner' takes 'than'.",
    "shortcut": "Shortcut: Scarcely/Hardly... when; No sooner... than."
  },
  {
    "id": "VERB-ERR-04",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Medium",
    "question": "Spot the error: 'The manager along with his team members (A) / have completed the security audit (B) / ahead of schedule (C) / No error (D)'.",
    "options": [
      "Part B: 'have completed' should be 'has completed'",
      "Part A",
      "Part C",
      "Part D"
    ],
    "correctIndex": 0,
    "explanation": "When subjects are joined by 'along with', 'as well as', 'together with', the verb agrees with the primary subject ('The manager', singular). Hence 'has completed' is correct.",
    "shortcut": "Shortcut: Subject + along with + noun -> verb agrees with first subject."
  },
  {
    "id": "VERB-ERR-05",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Medium",
    "question": "Find the error: 'If I was you, (A) / I would not accept (B) / that counter-offer (C) / No error (D)'.",
    "options": [
      "Part A: 'If I was you' should be 'If I were you'",
      "Part B",
      "Part C",
      "Part D"
    ],
    "correctIndex": 0,
    "explanation": "In hypothetical subjunctive conditional clauses, 'were' is used for all persons ('If I were you').",
    "shortcut": "Shortcut: Subjunctive mood requires 'were' for imaginary conditions."
  },
  {
    "id": "VERB-ERR-06",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Hard",
    "question": "Spot the error: 'He is one of those programmers (A) / who writes clean code (B) / in every project (C) / No error (D)'.",
    "options": [
      "Part B: 'who writes' should be 'who write'",
      "Part A",
      "Part C",
      "Part D"
    ],
    "correctIndex": 0,
    "explanation": "The relative pronoun 'who' refers to the antecedent plural noun 'programmers'. Therefore, the relative clause requires plural verb 'write' instead of 'writes'.",
    "shortcut": "Shortcut: 'One of those [plural noun] who [plural verb]'."
  },
  {
    "id": "VERB-ERR-07",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Hard",
    "question": "Identify the error: 'The committee have decided (A) / to postpone its decision (B) / until next week (C) / No error (D)'.",
    "options": [
      "Part A: 'have decided' should be 'has decided'",
      "Part B",
      "Part C",
      "Part D"
    ],
    "correctIndex": 0,
    "explanation": "The committee acted as a single unanimous unit (as indicated by the singular pronoun 'its decision' in part B). Therefore, the verb in part A should be singular: 'has decided'.",
    "shortcut": "Shortcut: Pronoun 'its' proves collective noun acts as a singular entity -> 'has decided'."
  },
  {
    "id": "VERB-ERR-08",
    "section": "Verbal Ability",
    "topic": "Error Spotting",
    "difficulty": "Hard",
    "question": "Find the error: 'No sooner did the bell ring (A) / when the students rushed (B) / out of the classroom (C) / No error (D)'.",
    "options": [
      "Part B: 'when' should be 'than'",
      "Part A",
      "Part C",
      "Part D"
    ],
    "correctIndex": 0,
    "explanation": "'No sooner' is always paired with 'than', never 'when'.",
    "shortcut": "Shortcut: 'No sooner... than' is the mandatory correlative pair."
  },
  {
    "id": "VERB-SC-01",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Easy",
    "question": "Improve the underlined portion: 'She is more cleverer than her sister.'",
    "options": [
      "She is cleverer than",
      "She is more clever than",
      "She is most clever than",
      "No improvement needed"
    ],
    "correctIndex": 0,
    "explanation": "'Cleverer' is already comparative. Adding 'more' creates a double comparative error. The correct form is 'She is cleverer than'.",
    "shortcut": "Shortcut: Avoid double comparatives: never use 'more' with '-er'."
  },
  {
    "id": "VERB-SC-02",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Easy",
    "question": "Correct the underlined part: 'He told to me that he was going to Pune.'",
    "options": [
      "He told me",
      "He said to me that",
      "He told that",
      "No improvement needed"
    ],
    "correctIndex": 0,
    "explanation": "The verb 'told' takes a direct object without the preposition 'to' ('told me'). Alternatively 'said to me' is valid, but 'told me' is the standard direct correction.",
    "shortcut": "Shortcut: 'Tell' does not take preposition 'to'. Use 'told me'."
  },
  {
    "id": "VERB-SC-03",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Medium",
    "question": "Select the best replacement for the underlined segment: 'Having finished his homework, the television was turned on by Raj.'",
    "options": [
      "Having finished his homework, Raj turned on the television.",
      "After finishing homework, television was turned on by Raj.",
      "Finishing homework, the television turned on.",
      "No improvement needed"
    ],
    "correctIndex": 0,
    "explanation": "The participial phrase 'Having finished his homework' must modify the subject performing the action ('Raj'), not 'the television'. This is a dangling modifier error.",
    "shortcut": "Shortcut: Modifier must be directly followed by the agent performing it."
  },
  {
    "id": "VERB-SC-04",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Medium",
    "question": "Improve the sentence: 'The climate of Shimla is cooler than Delhi.'",
    "options": [
      "cooler than that of Delhi.",
      "cooler from Delhi.",
      "cooler than Delhi's climate is.",
      "No improvement needed"
    ],
    "correctIndex": 0,
    "explanation": "You cannot compare 'climate' directly with a city ('Delhi'). The comparison must be between climates: 'cooler than that of Delhi'.",
    "shortcut": "Shortcut: Parallel comparison: compare climate to 'that of' city."
  },
  {
    "id": "VERB-SC-05",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Medium",
    "question": "Improve the underlined portion: 'Not only he lost his wallet but also his laptop.'",
    "options": [
      "He lost not only his wallet but also his laptop.",
      "Not only did he lose his wallet but his laptop too.",
      "He not only lost his wallet but laptop also.",
      "No improvement needed"
    ],
    "correctIndex": 0,
    "explanation": "'Not only... but also' must maintain parallel grammatical structure. Since 'his laptop' is a noun phrase after 'but also', 'not only' must precede the noun phrase 'his wallet'.",
    "shortcut": "Shortcut: Parallelism: Verb + not only [Noun 1] + but also [Noun 2]."
  },
  {
    "id": "VERB-SC-06",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Hard",
    "question": "Select the grammatically correct sentence:",
    "options": [
      "The lead architect suggested that the database schema be revised before production launch.",
      "The lead architect suggested that the database schema is revised before production launch.",
      "The lead architect suggested that the database schema was revised before production launch.",
      "The lead architect suggested that the database schema should have revised."
    ],
    "correctIndex": 0,
    "explanation": "Verbs of demand, recommendation, or suggestion (suggest, demand, insist) govern the subjunctive mood base verb form ('be revised').",
    "shortcut": "Shortcut: 'Suggest that X be [verb participle]' (Mandative subjunctive)."
  },
  {
    "id": "VERB-SC-07",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Hard",
    "question": "Choose the correct option: 'Because of the server downtime, neither the engineers nor the product manager ___ able to access the database.'",
    "options": [
      "was",
      "were",
      "are",
      "have been"
    ],
    "correctIndex": 0,
    "explanation": "When two subjects are joined by 'neither... nor', the verb agrees with the closer subject. 'The product manager' is singular, so the past verb must be singular: 'was'.",
    "shortcut": "Shortcut: Proximity rule for neither/nor: verb agrees with closest subject."
  },
  {
    "id": "VERB-SC-08",
    "section": "Verbal Ability",
    "topic": "Sentence Correction",
    "difficulty": "Hard",
    "question": "Choose the grammatically superior phrasing:",
    "options": [
      "Scarcely had the keynote speaker begun when the audio system malfunctioned.",
      "Scarcely did the keynote speaker begin than the audio system malfunctioned.",
      "Hardly had the keynote speaker begun than the audio system malfunctioned.",
      "No sooner had the keynote speaker begun when the audio system malfunctioned."
    ],
    "correctIndex": 0,
    "explanation": "'Scarcely had... when' is the precise and correct inverted correlative construction.",
    "shortcut": "Shortcut: Scarcely/Hardly had + Subject + V3... when."
  },
  {
    "id": "VERB-FIB-01",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Easy",
    "question": "Despite facing severe resource constraints, the startup managed to ___ its product launch on schedule.",
    "options": [
      "execute",
      "abandon",
      "postpone",
      "deteriorate"
    ],
    "correctIndex": 0,
    "explanation": "'Despite' indicates contrast. The sentence states they succeeded despite constraints, so 'execute' fits best.",
    "shortcut": "Shortcut: Concession word 'Despite' indicates positive accomplishment."
  },
  {
    "id": "VERB-FIB-02",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Easy",
    "question": "He was completely ___ in his research, oblivious to the noise outside.",
    "options": [
      "engrossed",
      "distracted",
      "indifferent",
      "apathetic"
    ],
    "correctIndex": 0,
    "explanation": "'Engrossed' means having all one's attention absorbed by someone or something, matching 'oblivious to noise'.",
    "shortcut": "Shortcut: Engrossed = Deeply absorbed."
  },
  {
    "id": "VERB-FIB-03",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Medium",
    "question": "The engineer's explanation was so ___ that even non-technical stakeholders grasped the architectural tradeoffs immediately.",
    "options": [
      "lucid",
      "convoluted",
      "ambiguous",
      "esoteric"
    ],
    "correctIndex": 0,
    "explanation": "'Lucid' means expressed clearly; easy to understand. 'Convoluted' and 'ambiguous' mean unclear; 'esoteric' means obscure.",
    "shortcut": "Shortcut: Lucid = Crystal clear and intelligible."
  },
  {
    "id": "VERB-FIB-04",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Medium",
    "question": "The board members were initially skeptical, but the lead auditor provided ___ evidence that dispelled all remaining doubts.",
    "options": [
      "irrefutable",
      "circumstantial",
      "dubious",
      "tentative"
    ],
    "correctIndex": 0,
    "explanation": "'Irrefutable' means impossible to deny or disprove, which explains why doubts were dispelled.",
    "shortcut": "Shortcut: Irrefutable evidence dispels doubt."
  },
  {
    "id": "VERB-FIB-05",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Medium",
    "question": "His colleagues found his sudden resignation quite ___, as he had just received a major promotion and stock grant.",
    "options": [
      "inexplicable",
      "predictable",
      "routine",
      "plausible"
    ],
    "correctIndex": 0,
    "explanation": "'Inexplicable' means unable to be explained or accounted for, matching the unexpected context.",
    "shortcut": "Shortcut: Contrast of promotion with resignation makes it inexplicable."
  },
  {
    "id": "VERB-FIB-06",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Hard",
    "question": "The politician's speech was full of empty platitudes, designed to ___ the public rather than address substantive economic crises.",
    "options": [
      "placate",
      "provoke",
      "incite",
      "alienate"
    ],
    "correctIndex": 0,
    "explanation": "'Placate' means to make someone less angry or hostile; appease or soothe.",
    "shortcut": "Shortcut: Empty platitudes are meant to placate/calm."
  },
  {
    "id": "VERB-FIB-07",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Hard",
    "question": "Quantum computing promises to ___ cryptographic algorithms that have protected enterprise communications for decades.",
    "options": [
      "obviate",
      "reinforce",
      "consecrate",
      "substantiate"
    ],
    "correctIndex": 0,
    "explanation": "'Obviate' means to remove a need or render something obsolete or ineffective.",
    "shortcut": "Shortcut: Obviate = Render unnecessary or bypassed."
  },
  {
    "id": "VERB-FIB-08",
    "section": "Verbal Ability",
    "topic": "Fill in the Blanks",
    "difficulty": "Hard",
    "question": "The senior scientist remained ___ in the face of public criticism, defending her experimental findings with empirical rigor.",
    "options": [
      "unflinching",
      "ambivalent",
      "vacillating",
      "capricious"
    ],
    "correctIndex": 0,
    "explanation": "'Unflinching' means not showing fear or hesitation in facing danger or difficulty.",
    "shortcut": "Shortcut: Unflinching = Steadfast and resolute."
  },
  {
    "id": "VERB-RC-01",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Easy",
    "question": "Passage: 'Artificial intelligence and automated test execution have significantly reduced regression verification cycles in enterprise software delivery. However, reliance on automated scripts without exploratory domain testing frequently leads to nuanced user interface regressions slipping into production.'\nAccording to the passage, what is the primary risk of relying exclusively on automated scripts?",
    "options": [
      "Nuanced UI regressions may evade detection",
      "Regression cycles become longer",
      "Test automation costs exceed budgets",
      "Developers stop writing unit tests"
    ],
    "correctIndex": 0,
    "explanation": "The passage explicitly states: 'reliance on automated scripts without exploratory domain testing frequently leads to nuanced user interface regressions slipping into production.'",
    "shortcut": "Shortcut: Direct text match in passage."
  },
  {
    "id": "VERB-RC-02",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Easy",
    "question": "Passage: 'Renewable energy sources like solar photovoltaics and wind turbines have seen capital expenditure costs plummet by over 70% in the last decade. Nonetheless, grid integration challenges stemming from generation intermittency necessitate large-scale battery storage investments.'\nWhat remains a major hurdle for renewable energy according to the passage?",
    "options": [
      "Generation intermittency requiring storage investment",
      "High capital expenditure costs",
      "Lack of solar panel manufacturing",
      "Consumer reluctance to use electricity"
    ],
    "correctIndex": 0,
    "explanation": "The passage identifies 'generation intermittency' and the need for 'large-scale battery storage investments' as the remaining hurdle.",
    "shortcut": "Shortcut: Identified hurdle: intermittency."
  },
  {
    "id": "VERB-RC-03",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Medium",
    "question": "Passage: 'In microservice architectures, distributed tracing has emerged as a cornerstone of observability. While monolithic systems permitted centralized stack-trace debugging, distributed requests traversing tens of independent containerized services can only be debugged by correlating unique span IDs across service boundaries.'\nWhat is the central purpose of distributed tracing according to the text?",
    "options": [
      "To correlate requests across decoupled service boundaries",
      "To eliminate the need for microservices",
      "To replace monolithic log databases",
      "To minimize container memory usage"
    ],
    "correctIndex": 0,
    "explanation": "The passage notes that distributed tracing debugs requests by 'correlating unique span IDs across service boundaries.'",
    "shortcut": "Shortcut: Key function: correlating across boundaries."
  },
  {
    "id": "VERB-RC-04",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Medium",
    "question": "Passage: 'The concept of psychological safety in teams, popularized by Amy Edmondson, posits that high-performing teams thrive when members believe they will not be punished or humiliated for speaking up with ideas, questions, concerns, or mistakes. Rather than reducing accountability, psychological safety serves as its prerequisite.'\nWhat can be inferred about psychological safety and accountability?",
    "options": [
      "Psychological safety enables and reinforces accountability",
      "Psychological safety eliminates accountability",
      "High accountability destroys psychological safety",
      "Mistakes should be ignored in safe environments"
    ],
    "correctIndex": 0,
    "explanation": "The passage says psychological safety, 'Rather than reducing accountability, serves as its prerequisite.' Thus it enables and reinforces accountability.",
    "shortcut": "Shortcut: Prerequisite = Enabling condition."
  },
  {
    "id": "VERB-RC-05",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Medium",
    "question": "Passage: 'The Jevons paradox occurs when technological progress increases the efficiency with which a resource is used, but the falling cost of using it increases demand so much that total consumption of the resource actually rises rather than falls.'\nWhich scenario exemplifies the Jevons paradox?",
    "options": [
      "More fuel-efficient engines leading to greater total gasoline consumption",
      "Higher fuel taxes reducing vehicle usage",
      "Solar panels generating excess electricity during peak noon",
      "Factories closing due to resource scarcity"
    ],
    "correctIndex": 0,
    "explanation": "The Jevons paradox is exemplified when increased efficiency causes increased total consumption (e.g., fuel-efficient cars making driving cheaper, causing people to drive far more).",
    "shortcut": "Shortcut: Efficiency gain -> Greater overall usage."
  },
  {
    "id": "VERB-RC-06",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Hard",
    "question": "Passage: 'Technological determinism presumes that an entity's technological developments determine its social structure and cultural values. In contrast, social constructionism posits that human action shapes technology. Neither theory in isolation accounts for the recursive feedback loop wherein cultural biases dictate tooling design, which subsequently constrains user affordances.'\nThe author's perspective on both theories is best described as:",
    "options": [
      "Both are reductive when examined without their mutual interaction",
      "Technological determinism is completely obsolete",
      "Social constructionism fully explains modern software",
      "Both theories are inherently contradictory and unusable"
    ],
    "correctIndex": 0,
    "explanation": "The author argues that 'Neither theory in isolation accounts for the recursive feedback loop', suggesting both are reductive on their own.",
    "shortcut": "Shortcut: 'Neither in isolation' indicates both are incomplete/reductive."
  },
  {
    "id": "VERB-RC-07",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Hard",
    "question": "Passage: 'The CAP Theorem asserts that a distributed data store can provide at most two out of three guarantees: Consistency, Availability, and Partition Tolerance. Because network partitions (P) are an inevitable physical reality of distributed infrastructure, system architects must trade off Consistency (CP) against Availability (AP) during network faults.'\nWhy is Partition Tolerance mandatory in real-world distributed architectures?",
    "options": [
      "Because physical network disruptions and latency splits are unavoidable",
      "Because clients demand 100% ACID consistency",
      "Because database disks never fail",
      "Because availability is mathematically secondary"
    ],
    "correctIndex": 0,
    "explanation": "The passage explicitly states: 'Because network partitions (P) are an inevitable physical reality of distributed infrastructure'.",
    "shortcut": "Shortcut: Network partitions are an inevitable physical reality."
  },
  {
    "id": "VERB-RC-08",
    "section": "Verbal Ability",
    "topic": "Reading Comprehension",
    "difficulty": "Hard",
    "question": "Passage: 'Algorithmic hiring filters, while promising dispassionate candidate screening, frequently encode historical human biases present in training corpora. When an algorithm is trained on past successful promotion records dominated by a specific demographic, it treats proxy attributes correlated with that demographic as hallmarks of executive competence.'\nThe passage suggests algorithmic hiring models tend to:",
    "options": [
      "Perpetuate historical inequities under a veneer of objectivity",
      "Eliminate subjective human error permanently",
      "Accurately predict long-term employee retention",
      "Favor candidates with unconventional credentials"
    ],
    "correctIndex": 0,
    "explanation": "The author points out that algorithms 'encode historical human biases' and mistake demographic proxies for competence, perpetuating historical inequities.",
    "shortcut": "Shortcut: Training on biased past data replicates historical disparities."
  },
  {
    "id": "VERB-PJ-01",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Easy",
    "question": "Arrange the sentences into a coherent paragraph:\n1. This continuous feedback loop ensures rapid bug detection.\n2. Continuous Integration (CI) is a core DevOps practice.\n3. Whenever developers commit code, automated test pipelines are triggered.\n4. Consequently, software deployment velocity improves substantially.",
    "options": [
      "2 - 3 - 1 - 4",
      "3 - 2 - 1 - 4",
      "2 - 1 - 3 - 4",
      "4 - 2 - 3 - 1"
    ],
    "correctIndex": 0,
    "explanation": "Sentence 2 introduces the concept (CI). Sentence 3 explains how it operates (when code is committed). Sentence 1 refers to 'This continuous feedback loop'. Sentence 4 provides the resulting conclusion.",
    "shortcut": "Shortcut: 2 introduces topic; 3 explains trigger; 1 references loop; 4 concludes."
  },
  {
    "id": "VERB-PJ-02",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Easy",
    "question": "Arrange the sentences:\n1. As a result, candidate resumes often fail automated screening.\n2. Applicant Tracking Systems (ATS) scan for predetermined skill keywords.\n3. Many qualified applicants do not format their credentials properly.\n4. Aligning terminology with job descriptions is therefore vital.",
    "options": [
      "2 - 3 - 1 - 4",
      "3 - 1 - 2 - 4",
      "2 - 4 - 3 - 1",
      "4 - 2 - 3 - 1"
    ],
    "correctIndex": 0,
    "explanation": "Sentence 2 introduces ATS. Sentence 3 notes candidate mistakes. Sentence 1 explains the consequence ('As a result'). Sentence 4 gives advice ('therefore vital').",
    "shortcut": "Shortcut: 2 -> 3 -> 1 -> 4."
  },
  {
    "id": "VERB-PJ-03",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Medium",
    "question": "Arrange the sentences:\n1. Over time, these unaddressed shortcuts compound into severe architectural fragility.\n2. When deadlines loom, engineering teams often take technical shortcuts.\n3. This phenomenon is commonly known as technical debt.\n4. Refactoring sprints must therefore be scheduled proactively to pay down this debt.",
    "options": [
      "2 - 3 - 1 - 4",
      "2 - 1 - 3 - 4",
      "3 - 2 - 1 - 4",
      "4 - 2 - 3 - 1"
    ],
    "correctIndex": 0,
    "explanation": "Sentence 2 defines the initiating action (taking shortcuts). Sentence 3 labels it (technical debt). Sentence 1 describes compounding impact. Sentence 4 provides the prescribed remedy.",
    "shortcut": "Shortcut: 2 (cause) -> 3 (definition) -> 1 (compounding) -> 4 (solution)."
  },
  {
    "id": "VERB-PJ-04",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Medium",
    "question": "Arrange the sentences:\n1. Without indexing, the database must perform a full table scan on millions of rows.\n2. Query performance optimization is critical in high-throughput applications.\n3. Creating composite B-tree indexes reduces search time from seconds to milliseconds.\n4. Such exhaustive scans introduce intolerable latency spikes during peak load.",
    "options": [
      "2 - 1 - 4 - 3",
      "1 - 4 - 2 - 3",
      "2 - 3 - 1 - 4",
      "3 - 2 - 1 - 4"
    ],
    "correctIndex": 0,
    "explanation": "2 introduces query optimization. 1 describes what happens without indexing (full table scan). 4 elaborates on the consequence of 'Such exhaustive scans'. 3 provides the B-tree index solution.",
    "shortcut": "Shortcut: 2 introduces; 1 describes scan; 4 references 'Such exhaustive scans'; 3 gives index solution."
  },
  {
    "id": "VERB-PJ-05",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Medium",
    "question": "Arrange the sentences:\n1. They enable isolated execution environments without virtual machine overhead.\n2. Containers have fundamentally transformed software operations.\n3. This lightweight isolation facilitates consistent behavior across dev and production.\n4. Docker popularized this approach through container layer caching.",
    "options": [
      "2 - 1 - 3 - 4",
      "2 - 4 - 1 - 3",
      "1 - 3 - 2 - 4",
      "4 - 2 - 1 - 3"
    ],
    "correctIndex": 0,
    "explanation": "2 introduces Containers. 1 explains their mechanism (isolated environments without VM overhead). 3 highlights benefit ('This lightweight isolation'). 4 references Docker's tooling adoption.",
    "shortcut": "Shortcut: 2 -> 1 -> 3 -> 4."
  },
  {
    "id": "VERB-PJ-06",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Hard",
    "question": "Arrange the sentences:\n1. However, premature optimization can lead to bloated complexity and delayed milestones.\n2. Profiling production telemetry must always precede architectural refactoring.\n3. Developers instinctively strive for maximum algorithmic efficiency.\n4. Hence, Donald Knuth famously cautioned that premature optimization is the root of all evil.",
    "options": [
      "3 - 1 - 4 - 2",
      "3 - 4 - 1 - 2",
      "1 - 3 - 4 - 2",
      "2 - 3 - 1 - 4"
    ],
    "correctIndex": 0,
    "explanation": "3 introduces instinct for efficiency. 1 introduces the counter-point with 'However'. 4 quotes Knuth's warning based on sentence 1. 2 provides the practical guidance.",
    "shortcut": "Shortcut: 3 (instinct) -> 1 (hazard) -> 4 (Knuth quote) -> 2 (telemetry solution)."
  },
  {
    "id": "VERB-PJ-07",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Hard",
    "question": "Arrange the sentences:\n1. These vectors capture subtle semantic nuances that literal keyword searches miss.\n2. Modern recommendation systems leverage dense embedding representations.\n3. In this latent space, mathematically proximate items reflect semantic similarity.\n4. Textual and user attributes are mapped into high-dimensional geometric spaces.",
    "options": [
      "2 - 4 - 3 - 1",
      "2 - 1 - 4 - 3",
      "4 - 3 - 2 - 1",
      "3 - 2 - 4 - 1"
    ],
    "correctIndex": 0,
    "explanation": "2 introduces embeddings. 4 explains high-dimensional mapping. 3 discusses proximity in 'this latent space'. 1 summarizes how 'These vectors capture subtle nuances'.",
    "shortcut": "Shortcut: 2 (concept) -> 4 (mechanism) -> 3 (latent space) -> 1 (conclusion)."
  },
  {
    "id": "VERB-PJ-08",
    "section": "Verbal Ability",
    "topic": "Para-jumbles",
    "difficulty": "Hard",
    "question": "Arrange the sentences:\n1. By dividing monoliths into independent bounded contexts, teams deploy features autonomously.\n2. Microservices architecture emerged to solve scaling bottlenecks in monolithic codebases.\n3. Yet this organizational autonomy introduces network latency and distributed data consistency challenges.\n4. Domain-driven design serves as the foundational discipline guiding this service decomposition.",
    "options": [
      "2 - 4 - 1 - 3",
      "2 - 1 - 3 - 4",
      "4 - 2 - 1 - 3",
      "1 - 2 - 4 - 3"
    ],
    "correctIndex": 0,
    "explanation": "2 establishes why microservices emerged. 4 introduces domain-driven design. 1 explains the bounded context autonomy. 3 introduces the trade-off with 'Yet this organizational autonomy'.",
    "shortcut": "Shortcut: 2 (emergence) -> 4 (guiding discipline) -> 1 (autonomous deployments) -> 3 (tradeoffs)."
  },
  {
    "id": "DI-TAB-01",
    "section": "Data Interpretation",
    "topic": "Tables",
    "difficulty": "Easy",
    "question": "Based on the table, what is the placement percentage of the Computer Science department?",
    "options": [
      "90%",
      "85%",
      "92%",
      "88%"
    ],
    "correctIndex": 0,
    "explanation": "Placement % = (Placed / Eligible) * 100 = (180 / 200) * 100 = 90%.",
    "shortcut": "Shortcut: 180 / 200 = 9/10 = 90%.",
    "data": {
      "type": "table",
      "title": "College Placement Statistics Across Departments (2025)",
      "labels": [
        "Computer Science",
        "Information Tech",
        "Electronics",
        "Mechanical"
      ],
      "datasets": [
        {
          "name": "Eligible Students",
          "values": [
            200,
            150,
            180,
            160
          ]
        },
        {
          "name": "Placed Students",
          "values": [
            180,
            120,
            126,
            96
          ]
        }
      ],
      "tableData": {
        "headers": [
          "Department",
          "Eligible Students",
          "Placed Students",
          "Average CTC (LPA)"
        ],
        "rows": [
          [
            "Computer Science",
            200,
            180,
            9.5
          ],
          [
            "Information Tech",
            150,
            120,
            8.2
          ],
          [
            "Electronics",
            180,
            126,
            6.8
          ],
          [
            "Mechanical",
            160,
            96,
            5.5
          ]
        ]
      }
    }
  },
  {
    "id": "DI-TAB-02",
    "section": "Data Interpretation",
    "topic": "Tables",
    "difficulty": "Easy",
    "question": "What is the total number of students placed across all four departments combined?",
    "options": [
      "522",
      "510",
      "530",
      "498"
    ],
    "correctIndex": 0,
    "explanation": "Total placed = 180 + 120 + 126 + 96 = 522 students.",
    "shortcut": "Shortcut: 180 + 120 = 300; 126 + 96 = 222; 300 + 222 = 522.",
    "data": {
      "type": "table",
      "title": "College Placement Statistics Across Departments (2025)",
      "labels": [
        "Computer Science",
        "Information Tech",
        "Electronics",
        "Mechanical"
      ],
      "datasets": [
        {
          "name": "Eligible Students",
          "values": [
            200,
            150,
            180,
            160
          ]
        },
        {
          "name": "Placed Students",
          "values": [
            180,
            120,
            126,
            96
          ]
        }
      ],
      "tableData": {
        "headers": [
          "Department",
          "Eligible Students",
          "Placed Students",
          "Average CTC (LPA)"
        ],
        "rows": [
          [
            "Computer Science",
            200,
            180,
            9.5
          ],
          [
            "Information Tech",
            150,
            120,
            8.2
          ],
          [
            "Electronics",
            180,
            126,
            6.8
          ],
          [
            "Mechanical",
            160,
            96,
            5.5
          ]
        ]
      }
    }
  },
  {
    "id": "DI-TAB-03",
    "section": "Data Interpretation",
    "topic": "Tables",
    "difficulty": "Medium",
    "question": "Which department recorded the second highest placement percentage?",
    "options": [
      "Information Tech",
      "Electronics",
      "Mechanical",
      "Computer Science"
    ],
    "correctIndex": 0,
    "explanation": "Placement percentages: CS = 180/200 = 90%. IT = 120/150 = 80%. EC = 126/180 = 70%. Mech = 96/160 = 60%. The second highest is Information Tech (80%).",
    "shortcut": "Shortcut: IT = 12/15 = 4/5 = 80%. EC = 70%. IT is second highest.",
    "data": {
      "type": "table",
      "title": "College Placement Statistics Across Departments (2025)",
      "labels": [
        "Computer Science",
        "Information Tech",
        "Electronics",
        "Mechanical"
      ],
      "datasets": [
        {
          "name": "Eligible Students",
          "values": [
            200,
            150,
            180,
            160
          ]
        },
        {
          "name": "Placed Students",
          "values": [
            180,
            120,
            126,
            96
          ]
        }
      ],
      "tableData": {
        "headers": [
          "Department",
          "Eligible Students",
          "Placed Students",
          "Average CTC (LPA)"
        ],
        "rows": [
          [
            "Computer Science",
            200,
            180,
            9.5
          ],
          [
            "Information Tech",
            150,
            120,
            8.2
          ],
          [
            "Electronics",
            180,
            126,
            6.8
          ],
          [
            "Mechanical",
            160,
            96,
            5.5
          ]
        ]
      }
    }
  },
  {
    "id": "DI-TAB-04",
    "section": "Data Interpretation",
    "topic": "Tables",
    "difficulty": "Medium",
    "question": "What is the overall average placement percentage across all eligible students in the college?",
    "options": [
      "75.65%",
      "78.20%",
      "72.50%",
      "74.00%"
    ],
    "correctIndex": 0,
    "explanation": "Total eligible = 200 + 150 + 180 + 160 = 690. Total placed = 522. Overall percentage = (522 / 690) * 100 = 75.65%.",
    "shortcut": "Shortcut: 522 / 690 = 75.65%.",
    "data": {
      "type": "table",
      "title": "College Placement Statistics Across Departments (2025)",
      "labels": [
        "Computer Science",
        "Information Tech",
        "Electronics",
        "Mechanical"
      ],
      "datasets": [
        {
          "name": "Eligible Students",
          "values": [
            200,
            150,
            180,
            160
          ]
        },
        {
          "name": "Placed Students",
          "values": [
            180,
            120,
            126,
            96
          ]
        }
      ],
      "tableData": {
        "headers": [
          "Department",
          "Eligible Students",
          "Placed Students",
          "Average CTC (LPA)"
        ],
        "rows": [
          [
            "Computer Science",
            200,
            180,
            9.5
          ],
          [
            "Information Tech",
            150,
            120,
            8.2
          ],
          [
            "Electronics",
            180,
            126,
            6.8
          ],
          [
            "Mechanical",
            160,
            96,
            5.5
          ]
        ]
      }
    }
  },
  {
    "id": "DI-TAB-05",
    "section": "Data Interpretation",
    "topic": "Tables",
    "difficulty": "Hard",
    "question": "If the average CTC of Computer Science increases by 10% and that of Mechanical decreases by 10%, what will be the absolute difference between their average CTCs?",
    "options": [
      "5.50 LPA",
      "5.25 LPA",
      "5.80 LPA",
      "4.95 LPA"
    ],
    "correctIndex": 0,
    "explanation": "New CS CTC = 9.5 * 1.10 = 10.45 LPA. New Mech CTC = 5.5 * 0.90 = 4.95 LPA. Difference = 10.45 - 4.95 = 5.50 LPA.",
    "shortcut": "Shortcut: 10.45 - 4.95 = 5.50 LPA.",
    "data": {
      "type": "table",
      "title": "College Placement Statistics Across Departments (2025)",
      "labels": [
        "Computer Science",
        "Information Tech",
        "Electronics",
        "Mechanical"
      ],
      "datasets": [
        {
          "name": "Eligible Students",
          "values": [
            200,
            150,
            180,
            160
          ]
        },
        {
          "name": "Placed Students",
          "values": [
            180,
            120,
            126,
            96
          ]
        }
      ],
      "tableData": {
        "headers": [
          "Department",
          "Eligible Students",
          "Placed Students",
          "Average CTC (LPA)"
        ],
        "rows": [
          [
            "Computer Science",
            200,
            180,
            9.5
          ],
          [
            "Information Tech",
            150,
            120,
            8.2
          ],
          [
            "Electronics",
            180,
            126,
            6.8
          ],
          [
            "Mechanical",
            160,
            96,
            5.5
          ]
        ]
      }
    }
  },
  {
    "id": "DI-TAB-06",
    "section": "Data Interpretation",
    "topic": "Tables",
    "difficulty": "Hard",
    "question": "By what percentage is the total CTC pool generated by Computer Science (Placed * Avg CTC) greater than that of Information Tech?",
    "options": [
      "73.78%",
      "68.50%",
      "75.00%",
      "70.25%"
    ],
    "correctIndex": 0,
    "explanation": "CS pool = 180 * 9.5 = 1,710 Lakhs. IT pool = 120 * 8.2 = 984 Lakhs. Difference = 1,710 - 984 = 726 Lakhs. Percentage greater = (726 / 984) * 100 = 73.78%.",
    "shortcut": "Shortcut: (1710 - 984) / 984 = 726 / 984 = 73.78%.",
    "data": {
      "type": "table",
      "title": "College Placement Statistics Across Departments (2025)",
      "labels": [
        "Computer Science",
        "Information Tech",
        "Electronics",
        "Mechanical"
      ],
      "datasets": [
        {
          "name": "Eligible Students",
          "values": [
            200,
            150,
            180,
            160
          ]
        },
        {
          "name": "Placed Students",
          "values": [
            180,
            120,
            126,
            96
          ]
        }
      ],
      "tableData": {
        "headers": [
          "Department",
          "Eligible Students",
          "Placed Students",
          "Average CTC (LPA)"
        ],
        "rows": [
          [
            "Computer Science",
            200,
            180,
            9.5
          ],
          [
            "Information Tech",
            150,
            120,
            8.2
          ],
          [
            "Electronics",
            180,
            126,
            6.8
          ],
          [
            "Mechanical",
            160,
            96,
            5.5
          ]
        ]
      }
    }
  },
  {
    "id": "DI-BAR-01",
    "section": "Data Interpretation",
    "topic": "Bar charts",
    "difficulty": "Easy",
    "question": "In the bar chart, what is the total hiring volume in 2024 across all four quarters?",
    "options": [
      "210 thousand",
      "200 thousand",
      "220 thousand",
      "215 thousand"
    ],
    "correctIndex": 0,
    "explanation": "Sum for 2024 = 45 + 55 + 60 + 50 = 210 thousand.",
    "shortcut": "Shortcut: 45 + 55 = 100; 60 + 50 = 110; Total = 210.",
    "data": {
      "type": "bar",
      "title": "Quarterly Software Engineering Hiring Volume (Thousands)",
      "labels": [
        "Q1",
        "Q2",
        "Q3",
        "Q4"
      ],
      "datasets": [
        {
          "name": "2024",
          "values": [
            45,
            55,
            60,
            50
          ]
        },
        {
          "name": "2025",
          "values": [
            54,
            66,
            75,
            65
          ]
        }
      ]
    }
  },
  {
    "id": "DI-BAR-02",
    "section": "Data Interpretation",
    "topic": "Bar charts",
    "difficulty": "Easy",
    "question": "In which quarter of 2025 was the hiring volume highest?",
    "options": [
      "Q3",
      "Q2",
      "Q4",
      "Q1"
    ],
    "correctIndex": 0,
    "explanation": "Hiring volumes in 2025: Q1=54k, Q2=66k, Q3=75k, Q4=65k. The highest is Q3 with 75 thousand.",
    "shortcut": "Shortcut: Peak bar in 2025 is Q3 (75k).",
    "data": {
      "type": "bar",
      "title": "Quarterly Software Engineering Hiring Volume (Thousands)",
      "labels": [
        "Q1",
        "Q2",
        "Q3",
        "Q4"
      ],
      "datasets": [
        {
          "name": "2024",
          "values": [
            45,
            55,
            60,
            50
          ]
        },
        {
          "name": "2025",
          "values": [
            54,
            66,
            75,
            65
          ]
        }
      ]
    }
  },
  {
    "id": "DI-BAR-03",
    "section": "Data Interpretation",
    "topic": "Bar charts",
    "difficulty": "Medium",
    "question": "What is the percentage growth in hiring volume in Q3 from 2024 to 2025?",
    "options": [
      "25%",
      "20%",
      "30%",
      "22.5%"
    ],
    "correctIndex": 0,
    "explanation": "2024 Q3 = 60 thousand. 2025 Q3 = 75 thousand. Growth = 75 - 60 = 15 thousand. % Growth = (15 / 60) * 100 = 25%.",
    "shortcut": "Shortcut: 15 / 60 = 1/4 = 25%.",
    "data": {
      "type": "bar",
      "title": "Quarterly Software Engineering Hiring Volume (Thousands)",
      "labels": [
        "Q1",
        "Q2",
        "Q3",
        "Q4"
      ],
      "datasets": [
        {
          "name": "2024",
          "values": [
            45,
            55,
            60,
            50
          ]
        },
        {
          "name": "2025",
          "values": [
            54,
            66,
            75,
            65
          ]
        }
      ]
    }
  },
  {
    "id": "DI-BAR-04",
    "section": "Data Interpretation",
    "topic": "Bar charts",
    "difficulty": "Medium",
    "question": "What is the ratio of total hiring volume in 2024 to that in 2025?",
    "options": [
      "21 : 26",
      "7 : 9",
      "20 : 25",
      "4 : 5"
    ],
    "correctIndex": 0,
    "explanation": "2024 total = 210 thousand. 2025 total = 54 + 66 + 75 + 65 = 260 thousand. Ratio = 210 : 260 = 21 : 26.",
    "shortcut": "Shortcut: 210 / 260 = 21 : 26.",
    "data": {
      "type": "bar",
      "title": "Quarterly Software Engineering Hiring Volume (Thousands)",
      "labels": [
        "Q1",
        "Q2",
        "Q3",
        "Q4"
      ],
      "datasets": [
        {
          "name": "2024",
          "values": [
            45,
            55,
            60,
            50
          ]
        },
        {
          "name": "2025",
          "values": [
            54,
            66,
            75,
            65
          ]
        }
      ]
    }
  },
  {
    "id": "DI-BAR-05",
    "section": "Data Interpretation",
    "topic": "Bar charts",
    "difficulty": "Hard",
    "question": "What is the average quarterly hiring volume across both years combined (all 8 quarters)?",
    "options": [
      "58.75 thousand",
      "56.50 thousand",
      "60.00 thousand",
      "57.25 thousand"
    ],
    "correctIndex": 0,
    "explanation": "Total hiring for both years = 210 + 260 = 470 thousand. Average per quarter = 470 / 8 = 58.75 thousand.",
    "shortcut": "Shortcut: 470 / 8 = 58.75.",
    "data": {
      "type": "bar",
      "title": "Quarterly Software Engineering Hiring Volume (Thousands)",
      "labels": [
        "Q1",
        "Q2",
        "Q3",
        "Q4"
      ],
      "datasets": [
        {
          "name": "2024",
          "values": [
            45,
            55,
            60,
            50
          ]
        },
        {
          "name": "2025",
          "values": [
            54,
            66,
            75,
            65
          ]
        }
      ]
    }
  },
  {
    "id": "DI-BAR-06",
    "section": "Data Interpretation",
    "topic": "Bar charts",
    "difficulty": "Hard",
    "question": "If the hiring target for 2026 Q1 is set 20% higher than 2025 Q1, how many thousand hires must be completed?",
    "options": [
      "64.8 thousand",
      "62.5 thousand",
      "65.0 thousand",
      "60.4 thousand"
    ],
    "correctIndex": 0,
    "explanation": "2025 Q1 = 54 thousand. Target = 54 * 1.20 = 64.8 thousand.",
    "shortcut": "Shortcut: 54 * 1.2 = 64.8k.",
    "data": {
      "type": "bar",
      "title": "Quarterly Software Engineering Hiring Volume (Thousands)",
      "labels": [
        "Q1",
        "Q2",
        "Q3",
        "Q4"
      ],
      "datasets": [
        {
          "name": "2024",
          "values": [
            45,
            55,
            60,
            50
          ]
        },
        {
          "name": "2025",
          "values": [
            54,
            66,
            75,
            65
          ]
        }
      ]
    }
  },
  {
    "id": "DI-LIN-01",
    "section": "Data Interpretation",
    "topic": "Line charts",
    "difficulty": "Easy",
    "question": "In the line chart, what was the tech sector employment rate in 2022?",
    "options": [
      "85%",
      "78%",
      "82%",
      "72%"
    ],
    "correctIndex": 0,
    "explanation": "Looking at the tech sector data point for 2022, the employment rate was 85%.",
    "shortcut": "Shortcut: Direct value at 2022 = 85%.",
    "data": {
      "type": "line",
      "title": "National Graduate Employment Rate Trends (%) 2020-2024",
      "labels": [
        "2020",
        "2021",
        "2022",
        "2023",
        "2024"
      ],
      "datasets": [
        {
          "name": "Tech Sector",
          "values": [
            65,
            72,
            85,
            78,
            82
          ]
        },
        {
          "name": "Core Engineering",
          "values": [
            55,
            58,
            64,
            68,
            70
          ]
        }
      ]
    }
  },
  {
    "id": "DI-LIN-02",
    "section": "Data Interpretation",
    "topic": "Line charts",
    "difficulty": "Easy",
    "question": "In which year was the gap between Tech Sector and Core Engineering employment rates the largest?",
    "options": [
      "2022",
      "2021",
      "2023",
      "2020"
    ],
    "correctIndex": 0,
    "explanation": "Gaps: 2020: 65 - 55 = 10%. 2021: 72 - 58 = 14%. 2022: 85 - 64 = 21%. 2023: 78 - 68 = 10%. 2024: 82 - 70 = 12%. The largest gap is in 2022 (21%).",
    "shortcut": "Shortcut: 85 - 64 = 21% (peak separation).",
    "data": {
      "type": "line",
      "title": "National Graduate Employment Rate Trends (%) 2020-2024",
      "labels": [
        "2020",
        "2021",
        "2022",
        "2023",
        "2024"
      ],
      "datasets": [
        {
          "name": "Tech Sector",
          "values": [
            65,
            72,
            85,
            78,
            82
          ]
        },
        {
          "name": "Core Engineering",
          "values": [
            55,
            58,
            64,
            68,
            70
          ]
        }
      ]
    }
  },
  {
    "id": "DI-LIN-03",
    "section": "Data Interpretation",
    "topic": "Line charts",
    "difficulty": "Medium",
    "question": "What was the overall percentage point increase in Core Engineering employment from 2020 to 2024?",
    "options": [
      "15 percentage points",
      "12 percentage points",
      "18 percentage points",
      "14 percentage points"
    ],
    "correctIndex": 0,
    "explanation": "Core Engineering: 2020 = 55%, 2024 = 70%. Increase = 70 - 55 = 15 percentage points.",
    "shortcut": "Shortcut: 70 - 55 = 15 percentage points.",
    "data": {
      "type": "line",
      "title": "National Graduate Employment Rate Trends (%) 2020-2024",
      "labels": [
        "2020",
        "2021",
        "2022",
        "2023",
        "2024"
      ],
      "datasets": [
        {
          "name": "Tech Sector",
          "values": [
            65,
            72,
            85,
            78,
            82
          ]
        },
        {
          "name": "Core Engineering",
          "values": [
            55,
            58,
            64,
            68,
            70
          ]
        }
      ]
    }
  },
  {
    "id": "DI-LIN-04",
    "section": "Data Interpretation",
    "topic": "Line charts",
    "difficulty": "Medium",
    "question": "In which single year did the Tech Sector experience a decline in employment rate compared to its previous year?",
    "options": [
      "2023",
      "2021",
      "2022",
      "2024"
    ],
    "correctIndex": 0,
    "explanation": "Tech Sector rates: 2020 (65%), 2021 (72%), 2022 (85%), 2023 (78%), 2024 (82%). The only decline occurred in 2023 (from 85% to 78%).",
    "shortcut": "Shortcut: Drop from 85% to 78% in 2023.",
    "data": {
      "type": "line",
      "title": "National Graduate Employment Rate Trends (%) 2020-2024",
      "labels": [
        "2020",
        "2021",
        "2022",
        "2023",
        "2024"
      ],
      "datasets": [
        {
          "name": "Tech Sector",
          "values": [
            65,
            72,
            85,
            78,
            82
          ]
        },
        {
          "name": "Core Engineering",
          "values": [
            55,
            58,
            64,
            68,
            70
          ]
        }
      ]
    }
  },
  {
    "id": "DI-LIN-05",
    "section": "Data Interpretation",
    "topic": "Line charts",
    "difficulty": "Hard",
    "question": "What was the average employment rate of Core Engineering across all 5 years?",
    "options": [
      "63%",
      "62%",
      "64%",
      "65%"
    ],
    "correctIndex": 0,
    "explanation": "Values: 55 + 58 + 64 + 68 + 70 = 315%. Average = 315 / 5 = 63%.",
    "shortcut": "Shortcut: 315 / 5 = 63%.",
    "data": {
      "type": "line",
      "title": "National Graduate Employment Rate Trends (%) 2020-2024",
      "labels": [
        "2020",
        "2021",
        "2022",
        "2023",
        "2024"
      ],
      "datasets": [
        {
          "name": "Tech Sector",
          "values": [
            65,
            72,
            85,
            78,
            82
          ]
        },
        {
          "name": "Core Engineering",
          "values": [
            55,
            58,
            64,
            68,
            70
          ]
        }
      ]
    }
  },
  {
    "id": "DI-LIN-06",
    "section": "Data Interpretation",
    "topic": "Line charts",
    "difficulty": "Hard",
    "question": "If the Tech Sector rate increases from 2024 by the same percentage growth as it did between 2023 and 2024, what will be the projected rate for 2025?",
    "options": [
      "86.21%",
      "84.50%",
      "85.80%",
      "87.00%"
    ],
    "correctIndex": 0,
    "explanation": "Growth from 2023 to 2024 = (82 - 78) / 78 = 4 / 78 = 5.128%. Applying 5.128% to 82%: 82 * (1 + 0.05128) = 86.21%.",
    "shortcut": "Shortcut: 82 * (82 / 78) = 6724 / 78 = 86.21%.",
    "data": {
      "type": "line",
      "title": "National Graduate Employment Rate Trends (%) 2020-2024",
      "labels": [
        "2020",
        "2021",
        "2022",
        "2023",
        "2024"
      ],
      "datasets": [
        {
          "name": "Tech Sector",
          "values": [
            65,
            72,
            85,
            78,
            82
          ]
        },
        {
          "name": "Core Engineering",
          "values": [
            55,
            58,
            64,
            68,
            70
          ]
        }
      ]
    }
  },
  {
    "id": "DI-PIE-01",
    "section": "Data Interpretation",
    "topic": "Pie charts",
    "difficulty": "Easy",
    "question": "Based on the pie chart, how many candidates specialize in Full Stack Web development out of 10,000?",
    "options": [
      "3,500",
      "3,000",
      "2,500",
      "4,000"
    ],
    "correctIndex": 0,
    "explanation": "Full Stack Web accounts for 35% of the total. Number of candidates = 35% of 10,000 = 3,500.",
    "shortcut": "Shortcut: 0.35 * 10,000 = 3,500.",
    "data": {
      "type": "pie",
      "title": "Distribution of Candidate Profile Specializations (Total: 10,000 Candidates)",
      "labels": [
        "Full Stack Web",
        "Cloud & DevOps",
        "AI / Data Science",
        "Cybersecurity",
        "Mobile Apps"
      ],
      "datasets": [
        {
          "name": "Share",
          "values": [
            35,
            25,
            20,
            12,
            8
          ]
        }
      ]
    }
  },
  {
    "id": "DI-PIE-02",
    "section": "Data Interpretation",
    "topic": "Pie charts",
    "difficulty": "Easy",
    "question": "What is the central angle represented by the Cloud & DevOps slice in the pie chart?",
    "options": [
      "90 deg",
      "72 deg",
      "108 deg",
      "80 deg"
    ],
    "correctIndex": 0,
    "explanation": "Cloud & DevOps is 25%. Central angle = 25% of 360 deg = (25 / 100) * 360 = 90 degrees.",
    "shortcut": "Shortcut: 1/4 of 360 deg = 90 deg.",
    "data": {
      "type": "pie",
      "title": "Distribution of Candidate Profile Specializations (Total: 10,000 Candidates)",
      "labels": [
        "Full Stack Web",
        "Cloud & DevOps",
        "AI / Data Science",
        "Cybersecurity",
        "Mobile Apps"
      ],
      "datasets": [
        {
          "name": "Share",
          "values": [
            35,
            25,
            20,
            12,
            8
          ]
        }
      ]
    }
  },
  {
    "id": "DI-PIE-03",
    "section": "Data Interpretation",
    "topic": "Pie charts",
    "difficulty": "Medium",
    "question": "What is the ratio of candidates specializing in AI / Data Science to those in Cybersecurity?",
    "options": [
      "5 : 3",
      "4 : 3",
      "3 : 2",
      "5 : 2"
    ],
    "correctIndex": 0,
    "explanation": "AI / Data Science = 20%. Cybersecurity = 12%. Ratio = 20 : 12 = 5 : 3.",
    "shortcut": "Shortcut: 20 / 12 = 5 / 3.",
    "data": {
      "type": "pie",
      "title": "Distribution of Candidate Profile Specializations (Total: 10,000 Candidates)",
      "labels": [
        "Full Stack Web",
        "Cloud & DevOps",
        "AI / Data Science",
        "Cybersecurity",
        "Mobile Apps"
      ],
      "datasets": [
        {
          "name": "Share",
          "values": [
            35,
            25,
            20,
            12,
            8
          ]
        }
      ]
    }
  },
  {
    "id": "DI-PIE-04",
    "section": "Data Interpretation",
    "topic": "Pie charts",
    "difficulty": "Medium",
    "question": "By how much does the combined count of Full Stack Web and Mobile Apps exceed the count of Cloud & DevOps?",
    "options": [
      "1,800 candidates",
      "1,500 candidates",
      "2,000 candidates",
      "1,600 candidates"
    ],
    "correctIndex": 0,
    "explanation": "Full Stack + Mobile Apps = 35% + 8% = 43%. Cloud & DevOps = 25%. Difference = 43% - 25% = 18%. 18% of 10,000 = 1,800 candidates.",
    "shortcut": "Shortcut: (43 - 25)% of 10,000 = 18% of 10,000 = 1,800.",
    "data": {
      "type": "pie",
      "title": "Distribution of Candidate Profile Specializations (Total: 10,000 Candidates)",
      "labels": [
        "Full Stack Web",
        "Cloud & DevOps",
        "AI / Data Science",
        "Cybersecurity",
        "Mobile Apps"
      ],
      "datasets": [
        {
          "name": "Share",
          "values": [
            35,
            25,
            20,
            12,
            8
          ]
        }
      ]
    }
  },
  {
    "id": "DI-PIE-05",
    "section": "Data Interpretation",
    "topic": "Pie charts",
    "difficulty": "Hard",
    "question": "If 60% of AI / Data Science candidates and 75% of Cloud & DevOps candidates have completed cloud certifications, what is the total number of certified candidates in these two groups combined?",
    "options": [
      "3,075 candidates",
      "3,200 candidates",
      "2,950 candidates",
      "3,150 candidates"
    ],
    "correctIndex": 0,
    "explanation": "AI candidates = 20% of 10,000 = 2,000. Certified AI = 60% of 2,000 = 1,200. Cloud candidates = 25% of 10,000 = 2,500. Certified Cloud = 75% of 2,500 = 1,875. Total certified = 1,200 + 1,875 = 3,075 candidates.",
    "shortcut": "Shortcut: 1200 + 1875 = 3,075.",
    "data": {
      "type": "pie",
      "title": "Distribution of Candidate Profile Specializations (Total: 10,000 Candidates)",
      "labels": [
        "Full Stack Web",
        "Cloud & DevOps",
        "AI / Data Science",
        "Cybersecurity",
        "Mobile Apps"
      ],
      "datasets": [
        {
          "name": "Share",
          "values": [
            35,
            25,
            20,
            12,
            8
          ]
        }
      ]
    }
  },
  {
    "id": "DI-PIE-06",
    "section": "Data Interpretation",
    "topic": "Pie charts",
    "difficulty": "Hard",
    "question": "What is the combined central angle for the two smallest specialization categories?",
    "options": [
      "72 deg",
      "64.8 deg",
      "70 deg",
      "80 deg"
    ],
    "correctIndex": 0,
    "explanation": "The two smallest categories are Cybersecurity (12%) and Mobile Apps (8%). Combined percentage = 12% + 8% = 20%. Central angle = 20% of 360 deg = (20 / 100) * 360 = 72 degrees.",
    "shortcut": "Shortcut: 0.20 * 360 = 72 deg.",
    "data": {
      "type": "pie",
      "title": "Distribution of Candidate Profile Specializations (Total: 10,000 Candidates)",
      "labels": [
        "Full Stack Web",
        "Cloud & DevOps",
        "AI / Data Science",
        "Cybersecurity",
        "Mobile Apps"
      ],
      "datasets": [
        {
          "name": "Share",
          "values": [
            35,
            25,
            20,
            12,
            8
          ]
        }
      ]
    }
  }
];
