/**
 * EmployIQ – Curated Government Schemes, Apprenticeships & Internships
 * Real, verified Indian skilling and employment initiatives.
 * Disclaimer: Details change often. Always confirm on the official website.
 */

export type SchemeCategory = 'Skilling' | 'Apprenticeship' | 'Internship' | 'Job Portal' | 'Learning';

export interface GovScheme {
  id: string;
  name: string;
  category: SchemeCategory;
  whoItIsFor: string;
  benefits: string;
  eligibility: string;
  howToApply: string;
  officialUrl: string;
  domains: ('tech' | 'data' | 'core engineering' | 'all')[];
}

export const GOV_SCHEMES_DATA: GovScheme[] = [
  {
    id: 'SCHEME-PMIS',
    name: 'PM Internship Scheme (PMIS)',
    category: 'Internship',
    whoItIsFor: 'Youth aged 21–24 seeking 12-month hands-on industry exposure in top 500 companies in India.',
    benefits: 'Monthly financial assistance and one-time incidentals grant as per Ministry norms, plus corporate mentorship.',
    eligibility: 'Passed Class 10, Class 12, ITI, Polytechnic Diploma, or graduate degree (BA, B.Sc, B.Com, BCA, BBA, B.Pharma). Age 21–24.',
    howToApply: 'Register on the PM Internship Portal (pminternship.mca.gov.in), build profile, and apply to listed corporate postings.',
    officialUrl: 'https://pminternship.mca.gov.in',
    domains: ['tech', 'data', 'core engineering', 'all']
  },
  {
    id: 'SCHEME-NAPS',
    name: 'National Apprenticeship Promotion Scheme (NAPS)',
    category: 'Apprenticeship',
    whoItIsFor: 'Graduates, Diploma holders, and ITI passouts seeking industry-benchmarked apprentice contracts.',
    benefits: 'Government stipend co-sharing under MSDE guidelines, practical on-the-job training, and National Apprenticeship Certificate.',
    eligibility: 'Minimum 14 years of age; educational qualification varies by trade (10th/12th/ITI/Diploma/Degree).',
    howToApply: 'Enroll as a candidate on the Apprenticeship India portal (apprenticeshipindia.gov.in) and apply directly to establishments.',
    officialUrl: 'https://www.apprenticeshipindia.gov.in',
    domains: ['tech', 'core engineering', 'all']
  },
  {
    id: 'SCHEME-NATS',
    name: 'National Apprenticeship Training Scheme (NATS 2.0)',
    category: 'Apprenticeship',
    whoItIsFor: 'Engineering, Technology, and General Stream Degree/Diploma holders within 3 years of passing.',
    benefits: 'Monthly stipend subsidised by Ministry of Education, institutional training in public and private sector enterprises.',
    eligibility: 'Degree/Diploma in Engineering/Technology or general graduation from recognized universities.',
    howToApply: 'Create a student account on the unified NATS portal (nats.education.gov.in) with student enrollment ID and university marksheets.',
    officialUrl: 'https://nats.education.gov.in',
    domains: ['tech', 'core engineering', 'data']
  },
  {
    id: 'SCHEME-MEITY-INT',
    name: 'Digital India Internship Scheme (MeitY)',
    category: 'Internship',
    whoItIsFor: 'Students pursuing Indian engineering or technology degrees seeking government digital architecture exposure.',
    benefits: 'Certificate of internship from Ministry of Electronics and IT (MeitY) upon successful project evaluation.',
    eligibility: 'Indian students securing minimum 60% in B.Tech/B.E, M.Tech, MCA, or MSc (CS/IT/Electronics).',
    howToApply: 'Apply via the dedicated MeitY internship window when announced on meity.gov.in with recommendation letter.',
    officialUrl: 'https://www.meity.gov.in',
    domains: ['tech', 'data']
  },
  {
    id: 'SCHEME-AICTE-INT',
    name: 'AICTE Internship Enterprise Portal',
    category: 'Internship',
    whoItIsFor: 'Students of AICTE-approved technical institutions seeking verified public and private corporate internships.',
    benefits: 'Internship credits mapped directly to AICTE curriculum guidelines, verified enterprise listings.',
    eligibility: 'Enrolled students of AICTE-approved colleges/universities across India.',
    howToApply: 'Register on internship.aicte-india.org with college enrollment details and apply directly to verified internship drives.',
    officialUrl: 'https://internship.aicte-india.org',
    domains: ['tech', 'core engineering', 'data', 'all']
  },
  {
    id: 'SCHEME-SKILL-INDIA',
    name: 'Skill India Digital Hub (SIDH)',
    category: 'Skilling',
    whoItIsFor: 'Job seekers, students, and professionals wanting NSQF-aligned certifications and industry skill credentials.',
    benefits: 'Digital Skill Passport, direct job linkages, subsidized and free accredited certification courses.',
    eligibility: 'Open to all Indian citizens seeking vocational, digital, or entrepreneurship skilling.',
    howToApply: 'Sign in with Aadhaar or Mobile on skillindiadigital.gov.in and explore certified digital courses.',
    officialUrl: 'https://www.skillindiadigital.gov.in',
    domains: ['tech', 'data', 'core engineering', 'all']
  },
  {
    id: 'SCHEME-PMKVY',
    name: 'Pradhan Mantri Kaushal Vikas Yojana (PMKVY 4.0)',
    category: 'Skilling',
    whoItIsFor: 'Youth looking to acquire future-ready technical, AI, industry 4.0, or green energy skills.',
    benefits: 'Free government-sponsored training, assessment, and government certification with monetary reward upon passing.',
    eligibility: 'Indian national with valid ID and educational requirements matching the chosen job role / QP.',
    howToApply: 'Locate a certified PMKVY training partner center or register on the Skill India portal for digital/classroom batches.',
    officialUrl: 'https://www.pmkvyofficial.org',
    domains: ['tech', 'core engineering', 'all']
  },
  {
    id: 'SCHEME-NCS',
    name: 'National Career Service (NCS) Portal',
    category: 'Job Portal',
    whoItIsFor: 'Any Indian citizen seeking employment opportunities, career counseling, or job fairs organized by Ministry of Labour.',
    benefits: 'Zero-fee verified employment portal, pan-India job fairs, career counseling sessions, and local employment exchange sync.',
    eligibility: 'Open to all job seekers across all educational qualifications.',
    howToApply: 'Create a free Jobseeker profile on ncs.gov.in using PAN, Aadhaar, or student ID.',
    officialUrl: 'https://www.ncs.gov.in',
    domains: ['tech', 'data', 'core engineering', 'all']
  },
  {
    id: 'SCHEME-SWAYAM',
    name: 'SWAYAM & NPTEL (Ministry of Education)',
    category: 'Learning',
    whoItIsFor: 'College students and graduates wanting top-tier credit-eligible certification courses from IITs, IISc, and Central Universities.',
    benefits: 'Proctored exams, transferable university credits under UGC/AICTE norms, and certificates signed by IIT/IISc professors.',
    eligibility: 'Free for anyone to learn; nominal fee for proctored exam and certificate.',
    howToApply: 'Enroll at swayam.gov.in with email or Google account before each semester enrollment deadline.',
    officialUrl: 'https://swayam.gov.in',
    domains: ['tech', 'data', 'core engineering', 'all']
  },
  {
    id: 'SCHEME-FS-PRIME',
    name: 'FutureSkills Prime (MeitY & NASSCOM)',
    category: 'Learning',
    whoItIsFor: 'IT and non-IT graduates looking to upskill in AI, Cloud Computing, Cybersecurity, Big Data, and IoT.',
    benefits: 'Government of India incentive cashback on select certifications, industry-recognized NASSCOM SSC badges.',
    eligibility: 'Indian citizens, students, and working professionals looking to transition to emerging technologies.',
    howToApply: 'Register at futureskillsprime.in, choose an emerging tech pathway, and complete self-paced or blended modules.',
    officialUrl: 'https://futureskillsprime.in',
    domains: ['tech', 'data']
  },
  {
    id: 'SCHEME-STARTUP-INDIA',
    name: 'Startup India Learning & Incubation Program',
    category: 'Learning',
    whoItIsFor: 'Aspiring student founders, early-stage entrepreneurs, and innovation-minded tech engineers.',
    benefits: 'Free 4-week structured entrepreneurship course curated by UpGrad and Invest India, seed fund access guidance.',
    eligibility: 'Free and open to all interested in building scalable ventures in India.',
    howToApply: 'Sign up on startupindia.gov.in and enroll under the "Learning & Development" tab.',
    officialUrl: 'https://www.startupindia.gov.in',
    domains: ['tech', 'data', 'all']
  },
  {
    id: 'SCHEME-TIDE',
    name: 'TIDE 2.0 (MeitY Incubation & Entrepreneurship)',
    category: 'Skilling',
    whoItIsFor: 'Engineers, researchers, and innovators creating tech solutions using IoT, AI, Blockchains, and Robotics.',
    benefits: 'Entrepreneur-in-Residence (EiR) fellowship grants and access to Tier 1 university incubation centers.',
    eligibility: 'Technical innovators with an MVP or validated technology concept.',
    howToApply: 'Apply through MeitY-recognized TIDE 2.0 incubation centers across Indian universities (IITs, NITs, IIMs).',
    officialUrl: 'https://meitystartuphub.in',
    domains: ['tech', 'core engineering', 'data']
  },
  {
    id: 'SCHEME-ISRO-START',
    name: 'ISRO START (Space Science and Technology Awareness)',
    category: 'Learning',
    whoItIsFor: 'Undergraduate and postgraduate students of physical sciences, engineering, and technology.',
    benefits: 'Online lectures by ISRO scientists, certificates of completion from IIRS/ISRO.',
    eligibility: 'Students pursuing bachelor or master degrees in Science (Physics, Chemistry, Maths) or Engineering.',
    howToApply: 'Register via the IIRS EDUSAT portal (edusat.iirs.gov.in) through registered node institutions.',
    officialUrl: 'https://www.iirs.gov.in/edusat',
    domains: ['tech', 'core engineering', 'data']
  },
  {
    id: 'SCHEME-NSDC-COURSES',
    name: 'NSDC International & Apprenticeship Drives',
    category: 'Job Portal',
    whoItIsFor: 'Skilled technicians, coders, and engineers seeking overseas opportunities and corporate apprenticeships.',
    benefits: 'Standardized skill credentialing, verified overseas placement channels, pre-departure orientation.',
    eligibility: 'Vocational or graduate qualification meeting specific country/industry demand standards.',
    howToApply: 'Browse open opportunities on the official NSDC portal (nsdcindia.org).',
    officialUrl: 'https://nsdcindia.org',
    domains: ['tech', 'core engineering', 'all']
  }
];
