/**
 * EmployIQ Document & Resume Parsing Engine
 * Extracts text from PDF (via pdfjs-dist), DOCX (via JSZip), and TXT files,
 * interfaces with the backend Gemini endpoint (/api/gemini/parse-resume),
 * and safely falls back to local deterministic parsing whenever needed.
 */

import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export interface ParsedResumeResult {
  fileName: string;
  fileSize: string;
  rawText: string;
  name: string;
  education: string;
  field: string;
  cgpa: string;
  graduationYear: string;
  location: string;
  skills: string[];
  skillsText: string;
  projects: string[];
  projectsText: string;
  certifications: string[];
  certificationsText: string;
  experienceTier: 'Entry / Freshman' | 'Intermediate' | 'Experienced';
}

export const NOT_PRESENT_FALLBACK = "Info not present, please enter manually";

export const DEGREE_VALIDATION_REGEX = /(?:^|[\s(|•·\-/])(B\.?\s?Tech|B\.?\s?E|M\.?\s?Tech|M\.?\s?E|B\.?\s?Sc|M\.?\s?Sc|B\.?\s?C\.?\s?A|M\.?\s?C\.?\s?A|B\.?\s?B\.?\s?A|M\.?\s?B\.?\s?A|B\.?\s?Com|M\.?\s?Com|Ph\.?\s?D|B\.S\.|M\.S\.|Bachelor|Master|Diploma|Associate\s+Degree)(?=$|[\s.,;:|•·()[\]\-/])/i;
export const DEGREE_DISALLOWED_REGEX = /\b(?:git|python|docker|sql|javascript|typescript|react|linux|aws|java|html|css|bash)\b|c\+\+|tools:|skills:|systems:|platforms:|academic\s*project|project\s*\||raspberry|arduino|embedded|toastmasters|mentoring|leadership|\b(aug|sep|oct|nov|dec|jan|feb|mar|apr|may|jun|jul)\s*20/i;

/**
 * Validates and sanitizes identifiedDegree according to ATS rules:
 * 1. Strict Degree Matching: Must contain ONLY formal academic degree names
 * 2. Never allow tools, technologies, skills, dates, or project descriptions
 * 3. Fallback: If not explicitly found, return EXACTLY "Info not present, please enter manually"
 */
export function validateDegree(val: unknown): string {
  if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
    return NOT_PRESENT_FALLBACK;
  }
  const clean = sanitizeString(val)
    .replace(/^(?:Degree|Qualification)\s*[:\-]\s*/i, '')
    .replace(/\s*\(\s*(?:19|20)\d{2}\s*[-–]\s*(?:(?:19|20)\d{2}|present|current|ongoing|now)\s*\)/gi, '')
    .replace(/\s*\|\s*.*$/, '')
    .trim();
  if (DEGREE_DISALLOWED_REGEX.test(clean)) {
    return NOT_PRESENT_FALLBACK;
  }
  if (!DEGREE_VALIDATION_REGEX.test(clean)) {
    return NOT_PRESENT_FALLBACK;
  }
  return clean;
}

/**
 * Validates and normalizes graduation year.
 * If stated as 'Present', 'Presemt', 'Current', 'Pursuing', 'Ongoing', 'Till Date', etc.,
 * it populates the current calendar year.
 */
export function validateGradYear(val: unknown): string {
  if (typeof val !== 'string' || !val.trim() || val.toLowerCase().includes('not present') || val.toLowerCase().includes('enter manually')) {
    return NOT_PRESENT_FALLBACK;
  }
  const clean = sanitizeString(val);
  if (/\b(?:present|presemt|current|currently|pursuing|ongoing|till\s*date|now)\b/i.test(clean)) {
    return new Date().getFullYear().toString();
  }
  const allYears = clean.match(/\b(19\d{2}|20\d{2})\b/g);
  if (allYears && allYears.length > 0) {
    return allYears[allYears.length - 1];
  }
  return NOT_PRESENT_FALLBACK;
}

export interface GeminiResumeJsonSchema {
  candidateName?: string;
  fullName?: string;
  identifiedDegree?: string;
  degree?: string;
  majorSpecialization?: string;
  major?: string;
  cumulativeGpa?: string;
  gpa?: string;
  graduationYear?: string;
  locationBase?: string;
  location?: string;
  extractedSkills?: string[];
  skills?: string[];
  identifiedProjects?: string[];
  projects?: string[];
  certifications?: string[];
  experienceTier?: 'Entry / Freshman' | 'Intermediate' | 'Experienced';
}

/**
 * Basic string sanitizer stripping non-ASCII noise, control characters,
 * and font encoding artifacts.
 */
export function sanitizeString(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/[\u2022\u2023\u25E6\u2043\u2219\u25AA\u25B8]/g, '- ')
    .replace(/[^\x20-\x7E\n]/g, '')
    .replace(/\r\n|\r/g, '\n')
    .trim();
}

const KNOWN_SKILLS: string[] = [
  // Languages
  'python', 'javascript', 'typescript', 'java', 'c++', 'c#', 'c programming', 'golang', 'rust',
  'php', 'ruby', 'swift', 'kotlin', 'scala', 'r', 'sql', 'html', 'css', 'bash', 'shell',
  // Frontend
  'react', 'react.js', 'next.js', 'angular', 'vue', 'vue.js', 'svelte', 'tailwind', 'tailwind css', 'bootstrap',
  'redux', 'webpack', 'vite', 'sass', 'jquery',
  // Backend & APIs
  'node.js', 'nodejs', 'express', 'express.js', 'django', 'fastapi', 'flask', 'spring', 'spring boot',
  'ruby on rails', 'asp.net', 'graphql', 'rest api', 'restful api', 'microservices', 'grpc',
  // Databases & Storage
  'postgresql', 'postgres', 'mysql', 'mongodb', 'redis', 'cassandra', 'dynamodb',
  'sqlite', 'oracle', 'elasticsearch', 'firebase', 'supabase', 'prisma',
  // Cloud & DevOps
  'aws', 'amazon web services', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes',
  'terraform', 'git', 'github', 'gitlab', 'ci/cd', 'jenkins', 'ansible', 'linux',
  'nginx', 'serverless',
  // Data Science & AI
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy',
  'scikit-learn', 'scipy', 'apache spark', 'spark', 'kafka', 'tableau', 'power bi',
  'data analysis', 'data modeling', 'nlp', 'computer vision',
  // Methodologies & Tools
  'agile', 'scrum', 'jira', 'confluence', 'figma', 'postman', 'jest', 'cypress', 'selenium'
];

/**
 * Extracts text from a PDF ArrayBuffer in the browser using pdfjs-dist.
 */
async function extractPdfTextClient(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise;
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      let lastY: number | null = null;
      let pageBuffer = '';

      for (const item of textContent.items as any[]) {
        if (!item || typeof item.str !== 'string') continue;
        const currentY = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 4) {
          pageBuffer += '\n';
        } else if (pageBuffer.length > 0 && !pageBuffer.endsWith(' ') && !pageBuffer.endsWith('\n')) {
          pageBuffer += ' ';
        }
        pageBuffer += item.str;
        if (item.hasEOL) {
          pageBuffer += '\n';
        }
        if (currentY !== null) {
          lastY = currentY;
        }
      }

      if (pageBuffer.trim()) {
        pageTexts.push(pageBuffer.trim());
      }
    }

    return sanitizeString(pageTexts.join('\n\n'));
  } catch (err) {
    console.warn('Client pdfjs-dist extraction failed:', err);
    return '';
  }
}

/**
 * Extracts text from a DOCX ZIP archive in the browser using JSZip.
 */
async function extractDocxTextClient(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const targetFiles = Object.keys(zip.files)
      .filter((name) => /^word\/(header\d*|document|footer\d*)\.xml$/i.test(name))
      .sort((a, b) => {
        const order = (n: string) => (n.includes('header') ? 0 : n.includes('document') ? 1 : 2);
        return order(a) - order(b);
      });

    const chunks: string[] = [];
    for (const fname of targetFiles) {
      const xml = await zip.files[fname].async('string');
      const text = xml
        .replace(/<w:tab\b[^>]*\/?>/gi, ' ')
        .replace(/<w:br\b[^>]*\/?>/gi, '\n')
        .replace(/<\/w:p>/gi, '\n')
        .replace(/<\/w:tr>/gi, '\n')
        .replace(/<\/w:tc>/gi, ' | ')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
      if (text.trim()) chunks.push(text.trim());
    }

    return sanitizeString(chunks.join('\n'));
  } catch (err) {
    console.warn('Client DOCX extraction failed:', err);
    return '';
  }
}

/**
 * Extracts printable, normalized raw text from an uploaded file (.txt, .pdf, .docx).
 */
export async function extractRawTextFromFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const mime = (file.type || '').toLowerCase();

  // 1. Plain text / Markdown / CSV / RTF file
  if (ext === 'txt' || ext === 'md' || ext === 'csv' || ext === 'rtf' || mime.startsWith('text/')) {
    try {
      const text = await file.text();
      return sanitizeString(text);
    } catch (e) {
      console.warn('Error reading text file:', e);
      return '';
    }
  }

  // 2. DOCX (ZIP archive)
  if (ext === 'docx' || mime.includes('wordprocessingml')) {
    try {
      const buffer = await file.arrayBuffer();
      return await extractDocxTextClient(buffer);
    } catch (err) {
      console.warn('DOCX read error:', err);
      return '';
    }
  }

  // 3. PDF
  if (ext === 'pdf' || mime.includes('pdf')) {
    try {
      const buffer = await file.arrayBuffer();
      return await extractPdfTextClient(buffer);
    } catch (err) {
      console.warn('PDF read error:', err);
      return '';
    }
  }

  return '';
}

/**
 * Fallback deterministic parser for offline or fallback situations.
 * Extracts candidate information directly from normalized text.
 */
export function parseResumeLocally(rawText: string, fileName: string, fileSizeStr: string): ParsedResumeResult {
  const clean = sanitizeString(rawText);
  const result: ParsedResumeResult = {
    fileName,
    fileSize: fileSizeStr,
    rawText: clean,
    name: NOT_PRESENT_FALLBACK,
    education: NOT_PRESENT_FALLBACK,
    field: NOT_PRESENT_FALLBACK,
    cgpa: NOT_PRESENT_FALLBACK,
    graduationYear: NOT_PRESENT_FALLBACK,
    location: NOT_PRESENT_FALLBACK,
    skills: [],
    skillsText: '',
    projects: [],
    projectsText: '',
    certifications: [],
    certificationsText: '',
    experienceTier: 'Entry / Freshman'
  };

  if (!clean || clean.length < 15) {
    return result;
  }

  const lines = clean.split(/[\r\n]+/).map((l) => sanitizeString(l)).filter((l) => l.length > 0);
  const normalizedText = clean.toLowerCase();

  // 1. EXTRACT CANDIDATE NAME (Title Case, ALL CAPS, or labeled)
  const nameLabelMatch = clean.match(/(?:Name|Full Name|Candidate Name)\s*[:\-]\s*([^\r\n,;:|]{2,50})/i);
  if (nameLabelMatch && nameLabelMatch[1]) {
    const candidateName = sanitizeString(nameLabelMatch[1]);
    if (!/resume|curriculum|vitae|page|phone|email|obj|endobj|project|academic/i.test(candidateName)) {
      result.name = candidateName;
    }
  } else {
    for (let i = 0; i < Math.min(lines.length, 8); i++) {
      const rawLine = lines[i].split(/[|]|\s+-\s+/)[0].trim();
      if (
        /^(?:[A-Z][a-zA-Z.'-]+|[A-Z]{2,})(?:\s+(?:[A-Z][a-zA-Z.'-]*|[A-Z]{1,}\.?)){0,3}$/.test(rawLine) &&
        rawLine.length >= 2 &&
        rawLine.length <= 45 &&
        !/^(?:resume|curriculum|vitae|profile|summary|objective|education|experience|skills|projects|certifications|contact|portfolio|github|linkedin|email|phone|mobile|address|page|engineer|developer|software|student|fresher|analyst|architect|intern)$/i.test(rawLine) &&
        !/resume|curriculum|vitae|http|www\.|@|\d/i.test(rawLine)
      ) {
        result.name = rawLine;
        break;
      }
    }
  }

  // 2. EXTRACT DEGREE & EDUCATION (Strict Academic Degree Matching)
  const degreePatterns = [
    /(?:^|[\s(|•·\-:])((?:Bachelor(?:\s+of\s+[A-Za-z\s.&]+)?|Master(?:\s+of\s+[A-Za-z\s.&]+)?|B\.?\s?Tech\.?|B\.?\s?E\.?|M\.?\s?Tech\.?|M\.?\s?E\.?|B\.?\s?Sc\.?|M\.?\s?Sc\.?|B\.?\s?C\.?\s?A\.?|M\.?\s?C\.?\s?A\.?|B\.?\s?B\.?\s?A\.?|M\.?\s?B\.?\s?A\.?|B\.?\s?Com\.?|M\.?\s?Com\.?|Ph\.?\s?D\.?|B\.S\.|M\.S\.|Diploma|Associate\s+Degree)(?=$|[\s,;:|•·()[\]\-/])(?:(?:\s+(?:in|of)\s+|\s+)[A-Za-z0-9&+\s-]{2,55}?)?)(?=\s*(?:[,;|•·()[\]]|\s-\s|CGPA|GPA|Percentage|20[12][0-9]|Skills|Projects|Experience|Email|Phone|Graduation|Location|\.\s|\r?\n|$))/i,
    /(?:Degree|Qualification)\s*[:\-]\s*([^\r\n,;|]{3,55})/i
  ];
  for (const pat of degreePatterns) {
    const m = clean.match(pat);
    if (m && m[1]) {
      const validated = validateDegree(m[1]);
      if (validated !== NOT_PRESENT_FALLBACK) {
        result.education = validated;
        break;
      }
    }
  }
  if (!result.education || validateDegree(result.education) === NOT_PRESENT_FALLBACK) {
    result.education = NOT_PRESENT_FALLBACK;
  }

  // 3. EXTRACT SPECIALIZATION / FIELD
  const fieldPatterns = [
    /(?:in|specialization|major|branch|stream|field\s*of\s*study)\s*[:\-]?\s*(Computer Science(?:\s*(?:&|and)\s*Engineering)?|Information Technology|Information Science(?:\s*(?:&|and)\s*Engineering)?|Software Engineering|Data Science|Artificial Intelligence(?:\s*(?:&|and)\s*Machine Learning)?|Machine Learning|Electrical(?:\s*(?:&|and)\s*Electronics)? Engineering|Electronics(?:\s*(?:&|and)\s*Communication)?(?: Engineering)?|Mechanical Engineering|Civil Engineering|Cybersecurity|Cloud Computing|CSE|ECE|AIML)/i,
    /\b(Computer Science(?:\s*(?:&|and)\s*Engineering)?|Information Technology|Information Science|Software Engineering|Data Science|Artificial Intelligence|Machine Learning|Electrical Engineering|Electronics(?:\s*(?:&|and)\s*Communication)?|Mechanical Engineering|Civil Engineering)\b/i
  ];
  for (const pat of fieldPatterns) {
    const m = clean.match(pat);
    if (m && m[1]) {
      result.field = sanitizeString(m[1]);
      break;
    }
  }

  // 4. EXTRACT CGPA / GPA
  const cgpaMatch =
    clean.match(/(?:CGPA|GPA|Percentage|Aggregate|Marks)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?(?:\s*\/\s*(?:10(?:\.0)?|4(?:\.0)?|100))?%?)/i) ||
    clean.match(/\b([0-9]\.[0-9]{1,2})\s*(?:\/|\s*out of\s*)(?:10(?:\.0)?|4(?:\.0)?)\b/i);
  if (cgpaMatch && cgpaMatch[1]) {
    result.cgpa = sanitizeString(cgpaMatch[1]);
  }

  // 5. EXTRACT GRADUATION YEAR
  const currentYear = new Date().getFullYear().toString();
  const presentGradMatch =
    clean.match(/(?:Graduation Year|Class of|Batch of|Year of Passing|Passing Year|Expected Graduation)\s*[:\-]?\s*(?:[^\n,;]{0,20}\b(?:present|presemt|current|currently|pursuing|ongoing|till\s*date|now)\b)/i) ||
    clean.match(/(?:b\.?\s?tech|b\.?\s?e\.?|bachelor|master|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|bca|mca|diploma)[^\n]{0,80}\b(?:20[12][0-9]\s*[-–]\s*(?:present|presemt|current|ongoing|till\s*date|now))\b/i) ||
    clean.match(/\b(?:20[12][0-9]\s*[-–]\s*(?:present|presemt|current|ongoing|till\s*date|now))\b/i);

  if (presentGradMatch) {
    result.graduationYear = currentYear;
  } else {
    const gradMatch =
      clean.match(/(?:Graduation Year|Class of|Batch of|Year of Passing|Passing Year|Expected)\s*[:\-]?\s*(20[12][0-9])/i) ||
      clean.match(/\b(20[12][0-9])\s*(?:Batch|Graduation|Passout)\b/i) ||
      clean.match(/(?:b\.?\s?tech|b\.?\s?e\.?|bachelor|master|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|bca|mca)[^\n]{0,100}\b(20[12][0-9])\b/i);
    if (gradMatch && gradMatch[1]) {
      result.graduationYear = sanitizeString(gradMatch[1]);
    }
  }
  result.graduationYear = validateGradYear(result.graduationYear);

  // 6. EXTRACT LOCATION
  const locationMatch =
    clean.match(/\b(Bengaluru|Bangalore|Hyderabad|Pune|Mumbai|Delhi|New Delhi|Noida|Gurugram|Gurgaon|Chennai|Kolkata|Ahmedabad|Jaipur|Kochi|Trivandrum|Thiruvananthapuram|Chandigarh|Coimbatore|Indore|Mysuru|Mysore|Visakhapatnam|Bhubaneswar|Nagpur|Lucknow|Surat|Vadodara|Vellore|Manipal|Pilani|San Francisco|San Jose|New York|Seattle|Austin|Boston|Chicago|Los Angeles|London|Toronto|Singapore|Dubai|Berlin)\b/i) ||
    clean.match(/(?:Location|Address|City|Based in)\s*[:\-]\s*([A-Za-z\s,]{3,45})/i) ||
    clean.match(/\b([A-Z][a-zA-Z\s]{2,25},\s*(?:India|USA|UK|Canada|CA|TX|NY|WA|MA|Karnataka|Maharashtra|Tamil Nadu|Telangana|Delhi|Kerala|Gujarat|Rajasthan|West Bengal|Punjab))\b/);
  if (locationMatch && locationMatch[1]) {
    result.location = sanitizeString(locationMatch[1]);
  }

  // 7. EXTRACT TECHNICAL SKILLS
  const matchedSkills = new Set<string>();
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|[^a-zA-Z0-9+#.-])${escaped}(?:$|[^a-zA-Z0-9+#.-])`, 'i');
    if (regex.test(normalizedText)) {
      matchedSkills.add(skill);
    }
  }
  if (/\b(?:C\s+programming|C\s+language)\b/i.test(clean)) {
    matchedSkills.add('c');
  }
  result.skills = Array.from(matchedSkills);
  result.skillsText = result.skills.join(', ');

  // 8. EXTRACT PROJECTS
  const projectSectionMatch = clean.match(/(?:^|\n)\s*(?:ACADEMIC\s+|KEY\s+|PERSONAL\s+|TECHNICAL\s+|SELECTED\s+)?PROJECTS\s*(?:[:\-]|(?=\r?\n))[\s\S]*?(?=(?:\n\s*(?:WORK EXPERIENCE|EXPERIENCE|EDUCATION|CERTIFICATIONS|LICENSES|SKILLS|TECHNICAL SKILLS|ACHIEVEMENTS|INTERESTS|DECLARATION)\b|$))/i);
  if (projectSectionMatch) {
    const projText = projectSectionMatch[0];
    const projLines = projText
      .split(/[\r\n]+/)
      .map((l) => sanitizeString(
        l.replace(/^(?:PROJECTS|ACADEMIC PROJECTS|KEY PROJECTS|PERSONAL PROJECTS|TECHNICAL PROJECTS|SELECTED PROJECTS)\s*[:\-]?\s*/i, '')
         .replace(/^[-•*#\d.)]+\s*/, '')
      ))
      .filter((l) => l.length > 8);

    if (projLines.length > 0) {
      result.projects = projLines.slice(0, 6);
      result.projectsText = result.projects.join('\n');
    }
  }

  // 9. EXTRACT CERTIFICATIONS
  const certSectionMatch = clean.match(/(?:^|\n)\s*(?:CERTIFICATIONS|LICENSES|ACCREDITATIONS|CERTIFICATES|COURSES)\s*(?:[:\-]|(?=\r?\n))[\s\S]*?(?=(?:\n\s*(?:PROJECTS|ACADEMIC PROJECTS|KEY PROJECTS|WORK EXPERIENCE|EXPERIENCE|EDUCATION|SKILLS|TECHNICAL SKILLS|ACHIEVEMENTS|INTERESTS|DECLARATION)\b|$))/i);
  if (certSectionMatch) {
    const certText = certSectionMatch[0];
    const certLines = certText
      .split(/[\r\n]+/)
      .map((l) => sanitizeString(
        l.replace(/^(?:CERTIFICATIONS|LICENSES|ACCREDITATIONS|CERTIFICATES|COURSES)\s*[:\-]?\s*/i, '')
         .replace(/^[-•*#\d.)]+\s*/, '')
      ))
      .filter((l) => l.length > 6);

    if (certLines.length > 0) {
      result.certifications = certLines.slice(0, 6);
      result.certificationsText = result.certifications.join('\n');
    }
  }

  // 10. EXPERIENCE TIER
  const expYearsMatch = clean.match(/\b([0-9]+)\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:work\s*)?experience\b/i);
  if (expYearsMatch && expYearsMatch[1]) {
    const yrs = parseInt(expYearsMatch[1], 10);
    if (yrs >= 2) {
      result.experienceTier = 'Experienced';
    } else if (yrs >= 1) {
      result.experienceTier = 'Intermediate';
    } else {
      result.experienceTier = 'Entry / Freshman';
    }
  } else if (/\b(senior|lead|principal|staff engineer|architect)\b/i.test(normalizedText)) {
    result.experienceTier = 'Experienced';
  } else if (/\b(intern|internship|junior|associate|intermediate|software developer|full stack developer)\b/i.test(normalizedText)) {
    result.experienceTier = 'Intermediate';
  } else {
    result.experienceTier = 'Entry / Freshman';
  }

  return result;
}

/**
 * Main resume parsing pipeline:
 * 1. Extracts clean text client-side from PDF (pdfjs-dist), DOCX (JSZip), or TXT.
 * 2. Sends both the original file AND extracted text to /api/gemini/parse-resume.
 * 3. Safely guards against non-JSON (HTML) responses without throwing raw JSON syntax errors.
 * 4. Seamlessly falls back to deterministic client-side extraction if the backend is unavailable.
 */
export async function parseResumeDocument(file: File): Promise<ParsedResumeResult> {
  const fileSizeStr = (file.size / 1024).toFixed(1) + ' KB';
  const rawClientText = await extractRawTextFromFile(file);

  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileName', file.name);
    formData.append('fileSize', String(file.size));
    formData.append(
      'mimeType',
      file.type ||
        (file.name.toLowerCase().endsWith('.pdf')
          ? 'application/pdf'
          : file.name.toLowerCase().endsWith('.docx')
          ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          : 'text/plain')
    );
    if (rawClientText) {
      formData.append('rawText', rawClientText);
    }

    const response = await fetch('/api/gemini/parse-resume', {
      method: 'POST',
      body: formData
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const responseText = await response.text();

    let parsedResponse: any = null;
    if (contentType.includes('application/json') || responseText.trim().startsWith('{')) {
      try {
        parsedResponse = JSON.parse(responseText);
      } catch {
        parsedResponse = null;
      }
    }

    if (response.ok && parsedResponse && parsedResponse.success && parsedResponse.data) {
      const data: GeminiResumeJsonSchema = parsedResponse.data;
      const verifiedRawText = sanitizeString(parsedResponse.rawText || '') || rawClientText;

      const rawName = sanitizeString(data.candidateName || data.fullName);
      const sanitizedName = rawName && !rawName.toLowerCase().includes('not present') ? rawName : NOT_PRESENT_FALLBACK;

      const rawDegree = sanitizeString(data.identifiedDegree || data.degree);
      const sanitizedDegree = validateDegree(rawDegree);

      const rawMajor = sanitizeString(data.majorSpecialization || data.major);
      const sanitizedMajor = rawMajor && !rawMajor.toLowerCase().includes('not present') ? rawMajor : NOT_PRESENT_FALLBACK;

      const rawGpa = sanitizeString(data.cumulativeGpa || data.gpa);
      const sanitizedGpa = rawGpa && !rawGpa.toLowerCase().includes('not present') ? rawGpa : NOT_PRESENT_FALLBACK;

      const rawGradYear = sanitizeString(data.graduationYear);
      const sanitizedGradYear = validateGradYear(rawGradYear);

      const rawLocation = sanitizeString(data.locationBase || data.location);
      const sanitizedLocation = rawLocation && !rawLocation.toLowerCase().includes('not present') ? rawLocation : NOT_PRESENT_FALLBACK;

      const rawSkills = Array.isArray(data.extractedSkills)
        ? data.extractedSkills
        : Array.isArray(data.skills)
        ? data.skills
        : [];
      const sanitizedSkills = rawSkills
        .map((s) => sanitizeString(s))
        .filter((s) => s.length > 0 && s.toLowerCase() !== 'amy' && !s.toLowerCase().includes('not present'));

      const rawProjects = Array.isArray(data.identifiedProjects)
        ? data.identifiedProjects
        : Array.isArray(data.projects)
        ? data.projects
        : [];
      const sanitizedProjects = rawProjects
        .map((p) => sanitizeString(p))
        .filter((p) => p.length > 0 && !p.toLowerCase().includes('not present'));

      const rawCerts = Array.isArray(data.certifications) ? data.certifications : [];
      const sanitizedCerts = rawCerts
        .map((c) => sanitizeString(c))
        .filter((c) => c.length > 0 && !c.toLowerCase().includes('not present'));

      const localFallback = parseResumeLocally(verifiedRawText, file.name, fileSizeStr);

      const seenSkills = new Set<string>();
      const finalSkills: string[] = [];
      for (const s of [...sanitizedSkills, ...localFallback.skills]) {
        const key = s.toLowerCase().trim();
        if (key && !seenSkills.has(key)) {
          seenSkills.add(key);
          finalSkills.push(key);
        }
      }
      const finalProjects = sanitizedProjects.length > 0 ? sanitizedProjects : localFallback.projects;
      const finalCerts = sanitizedCerts.length > 0 ? sanitizedCerts : localFallback.certifications;

      return {
        fileName: file.name,
        fileSize: fileSizeStr,
        rawText: verifiedRawText,
        name: sanitizedName !== NOT_PRESENT_FALLBACK ? sanitizedName : localFallback.name,
        education:
          sanitizedDegree !== NOT_PRESENT_FALLBACK
            ? sanitizedDegree
            : validateDegree(localFallback.education) !== NOT_PRESENT_FALLBACK
            ? validateDegree(localFallback.education)
            : NOT_PRESENT_FALLBACK,
        field: sanitizedMajor !== NOT_PRESENT_FALLBACK ? sanitizedMajor : localFallback.field,
        cgpa: sanitizedGpa !== NOT_PRESENT_FALLBACK ? sanitizedGpa : localFallback.cgpa,
        graduationYear: sanitizedGradYear !== NOT_PRESENT_FALLBACK ? sanitizedGradYear : localFallback.graduationYear,
        location: sanitizedLocation !== NOT_PRESENT_FALLBACK ? sanitizedLocation : localFallback.location,
        skills: finalSkills,
        skillsText: finalSkills.join(', '),
        projects: finalProjects,
        projectsText: finalProjects.join('\n'),
        certifications: finalCerts,
        certificationsText: finalCerts.join('\n'),
        experienceTier: data.experienceTier || localFallback.experienceTier
      };
    }

    // If backend returned an explicit JSON error AND client couldn't extract text either, throw the clean backend message
    if (!rawClientText || rawClientText.length < 20) {
      if (parsedResponse?.error) {
        throw new Error(parsedResponse.error);
      }
    }
  } catch (apiErr: any) {
    console.warn('Backend resume parse fallback triggered:', apiErr?.message || apiErr);
    if (!rawClientText || rawClientText.length < 20) {
      throw new Error(
        apiErr?.message && !String(apiErr.message).toLowerCase().includes('<!doctype')
          ? apiErr.message
          : 'Could not extract readable text from this document. Please upload a text-selectable PDF, DOCX, or TXT file.'
      );
    }
  }

  // Fallback to deterministic local extraction using client-extracted PDF/DOCX/TXT text
  if (rawClientText && rawClientText.length >= 20) {
    return parseResumeLocally(rawClientText, file.name, fileSizeStr);
  }

  throw new Error('Could not read text from this document. Please upload a text-selectable PDF, DOCX, or TXT file.');
}
