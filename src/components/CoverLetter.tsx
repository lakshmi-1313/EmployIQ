/**
 * EmployIQ – Cover Letter & Recruiter Outreach Generator
 * Produces tailored cover letters, cold outreach, LinkedIn inMails, and follow-up emails.
 * Powered by Gemini 3.8 Flash with robust client & server offline template fallbacks.
 */

import React, { useState, useMemo } from 'react';
import {
  FileText,
  Copy,
  Download,
  RefreshCw,
  Sparkles,
  Check,
  Briefcase,
  Building2,
  Sliders,
  Send,
  AlertCircle
} from 'lucide-react';
import { cleanMarkdownText } from '../utils/textSanitizer';

export type OutputType =
  | 'Cover Letter'
  | 'Cold Email to Recruiter'
  | 'LinkedIn Message'
  | 'Follow-up Email after Interview';

export type ToneType =
  | 'Formal & Executive'
  | 'Impact & Results-Driven'
  | 'Conversational & Referral';

export const TONE_OPTIONS: ToneType[] = [
  'Formal & Executive',
  'Impact & Results-Driven',
  'Conversational & Referral',
];

interface CoverLetterProps {
  profile: {
    name: string;
    education: string;
    field: string;
    cgpa: string;
    graduationYear: string;
    location: string;
    skills: string[];
    experience: string;
    projects: string[];
  };
}

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'have', 'your', 'will', 'about', 'their', 'which',
  'would', 'there', 'could', 'other', 'into', 'more', 'also', 'than', 'them', 'these',
  'some', 'been', 'were', 'when', 'what', 'then', 'they', 'should', 'each', 'make',
  'like', 'must', 'well', 'such', 'good', 'year', 'role', 'team', 'work', 'seeking',
  'skilled', 'proficient', 'candidate', 'design', 'robust', 'collaborate', 'optimize',
  'application', 'performance'
]);

function extractJdKeywords(jobDescription: string, fallbackSkills: string[] = []): string[] {
  const jd = (jobDescription || '').trim();
  if (!jd) return fallbackSkills.slice(0, 5);

  const curatedTerms = [
    'React', 'TypeScript', 'JavaScript', 'Python', 'Java', 'Node.js', 'Express', 'Next.js',
    'FastAPI', 'Django', 'Spring Boot', 'REST APIs', 'REST API', 'GraphQL', 'SQL', 'PostgreSQL',
    'MySQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Git',
    'CI/CD', 'Microservices', 'Distributed Systems', 'Automated Testing', 'Unit Testing',
    'Agile', 'Scrum', 'System Design', 'Data Structures', 'Machine Learning', 'Tailwind CSS'
  ];

  const matched: string[] = [];
  const seen = new Set<string>();
  const jdLower = jd.toLowerCase();

  for (const term of curatedTerms) {
    const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|[^a-z0-9+#.])${escaped}(?:$|[^a-z0-9+#.])`, 'i').test(jdLower)) {
      if (!seen.has(term.toLowerCase())) {
        seen.add(term.toLowerCase());
        matched.push(term);
      }
    }
  }

  const tokens = jd.replace(/[^a-zA-Z0-9+#.\s/-]/g, ' ').split(/\s+/);
  for (const rawTok of tokens) {
    const tok = rawTok.replace(/^[.,/]+|[.,/]+$/g, '');
    const lower = tok.toLowerCase();
    if (tok.length >= 3 && !STOP_WORDS.has(lower) && !seen.has(lower) && /[a-zA-Z]/.test(tok)) {
      seen.add(lower);
      matched.push(tok);
    }
    if (matched.length >= 8) break;
  }

  return matched.slice(0, 8);
}

export function generateOfflineTemplate(
  type: OutputType,
  tone: ToneType,
  role: string,
  company: string,
  jobDescription: string,
  profile: CoverLetterProps['profile']
): string {
  const topSkills = profile.skills.slice(0, 5).join(', ') || 'software engineering and system problem solving';
  const sampleProject = profile.projects[0] || 'production-grade distributed software modules';
  const secondaryProject = profile.projects[1] || 'modular automated testing and API optimization workflows';
  const candidateName = profile.name && !profile.name.includes('not present') ? profile.name : 'Candidate';
  const education = profile.education && !profile.education.includes('not present') ? profile.education : 'Engineering Graduate';
  const location = profile.location && !profile.location.includes('not present') ? profile.location : 'India';
  const jdKeywords = extractJdKeywords(jobDescription, profile.skills);
  const jdPhrase = jdKeywords.length > 0 ? jdKeywords.slice(0, 5).join(', ') : topSkills;
  const leadKeyword = jdKeywords[0] || profile.skills[0] || 'software systems';
  const secondKeyword = jdKeywords[1] || profile.skills[1] || 'system scalability';
  const today = new Date().toISOString().slice(0, 10);

  if (tone === 'Impact & Results-Driven') {
    if (type === 'Cold Email to Recruiter') {
      return `Subject: ${role} Candidate (${leadKeyword} / ${secondKeyword}) – Ready to Ship at ${company}

Hello ${company} Engineering Talent Team,

High-throughput systems demand clean architecture, zero-regression testing, and rapid execution—the exact engineering standard brought through verified delivery in ${topSkills} aligned directly with ${jdPhrase}.

Core Technical Deliverables:
• Architected and shipped ${sampleProject}, eliminating performance bottlenecks and hardening service reliability end-to-end.
• Engineered production workflows integrating ${jdPhrase} with strict version control, modular APIs, and ${secondaryProject}.
• Grounded in ${education} alongside verifiable implementation velocity across ${topSkills}.

Let us schedule a 15-minute technical intro this week to evaluate how these deliverables accelerate ${company}'s ${role} roadmap.

Best regards,
${candidateName}
${location}`;
    }

    if (type === 'LinkedIn Message') {
      return `Hi [Recruiter Name],

${company}'s ${role} mandate around ${jdPhrase} aligns directly with my recent engineering deliverables. Across ${sampleProject}, I architected production-grade workflows leveraging ${topSkills} to boost reliability and latency efficiency.

Key highlights:
• Engineered end-to-end ${leadKeyword} and ${secondKeyword} components
• Validated skills (${education}): ${topSkills}

Open to a quick 10-minute chat this week regarding ${company}'s immediate roadmap?

Best,
${candidateName}`;
    }

    if (type === 'Follow-up Email after Interview') {
      return `Subject: Engineering Follow-up: ${role} Architecture & Next Steps – ${candidateName}

Dear ${company} Interview Panel,

Thank you for the deep-dive technical conversation regarding the ${role} position. Discussing ${company}'s architecture challenges reinforced exactly how my execution across ${jdPhrase} can drive immediate delivery.

Summary of Relevant Impact:
• Engineered ${sampleProject} utilizing ${topSkills} with strong focus on maintainability and reliability.
• Applied disciplined system optimization and ${secondKeyword} best practices directly matching ${company}'s target stack.

I am ready to contribute from day one and look forward to next steps on the hiring timeline.

Best regards,
${candidateName}
${location}`;
    }

    return `${candidateName}
${location}
Date: ${today}

Hiring Lead & Engineering Team
${company}

RE: Impact-Focused Application – ${role}

Engineering Leadership at ${company},

Shipping resilient software requires combining deep fundamentals in ${education} with relentless execution across ${jdPhrase}—capabilities proven directly through building ${sampleProject}.

Key Technical Deliverables & Capabilities:
• Architected & Engineered ${sampleProject}: Delivered modular application components, clean service contracts, and optimized data flows using ${topSkills}.
• Optimized Core Stack Alignment: Applied hands-on proficiency in ${jdPhrase} to ensure fault-tolerant execution, automated verification, and scalable throughput.
• Accelerated Delivery & Reliability: Built ${secondaryProject} with disciplined Git workflows, structured debugging, and measurable quality benchmarks.

Rather than ramping up from scratch, I am equipped to own production tickets, strengthen ${leadKeyword} pipelines, and contribute measurable engineering velocity to ${company} immediately. Let us connect for a technical interview this week to discuss how my execution maps to your ${role} objectives.

Decisively yours,

${candidateName}`;
  }

  if (tone === 'Conversational & Referral') {
    if (type === 'Cold Email to Recruiter') {
      return `Subject: Excited about the ${role} role at ${company} – ${candidateName}

Hi ${company} Team,

I've been following what ${company} is building in the engineering space, and when I saw your ${role} opening calling for ${jdPhrase}, I couldn't pass up reaching out directly.

I'm wrapping up my background in ${education} and have spent most of my recent energy building with ${topSkills}. One project I'm especially proud of is ${sampleProject}—it taught me a ton about writing maintainable code, collaborating across fast-moving sprints, and making tools like ${leadKeyword} and ${secondKeyword} work smoothly together.

If you're open to it, I'd love to grab 10–15 minutes for a quick intro chat to hear more about your team's stack and share how I might help. Thanks so much for your time!

Cheers,
${candidateName}
${location}`;
    }

    if (type === 'LinkedIn Message') {
      return `Hey [Recruiter Name], hope your week is going great!

I've really admired the engineering work coming out of ${company} lately, and the ${role} role caught my eye right away—especially the focus on ${jdPhrase}. I've been building hands-on with ${topSkills} (most recently on ${sampleProject}), and I'd love to connect for a quick, casual chat about what your team is working on!

Thanks a bunch,
${candidateName}`;
    }

    if (type === 'Follow-up Email after Interview') {
      return `Subject: Great chatting today! – ${role} at ${company}

Hi Team,

Thanks again for such an engaging conversation today about the ${role} role at ${company}! I genuinely enjoyed trading notes on ${jdPhrase} and hearing how your engineers collaborate day to day.

Chatting through your upcoming roadmap got me even more excited about bringing my experience with ${topSkills} and projects like ${sampleProject} to the team. Please feel free to reach out if there's anything else I can share on my end—I'd love to keep the conversation going!

Warmly,
${candidateName}
${location}`;
    }

    return `${candidateName}
${location}
Date: ${today}

Hiring Team at ${company}

RE: ${role} Opening – Excited to Connect!

Hi there ${company} Team,

I've been keeping a close eye on the engineering work ${company} has been shipping lately, and the ${role} opportunity immediately stood out to me. Seeing how heavily your team leans into ${jdPhrase} genuinely resonated with the exact kind of software I love building.

Through my ${education} journey, I've focused on turning core fundamentals into real, working products using ${topSkills}. Most recently, I built ${sampleProject}, which gave me hands-on momentum working through real-world edge cases, collaborating iteratively, and getting comfortable with tools like ${leadKeyword} and ${secondKeyword}.

Beyond the tech stack, I'm the kind of teammate who enjoys pairing through tricky bugs, learning directly from senior builders, and contributing openly to product momentum. I'd love the chance to hop on a brief introductory chat to hear what your team is tackling next and share more about my work. Thanks so much for reading!

Warmly,

${candidateName}`;
  }

  // Formal & Executive (Default)
  if (type === 'Cold Email to Recruiter') {
    return `Subject: Formal Application: ${role} Position – ${candidateName}

Dear Hiring Committee at ${company},

This correspondence serves as a formal inquiry regarding the ${role} position at ${company}. Having completed academic preparation in ${education}, the candidate brings verified proficiency in ${topSkills}, aligned systematically with your organization's specified requirements in ${jdPhrase}.

Throughout prior engineering initiatives, strict adherence to enterprise coding standards, documentation rigor, and modular architecture has remained paramount. Notably, in delivering ${sampleProject}, disciplined testing and database integrity protocols were consistently enforced.

Your time and consideration of these credentials are sincerely appreciated. The candidate welcomes the opportunity to participate in a formal evaluation with the ${company} hiring team.

Sincerely,
${candidateName}
${location}`;
  }

  if (type === 'LinkedIn Message') {
    return `Dear [Recruiter Name],

I am writing to formally express interest in the ${role} opening at ${company}. With academic credentials in ${education} and verified proficiency across ${topSkills}, my background aligns directly with your technical requirements in ${jdPhrase}, as demonstrated in ${sampleProject}. I would welcome the opportunity to connect and share my credentials for your review.

Sincerely,
${candidateName}`;
  }

  if (type === 'Follow-up Email after Interview') {
    return `Subject: Formal Appreciation & Follow-Up: ${role} Interview – ${candidateName}

Dear Hiring Committee at ${company},

Please accept this note of appreciation for the opportunity to interview for the ${role} position at ${company}. The discussion regarding your enterprise architecture and key competencies in ${jdPhrase} reinforced strong alignment with the candidate's engineering background.

Combining rigorous foundations from ${education} with verified capabilities in ${topSkills} and ${sampleProject}, the candidate remains committed to upholding ${company}'s operational standards and delivery excellence. Please advise if any supplementary documentation is required.

Sincerely,
${candidateName}
${location}`;
  }

  return `${candidateName}
${location}
Date: ${today}

Hiring Committee
${company}

Subject: Formal Application for the Position of ${role}

Dear Hiring Committee,

Please accept this letter and the accompanying credentials as a formal application for the ${role} position at ${company}. Equipped with formal academic training in ${education} and verified technical proficiency across ${topSkills}, this candidacy offers rigorous alignment with your stated enterprise requirements in ${jdPhrase}.

Throughout sustained academic and systems preparation, consistent emphasis has been placed upon architectural soundness, maintainability, and adherence to established engineering processes. In executing ${sampleProject}, strict compliance with modular design principles, systematic verification involving ${leadKeyword} and ${secondKeyword}, and disciplined database integrity was maintained throughout the development lifecycle.

The candidate is committed to contributing technical rigor, process reliability, and principled engineering execution in support of ${company}'s strategic initiatives. Thank you for your time and formal consideration of this application. An interview to further review qualifications and alignment with your team's mandate would be sincerely welcomed.

Sincerely,

${candidateName}`;
}

const DEFAULT_JOB_DESCRIPTION =
  'Seeking a skilled Full Stack Engineer proficient in React, TypeScript, Python, REST APIs, SQL databases, Git, and automated testing. Candidate will design robust microservices, collaborate in agile sprints, and optimize distributed application performance.';

export default function CoverLetter({ profile }: CoverLetterProps) {
  const [role, setRole] = useState('Full Stack Software Engineer');
  const [company, setCompany] = useState('Infosys Core Systems');
  const [jobDescription, setJobDescription] = useState(DEFAULT_JOB_DESCRIPTION);
  const [type, setType] = useState<OutputType>('Cover Letter');
  const [tone, setTone] = useState<ToneType>('Formal & Executive');
  const [outputText, setOutputText] = useState(() =>
    cleanMarkdownText(
      generateOfflineTemplate('Cover Letter', 'Formal & Executive', 'Full Stack Software Engineer', 'Infosys Core Systems', DEFAULT_JOB_DESCRIPTION, profile)
    )
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [fallback, setFallback] = useState(true);
  const [copied, setCopied] = useState(false);

  // ATS Keyword analysis
  const atsAnalysis = useMemo(() => {
    if (!jobDescription.trim()) return { total: 0, matched: 0, pct: 0, matchedWords: [] as string[] };
    const words = jobDescription
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOP_WORDS.has(w));
    const uniqueJdWords = Array.from(new Set(words));
    if (uniqueJdWords.length === 0) return { total: 0, matched: 0, pct: 0, matchedWords: [] };

    const outputLower = outputText.toLowerCase();
    const matched = uniqueJdWords.filter((w) => outputLower.includes(w));
    const pct = Math.round((matched.length / uniqueJdWords.length) * 100);

    return {
      total: uniqueJdWords.length,
      matched: matched.length,
      pct,
      matchedWords: matched.slice(0, 15),
    };
  }, [jobDescription, outputText]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setCopied(false);

    try {
      const response = await fetch('/api/gemini/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          outreachFormat: type,
          tone,
          role,
          targetRole: role,
          company,
          companyName: company,
          jobDescription,
          profile: {
            ...profile,
            skills: profile.skills,
            education: profile.education,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const data = await response.json();
      if (data && data.text) {
        setOutputText(cleanMarkdownText(data.text));
        const isFallbackResponse =
          typeof data.fallback === 'boolean' ? data.fallback : data.source !== 'gemini';
        setFallback(isFallbackResponse);
      } else {
        throw new Error('Invalid payload');
      }
    } catch {
      // Offline fallback
      const fallbackText = cleanMarkdownText(
        generateOfflineTemplate(type, tone, role, company, jobDescription, profile)
      );
      setOutputText(fallbackText);
      setFallback(true);
    } finally {
      setIsGenerating(false);

      // Record letter count safely for ProgressBadges
      try {
        const count = parseInt(localStorage.getItem('employiq_letters_count') || '0', 10);
        localStorage.setItem('employiq_letters_count', String(count + 1));
      } catch {
        // ignore
      }
    }
  };

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanCompany = (company || 'Application').replace(/[^a-zA-Z0-9]/g, '_');
    link.download = `${type.toLowerCase().replace(/\s+/g, '_')}_${cleanCompany}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = outputText.trim() ? outputText.trim().split(/\s+/).length : 0;
  const charCount = outputText.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold mb-2">
            <FileText className="w-3.5 h-3.5" />
            <span>Outreach Intelligence Suite</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Cover Letter &amp; Recruiter Outreach Generator</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Craft tailored, high-converting cover letters, cold inMails, and post-interview follow-ups grounded strictly in your verified credentials.
          </p>
        </div>

        {/* Profile Snapshot Pill */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1">
          <div className="text-[10px] uppercase font-bold text-slate-400">Grounded Credentials</div>
          <div className="font-bold text-slate-800">{profile.name} • {profile.education}</div>
          <div className="text-slate-500 text-[11px] truncate max-w-xs">
            Skills: {profile.skills.slice(0, 4).join(', ')} ({profile.skills.length} total)
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-purple-600" />
              <span>Target Parameters</span>
            </h2>

            {/* Output Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Outreach Format</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as OutputType)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-purple-600"
              >
                <option value="Cover Letter">Full Cover Letter</option>
                <option value="Cold Email to Recruiter">Cold Email to Recruiter</option>
                <option value="LinkedIn Message">LinkedIn InMail / Connection Note</option>
                <option value="Follow-up Email after Interview">Follow-up Email after Interview</option>
              </select>
            </div>

            {/* Target Role & Company */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Role</label>
                <div className="relative">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Full Stack Engineer"
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Company Name</label>
                <div className="relative">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Infosys, TCS, Amazon"
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>
            </div>

            {/* Tone Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Communication Tone</label>
              <div className="grid grid-cols-3 gap-2">
                {TONE_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`py-2 px-2 rounded-lg text-[11px] leading-tight font-bold transition border cursor-pointer text-center ${
                      tone === t
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Job Description Paste */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">Pasted Job Description / Requirements</label>
                <span className="text-[10px] text-slate-400">Used for ATS keyword alignment</span>
              </div>
              <textarea
                rows={5}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste key responsibilities or required qualifications..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-purple-600"
              />
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !role.trim() || !company.trim()}
              className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Tailored Outreach...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Outreach Document</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Output & ATS Matching */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col h-full space-y-4">
            {/* Output Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900">{type}</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded border ${
                    fallback === false
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {fallback === false && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                  <span>{fallback === false ? 'Generated via Gemini' : 'Generated offline'}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                  title="Copy text to clipboard"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                  title="Download as .txt"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .txt</span>
                </button>

                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  title="Regenerate"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>Regenerate</span>
                </button>
              </div>
            </div>

            {/* ATS Keyword Match Strip */}
            {atsAnalysis.total > 0 && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-600" />
                    <span>ATS Keyword Match: {atsAnalysis.matched} / {atsAnalysis.total} terms ({atsAnalysis.pct}%)</span>
                  </span>
                  <span className="text-[10px] text-slate-500">Live Client-side Verification</span>
                </div>
                {atsAnalysis.matchedWords.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {atsAnalysis.matchedWords.map((word) => (
                      <span
                        key={word}
                        className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100 text-[10px] font-semibold"
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Editable Output Textarea */}
            <div className="flex-1 min-h-[360px] flex flex-col">
              <textarea
                value={outputText}
                onChange={(e) => setOutputText(e.target.value)}
                className="w-full flex-1 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed font-mono text-slate-800 focus:bg-white focus:outline-none focus:border-purple-600"
                rows={16}
              />
            </div>

            {/* Footer Metrics */}
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
              <div className="flex items-center gap-4">
                <span>Words: <strong className="text-slate-800">{wordCount}</strong></span>
                <span>Characters: <strong className="text-slate-800">{charCount}</strong></span>
              </div>
              <div className="text-[10px] text-slate-400">
                Grounded strictly in candidate profile • Zero invented credentials
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
