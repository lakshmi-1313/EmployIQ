/**
 * EmployIQ - Aptitude Formulas, Shortcuts, and Tricks Cheat Sheet
 * Curated for campus placement examinations (TCS NQT, Infosys, Wipro, Accenture, Cognizant, Capgemini).
 */

import { SectionType } from './aptitudeQuestions';

export interface AptitudeFormula {
  id: string;
  section: SectionType;
  topic: string;
  title: string;
  formula: string;
  shortcut: string;
  example: string;
  keyPoints?: string[];
}

export const APTITUDE_FORMULAS: AptitudeFormula[] = [
  // =========================================================================
  // QUANTITATIVE - PERCENTAGES
  // =========================================================================
  {
    id: 'FORM-PCT-01',
    section: 'Quantitative',
    topic: 'Percentages',
    title: 'Net Percentage Change (Successive Changes)',
    formula: 'Net % Change = a + b + (a * b) / 100',
    shortcut: 'For two successive changes of a% and b%, plug in positive for increase and negative for decrease.',
    example: 'If length increases by 20% and breadth decreases by 10%: Net = 20 - 10 + (20 * -10)/100 = 10 - 2 = +8% increase.',
    keyPoints: [
      'If both increase: a + b + ab/100',
      'If price increases by x% and then decreases by x%: Net change is always a decrease of (x / 10)^2 %'
    ]
  },
  {
    id: 'FORM-PCT-02',
    section: 'Quantitative',
    topic: 'Percentages',
    title: 'Price & Consumption Invariance',
    formula: 'Reduction in Consumption = [r / (100 + r)] * 100 %\nIncrease in Consumption = [r / (100 - r)] * 100 %',
    shortcut: 'If price rises by 25% (which is 1/4), consumption must drop by 1/(4+1) = 1/5 = 20%.',
    example: 'Petrol price increases by 25%. Reduction = [25 / 125] * 100 = 20% to keep expenditure constant.',
    keyPoints: [
      'Fraction rule: An increase of 1/n requires a decrease of 1/(n+1) to maintain constant product.',
      'A decrease of 1/n requires an increase of 1/(n-1).'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - PROFIT & LOSS
  // =========================================================================
  {
    id: 'FORM-PL-01',
    section: 'Quantitative',
    topic: 'Profit & Loss',
    title: 'Selling Price & Cost Price Relations',
    formula: 'SP = CP * (100 + P%) / 100  or  CP * (100 - L%) / 100\nCP = SP * 100 / (100 + P%)',
    shortcut: 'Treat 20% profit as multiplier 1.20; 15% loss as multiplier 0.85.',
    example: 'Sold for Rs. 840 at 20% profit -> CP = 840 / 1.2 = Rs. 700.',
    keyPoints: [
      'Profit % is always calculated on Cost Price unless explicitly stated otherwise.',
      'Marked Price (MP) = CP * (100 + Markup%) / 100'
    ]
  },
  {
    id: 'FORM-PL-02',
    section: 'Quantitative',
    topic: 'Profit & Loss',
    title: 'Dishonest Dealer (False Weights)',
    formula: 'Gain % = [Error / (True Value - Error)] * 100 = [Error / Weight Given] * 100',
    shortcut: 'Dealer gives 900g instead of 1000g: Error = 100g. Gain = (100 / 900) * 100 = 11.11%.',
    example: 'Using 800g instead of 1kg gives Gain = (200 / 800) * 100 = 25%.',
    keyPoints: [
      'Weight given to the buyer is the shopkeeper\'s actual cost.',
      'If dealer also claims a markup or discount, combine with successive percentage change.'
    ]
  },
  {
    id: 'FORM-PL-03',
    section: 'Quantitative',
    topic: 'Profit & Loss',
    title: 'Two Items Sold at Same SP (One Gain, One Loss)',
    formula: 'Overall Loss % = (Common Loss & Gain % / 10)^2 = x^2 / 100 %',
    shortcut: 'Whenever SP1 = SP2 with +x% and -x%, there is ALWAYS an overall loss of (x/10)^2 %.',
    example: 'Two articles sold for Rs. 1,980 each, one at +10% and one at -10% -> Overall Loss = (10/10)^2 = 1% loss.',
    keyPoints: [
      'Total CP = SP1 / (1 + x/100) + SP2 / (1 - x/100).',
      'Absolute loss = 2 * SP * x^2 / (10000 - x^2).'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - SIMPLE & COMPOUND INTEREST
  // =========================================================================
  {
    id: 'FORM-SI-01',
    section: 'Quantitative',
    topic: 'Simple & Compound Interest',
    title: 'Difference Between CI and SI',
    formula: 'For 2 Years: CI - SI = P * (r / 100)^2\nFor 3 Years: CI - SI = P * (r / 100)^2 * [(300 + r) / 100]',
    shortcut: 'For 2 yrs at 10%: Difference is exactly 1% of P. At 8%: Difference is 0.64% of P.',
    example: 'P = Rs. 10,000, r = 8%, 2 yrs -> CI - SI = 10,000 * (64 / 10,000) = Rs. 64.',
    keyPoints: [
      '2-year difference formula is one of the top 3 most frequently tested aptitude formulas.',
      'For 3 years, CI - SI = 3 * (2-yr diff) + P * (r/100)^3.'
    ]
  },
  {
    id: 'FORM-SI-02',
    section: 'Quantitative',
    topic: 'Simple & Compound Interest',
    title: 'Doubling Period Rule of 72 & Powers',
    formula: 'Time to double at CI = ~72 / r years\nIf P becomes k times in t years, it becomes k^n times in (n * t) years.',
    shortcut: 'If sum doubles in 4 years, it becomes 8 times (2^3) in 3 * 4 = 12 years.',
    example: 'At 12% compound interest, money doubles in ~72 / 12 = 6 years.',
    keyPoints: [
      'For SI: If sum becomes n times in T years, rate R = (n - 1) * 100 / T.',
      'In CI, compounding grows exponentially (powers of k).'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - RATIO & PROPORTION
  // =========================================================================
  {
    id: 'FORM-RP-01',
    section: 'Quantitative',
    topic: 'Ratio & Proportion',
    title: 'Continuous Ratio & Componendo-Dividendo',
    formula: 'If a/b = c/d, then (a + b) / (a - b) = (c + d) / (c - d)\nIf A:B = m:n and B:C = p:q -> A:B:C = (m*p) : (n*p) : (n*q)',
    shortcut: 'To link A:B and B:C, multiply top ratio by B\'s lower value and lower ratio by B\'s upper value.',
    example: 'A:B = 3:4, B:C = 8:9 -> A:B:C = (3*8) : (4*8) : (4*9) = 24 : 32 : 36 = 6 : 8 : 9.',
    keyPoints: [
      'Mean proportional between a and b is sqrt(a * b).',
      'Third proportional to a and b is b^2 / a.',
      'Fourth proportional to a, b, c is (b * c) / a.'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - AVERAGES
  // =========================================================================
  {
    id: 'FORM-AVG-01',
    section: 'Quantitative',
    topic: 'Averages',
    title: 'Weighted Average & Replacement Formula',
    formula: 'Weighted Avg = (w1*x1 + w2*x2 + ... + wn*xn) / (w1 + w2 + ... + wn)\nNew Member Weight = Replaced Weight + (N * Change in Average)',
    shortcut: 'If average of 8 people increases by 2.5 kg when replacing someone of 65 kg: New = 65 + 8 * 2.5 = 85 kg.',
    example: 'Average score of 40 boys is 70 and 60 girls is 80 -> Overall = (40*70 + 60*80)/100 = 7,600 / 100 = 76.',
    keyPoints: [
      'Average of n consecutive numbers is the arithmetic mean of first and last terms: (first + last) / 2.',
      'Average of first n natural numbers is (n + 1) / 2.'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - TIME & WORK
  // =========================================================================
  {
    id: 'FORM-TW-01',
    section: 'Quantitative',
    topic: 'Time & Work',
    title: 'LCM Total Work Model & Man-Days Equivalence',
    formula: 'Total Work = LCM of individual times\nEfficiency = Total Work / Time\n(M1 * D1 * H1) / W1 = (M2 * D2 * H2) / W2',
    shortcut: 'Two people: Time = (A * B) / (A + B). For 12 and 24: (12*24)/36 = 8 days.',
    example: '15 men in 20 days finish a job. To finish in 12 days: M2 = (15 * 20) / 12 = 25 men.',
    keyPoints: [
      'Wages are always distributed in the ratio of daily efficiency (work done).',
      'Pipes filling have positive efficiency; leak pipes have negative efficiency.'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - TIME, SPEED & DISTANCE
  // =========================================================================
  {
    id: 'FORM-TSD-01',
    section: 'Quantitative',
    topic: 'Time-Speed-Distance',
    title: 'Speed Conversion, Relative Speed & Trains',
    formula: '1 km/h = 5/18 m/s  |  1 m/s = 18/5 km/h\nAverage Speed for equal distances = 2xy / (x + y)\nRelative Speed: Opposite = S1 + S2, Same Direction = |S1 - S2|',
    shortcut: 'Time to cross pole = Train length / Speed. Time to cross platform = (Train length + Platform length) / Speed.',
    example: 'A train 180m at 72 km/h crosses pole in: 72 * 5/18 = 20 m/s -> 180 / 20 = 9 seconds.',
    keyPoints: [
      'For boats: Downstream = u + v, Upstream = u - v, Boat speed in still water = (Downstream + Upstream) / 2.',
      'Current speed = (Downstream - Upstream) / 2.'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - MIXTURES & ALLIGATION
  // =========================================================================
  {
    id: 'FORM-MIX-01',
    section: 'Quantitative',
    topic: 'Mixtures & Alligation',
    title: 'Rule of Alligation & Repeated Dilution',
    formula: 'Quantity of Cheaper / Quantity of Dearer = (Dearer Price - Mean Price) / (Mean Price - Cheaper Price)\nRemaining Liquid = Initial * [1 - (x / V)]^n',
    shortcut: 'Cross subtraction: |Dearer - Mean| on left, |Mean - Cheaper| on right gives ratio directly.',
    example: '80L milk, 8L removed & replaced with water 3 times: Milk left = 80 * (1 - 8/80)^3 = 80 * 0.729 = 58.32 L.',
    keyPoints: [
      'Alligation applies to prices, percentages, averages, and speeds.',
      'Always express all prices in Cost Price terms before setting the mean.'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - NUMBER SYSTEM & HCF/LCM
  // =========================================================================
  {
    id: 'FORM-NS-01',
    section: 'Quantitative',
    topic: 'Number System',
    title: 'Trailing Zeros, Factor Count & Cyclicity',
    formula: 'Trailing zeros in n! = [n/5] + [n/25] + [n/125] + ...\nTotal factors of N = p^a * q^b * r^c is (a+1)(b+1)(c+1)\nHCF * LCM = Product of two numbers',
    shortcut: 'Cyclicity of units digits: 2, 3, 7, 8 have cycle 4; 4 and 9 have cycle 2; 0, 1, 5, 6 always end in themselves.',
    example: 'Zeros in 100! = 100/5 + 100/25 = 20 + 4 = 24 zeros.',
    keyPoints: [
      'Fractions: HCF = HCF(numerators) / LCM(denominators).',
      'Fractions: LCM = LCM(numerators) / HCF(denominators).'
    ]
  },

  // =========================================================================
  // QUANTITATIVE - PERMUTATIONS & PROBABILITY
  // =========================================================================
  {
    id: 'FORM-PC-01',
    section: 'Quantitative',
    topic: 'Permutation & Combination',
    title: 'Combinatorics Essentials & Polygon Diagonals',
    formula: 'nCr = n! / [r! * (n - r)!]\nCircular permutations of n items = (n - 1)!\nNumber of diagonals in n-sided polygon = n(n - 3) / 2\nHandshakes between n people = n(n - 1) / 2',
    shortcut: 'When items must be together: tie them into 1 bundle. When never together: Total - (Together).',
    example: 'Diagonals in 12-sided polygon = 12 * (12 - 3) / 2 = 12 * 9 / 2 = 54 diagonals.',
    keyPoints: [
      'P(At least one) = 1 - P(None).',
      'For independent events: P(A and B) = P(A) * P(B).'
    ]
  },

  // =========================================================================
  // LOGICAL REASONING - CLOCKS & CALENDARS
  // =========================================================================
  {
    id: 'FORM-CLK-01',
    section: 'Logical Reasoning',
    topic: 'Clocks & Calendars',
    title: 'Angle Between Clock Hands & Calendar Repetition',
    formula: 'Angle theta = |30*H - (11/2)*M|\nLeap year repeats after 28 years\nOrdinary year repeats after 6 or 11 years',
    shortcut: 'Angle at 3:40 = |30*3 - 5.5*40| = |90 - 220| = 130 degrees.',
    example: 'Year 2024 is a leap year; it repeats in 2024 + 28 = 2052.',
    keyPoints: [
      'Hands coincide 22 times in 24 hours (11 times per 12 hours).',
      'Hands are perpendicular (90 deg) 44 times in 24 hours.',
      'Odd days: Ordinary year = 1 odd day, Leap year = 2 odd days, 100 years = 5 odd days.'
    ]
  },
  {
    id: 'FORM-DIR-01',
    section: 'Logical Reasoning',
    topic: 'Direction Sense',
    title: 'Pythagorean Triplet & Shadow Rules',
    formula: 'Shortest Distance = sqrt(Delta_x^2 + Delta_y^2)\nStandard Triplets: (3, 4, 5), (5, 12, 13), (6, 8, 10), (7, 24, 25), (8, 15, 17)',
    shortcut: 'In morning, shadows point West. In evening, shadows point East. At 12 noon, no shadow is cast.',
    example: 'Travel 8 km West and 6 km South -> Distance = sqrt(64 + 36) = 10 km South-West.',
    keyPoints: [
      'Turning right from North faces East (+90 deg).',
      'Turning left from North faces West (-90 deg).'
    ]
  },

  // =========================================================================
  // VERBAL ABILITY - GRAMMAR & SENTENCE CORRECTION
  // =========================================================================
  {
    id: 'FORM-VERB-01',
    section: 'Verbal Ability',
    topic: 'Error Spotting',
    title: 'Mandatory Placement Grammar Rules',
    formula: 'Neither / Either of + Plural Noun -> SINGULAR Verb\nSubject + along with / as well as + Noun -> Verb agrees with FIRST subject\nNeither... nor -> Verb agrees with CLOSEST subject',
    shortcut: 'Scarcely / Hardly... WHEN (never than); No sooner... THAN (never when).',
    example: '"Neither of the two candidates has submitted his portfolio" (NOT have submitted).',
    keyPoints: [
      'Subjunctive mood: "If I were you..." (never was).',
      'Verbs of demand / recommendation: "suggested that the schema be revised" (bare subjunctive).'
    ]
  },

  // =========================================================================
  // DATA INTERPRETATION - CHARTS & PERCENTAGES
  // =========================================================================
  {
    id: 'FORM-DI-01',
    section: 'Data Interpretation',
    topic: 'Pie charts',
    title: 'Pie Chart Central Angles & Percentage Growth',
    formula: 'Central Angle theta = (Value / Total) * 360 degrees\n% Value = (theta / 360) * 100 %\nPercentage Growth = [(New - Old) / Old] * 100 %',
    shortcut: '1% = 3.6 degrees. 10% = 36 degrees. 25% = 90 degrees.',
    example: 'A slice of 20% in a pie chart corresponds to 0.20 * 360 = 72 degrees.',
    keyPoints: [
      'In table/bar comparisons, simplify by rounding to 2 significant digits for quick mental calculation.',
      'Check whether the question asks "percentage of" versus "percentage more than".'
    ]
  }
];
