/**
 * EmployIQ – Government Schemes, Apprenticeships & Internships Directory
 * Curated directory of verified Indian skilling and employment initiatives.
 * Disclaimer: Details change often. Always confirm on the official website.
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Building2,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Search,
  Filter,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Info
} from 'lucide-react';
import { GOV_SCHEMES_DATA, GovScheme, SchemeCategory } from '../data/govSchemes';

interface GovSchemesProps {
  profile: {
    name: string;
    field: string;
    education: string;
    skills: string[];
  };
  onNavigateTab?: (tab: string) => void;
}

const STORAGE_SAVED_KEY = 'employiq_schemes_saved';

export default function GovSchemes({ profile }: GovSchemesProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDomain, setSelectedDomain] = useState<string>('All');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // AI Recommendation State
  const [isAiConsulting, setIsAiConsulting] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
    } catch (err) {
      console.warn('Could not save bookmark state:', err);
    }
  }, [savedIds]);

  const toggleSaveScheme = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Profile-based match score for ranking
  const getSchemeMatchScore = (scheme: GovScheme): number => {
    let score = 0;
    const profileField = (profile.field || '').toLowerCase();
    const skillsStr = (profile.skills || []).join(' ').toLowerCase();

    if (scheme.domains.includes('all')) score += 1;
    if (
      (profileField.includes('computer') || profileField.includes('it') || skillsStr.includes('code') || skillsStr.includes('python') || skillsStr.includes('react')) &&
      scheme.domains.includes('tech')
    ) {
      score += 3;
    }
    if (
      (skillsStr.includes('sql') || skillsStr.includes('data') || skillsStr.includes('analytics') || profileField.includes('data')) &&
      scheme.domains.includes('data')
    ) {
      score += 2;
    }
    if (
      (profileField.includes('eng') || profileField.includes('b.tech') || profileField.includes('polytechnic')) &&
      scheme.domains.includes('core engineering')
    ) {
      score += 2;
    }

    if (scheme.category === 'Internship') score += 1;
    return score;
  };

  // Filtered and Ranked Schemes
  const filteredSchemes = useMemo(() => {
    return GOV_SCHEMES_DATA.filter((scheme) => {
      if (showSavedOnly && !savedIds.includes(scheme.id)) return false;
      if (selectedCategory !== 'All' && scheme.category !== selectedCategory) return false;
      if (selectedDomain !== 'All' && !scheme.domains.includes(selectedDomain as any) && !scheme.domains.includes('all')) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          scheme.name.toLowerCase().includes(q) ||
          scheme.category.toLowerCase().includes(q) ||
          scheme.whoItIsFor.toLowerCase().includes(q) ||
          scheme.benefits.toLowerCase().includes(q) ||
          scheme.eligibility.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    }).sort((a, b) => getSchemeMatchScore(b) - getSchemeMatchScore(a));
  }, [searchQuery, selectedCategory, selectedDomain, showSavedOnly, savedIds, profile]);

  const handleAskAi = async () => {
    setIsAiConsulting(true);
    setAiRecommendation(null);

    const prompt = `You are the EmployIQ Government Skilling Advisor. 
Candidate Profile:
- Name: ${profile.name}
- Field / Degree: ${profile.field} (${profile.education})
- Core Skills: ${profile.skills.join(', ')}

Available Official Schemes:
${GOV_SCHEMES_DATA.map((s) => `- ${s.name} (${s.category}, Domains: ${s.domains.join(', ')}): ${s.whoItIsFor}`).join('\n')}

Analyze which top 3 schemes provide the highest strategic ROI for this candidate's career progression. Provide crisp bullet points explaining specifically why they fit. Strictly avoid emojis.`;

    try {
      const response = await fetch('/api/gemini/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          systemInstruction:
            'You are the Senior Government Skilling Advisory Engine for EmployIQ. Provide authoritative, concise, objective analysis on national skilling initiatives. Zero emojis.',
        }),
      });

      if (!response.ok) throw new Error('API request failed');
      const data = await response.json();
      setAiRecommendation(data.text || 'Recommendation generated.');
    } catch {
      // Deterministic fallback
      setAiRecommendation(
        `RECOMMENDED GOVERNMENT INITIATIVES FOR ${profile.name.toUpperCase()}

1. PM Internship Scheme (PMIS):
- Highest institutional alignment for graduates aged 21–24 seeking 12-month direct industry placement across India's top 500 corporate organizations.

2. Digital India Internship Scheme (MeitY):
- Direct exposure to Ministry of Electronics & IT technical architectures, ideal for computer science & engineering graduates with technical skills in ${profile.skills.slice(0, 3).join(', ')}.

3. FutureSkills Prime (MeitY & NASSCOM):
- Government of India subsidized certification incentives in emerging technology stacks with recognized NASSCOM Skill Badges.`
      );
    } finally {
      setIsAiConsulting(false);
    }
  };

  const categories: string[] = ['All', 'Internship', 'Apprenticeship', 'Skilling', 'Job Portal', 'Learning'];
  const domains: string[] = ['All', 'tech', 'data', 'core engineering'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>National Employment &amp; Skilling Directory</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Government Schemes, Apprenticeships &amp; Internships</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified Indian public initiatives for skill development, subsidized apprenticeships, and youth internships.
          </p>
        </div>

        {/* AI Alignment Trigger */}
        <button
          onClick={handleAskAi}
          disabled={isAiConsulting}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-xs cursor-pointer"
        >
          {isAiConsulting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing National Portals...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Ask AI Which Fits Me</span>
            </>
          )}
        </button>
      </div>

      {/* Official Mandatory Disclaimer Banner */}
      <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900 shadow-xs">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Official Portal Notice:</strong> Details change often. Always confirm on the official website. Applications, dates, and stipends are governed strictly by the respective Ministry guidelines and the official national portals.
        </div>
      </div>

      {/* AI Recommendation Output Box (If active) */}
      {aiRecommendation && (
        <div className="bg-white rounded-xl border border-purple-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span className="text-xs font-bold text-slate-900">Customized National Scheme Alignment</span>
            </div>
            <button
              onClick={() => setAiRecommendation(null)}
              className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer font-bold"
            >
              Close
            </button>
          </div>
          <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed font-sans bg-slate-50 p-4 rounded-lg border border-slate-200">
            {aiRecommendation}
          </div>
        </div>
      )}

      {/* Filter and Search Controls Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Box */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search schemes, qualifications, or benefits..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-purple-600"
            />
          </div>

          {/* Category Filter Chips */}
          <div className="md:col-span-5 flex items-center gap-1.5 overflow-x-auto py-0.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                  selectedCategory === cat
                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Saved Filter Toggle */}
          <div className="md:col-span-2 flex items-center justify-end">
            <button
              type="button"
              onClick={() => setShowSavedOnly((prev) => !prev)}
              className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 border cursor-pointer ${
                showSavedOnly
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-current' : ''}`} />
              <span>Saved ({savedIds.length})</span>
            </button>
          </div>
        </div>

        {/* Domain Filter Row */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-bold">Domain:</span>
          <div className="flex flex-wrap gap-1.5">
            {domains.map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setSelectedDomain(dom)}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                  selectedDomain === dom
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {dom === 'All' ? 'All Domains' : dom.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSchemes.map((scheme) => {
          const isSaved = savedIds.includes(scheme.id);
          const matchScore = getSchemeMatchScore(scheme);
          const isTopMatch = matchScore >= 4;

          return (
            <div
              key={scheme.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-purple-300 transition space-y-4"
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold">
                        {scheme.category}
                      </span>
                      {isTopMatch && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          Recommended for You
                        </span>
                      )}
                      {scheme.domains.map((d) => (
                        <span
                          key={d}
                          className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{scheme.name}</h3>
                  </div>

                  {/* Bookmark Button */}
                  <button
                    onClick={() => toggleSaveScheme(scheme.id)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 transition cursor-pointer"
                    title={isSaved ? 'Remove bookmark' : 'Save bookmark'}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${isSaved ? 'text-amber-600 fill-amber-600' : 'text-slate-400'}`}
                    />
                  </button>
                </div>

                {/* Who It Is For */}
                <div className="mt-3 text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Target Profile: </strong>
                  {scheme.whoItIsFor}
                </div>

                {/* Benefits */}
                <div className="mt-2 text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Key Benefits: </strong>
                  {scheme.benefits}
                </div>

                {/* Eligibility & How to Apply */}
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-500">
                  <div>
                    <strong className="text-slate-700">Eligibility: </strong>
                    {scheme.eligibility}
                  </div>
                  <div>
                    <strong className="text-slate-700">Application Route: </strong>
                    {scheme.howToApply}
                  </div>
                </div>
              </div>

              {/* Card Footer: Dates notice and Official Link Button */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 italic">
                  Check the official portal for current dates and details
                </span>
                <a
                  href={scheme.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer shrink-0"
                >
                  <span>Open official site</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {filteredSchemes.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-xs">
          No matching government schemes or internships found for the selected filters.
        </div>
      )}
    </div>
  );
}
