/**
 * EmployIQ - Career Assessments & Placement Test Preparation Module
 *
 * Sub-tabs:
 * A. Practice by Topic
 * B. Timed Mock Test (Full & Sectional Mocks)
 * C. Daily Quiz (Deterministic 10-Question Daily Seed)
 * D. My Performance (Accuracy, Weak-Topic Detection & Recommended Revision Plan)
 * E. Formula & Tricks Sheet (Searchable Cheat Sheet)
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Search,
  Filter,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  Award,
  BarChart3,
  Sparkles,
  Bookmark,
  BookmarkCheck,
  RotateCcw,
  Check,
  Copy,
  Zap,
  Target,
  FileText,
  Calendar,
  Flame,
  TrendingUp,
  X,
  ArrowRight
} from 'lucide-react';
import {
  AptitudeQuestion,
  SectionType,
  DifficultyType,
  APTITUDE_QUESTION_BANK,
  APTITUDE_SECTIONS,
  APTITUDE_TOPICS_BY_SECTION,
  DataInterpretationPayload
} from './data/aptitudeQuestions';
import { APTITUDE_FORMULAS, AptitudeFormula } from './data/aptitudeFormulas';

// ============================================================================
// STORAGE HELPERS (Safe LocalStorage with try/catch & fallback)
// ============================================================================
const safeStorage = {
  get: <T,>(key: string, defaultValue: T): T => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return defaultValue;
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : defaultValue;
    } catch {
      return defaultValue;
    }
  },
  set: (key: string, value: any): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch {
      // safe fallback, do not crash
    }
  }
};

// ============================================================================
// TYPES & INTERFACES
// ============================================================================
export interface AssessmentAttemptRecord {
  id: string;
  type: 'Full Mock' | 'Sectional Mock' | 'Daily Quiz' | 'Topic Practice';
  title: string;
  section?: SectionType | 'All Sections';
  timestamp: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePct: number;
  timeSpentSeconds: number;
  topicBreakdown: Record<string, { total: number; correct: number }>;
}

export interface QuestionPaletteState {
  answered: boolean;
  markedForReview: boolean;
  selectedOptionIndex: number | null;
}

export type AssessmentTab = 'practice' | 'mock' | 'daily' | 'performance' | 'formulas';

// Helper to shuffle options deterministically or randomly per question session
interface PreparedQuestion {
  original: AptitudeQuestion;
  shuffledOptions: string[];
  newCorrectIndex: number;
}

function prepareQuestion(q: AptitudeQuestion): PreparedQuestion {
  // Map options with original indices
  const mapped = q.options.map((opt, idx) => ({ opt, isCorrect: idx === q.correctIndex }));
  // Stable pseudo-random shuffle based on question id
  const seed = q.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const shuffled = [...mapped].sort((a, b) => {
    const rA = Math.sin(seed + a.opt.length) * 10000;
    const rB = Math.sin(seed + b.opt.length) * 10000;
    return (rA - Math.floor(rA)) - (rB - Math.floor(rB));
  });
  const newCorrectIndex = shuffled.findIndex((item) => item.isCorrect);
  return {
    original: q,
    shuffledOptions: shuffled.map((item) => item.opt),
    newCorrectIndex: newCorrectIndex >= 0 ? newCorrectIndex : q.correctIndex
  };
}

// ============================================================================
// MAIN COMPONENT: Assessments
// ============================================================================
export default function Assessments() {
  // Sub-tab Navigation State
  const [activeSubTab, setActiveSubTab] = useState<AssessmentTab>('practice');

  // Bookmarks State
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    safeStorage.get<string[]>('nsep_assess_bookmarks', [])
  );

  // Overall Attempt History State
  const [history, setHistory] = useState<AssessmentAttemptRecord[]>(() =>
    safeStorage.get<AssessmentAttemptRecord[]>('nsep_assess_history', [
      {
        id: 'INIT-ATTEMPT-01',
        type: 'Full Mock',
        title: 'Diagnostic Placement Mock Test #1',
        section: 'All Sections',
        timestamp: '2026-10-22 11:30',
        totalQuestions: 30,
        correctAnswers: 23,
        scorePct: 76.7,
        timeSpentSeconds: 1420,
        topicBreakdown: {
          Percentages: { total: 3, correct: 3 },
          'Profit & Loss': { total: 3, correct: 2 },
          'Time & Work': { total: 3, correct: 1 },
          'Number & Letter Series': { total: 3, correct: 3 },
          'Direction Sense': { total: 3, correct: 2 },
          Syllogisms: { total: 3, correct: 1 },
          'Error Spotting': { total: 3, correct: 2 },
          'Reading Comprehension': { total: 3, correct: 3 },
          Tables: { total: 3, correct: 3 },
          'Bar charts': { total: 3, correct: 3 }
        }
      }
    ])
  );

  // Sync Bookmarks & History to storage
  useEffect(() => {
    safeStorage.set('nsep_assess_bookmarks', bookmarkedIds);
  }, [bookmarkedIds]);

  useEffect(() => {
    safeStorage.set('nsep_assess_history', history);
  }, [history]);

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // --------------------------------------------------------------------------
  // APTITUDE READINESS % CALCULATION (Read-only, Assessments tab only)
  // --------------------------------------------------------------------------
  const aptitudeReadinessPct = useMemo(() => {
    if (history.length === 0) return 65;
    const totalQuestions = history.reduce((sum, h) => sum + h.totalQuestions, 0);
    const totalCorrect = history.reduce((sum, h) => sum + h.correctAnswers, 0);
    const accuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 70;
    // Weighted formula: 70% accuracy + 30% volume consistency
    const volumeFactor = Math.min(100, (totalQuestions / 60) * 100);
    return Math.round(accuracy * 0.75 + volumeFactor * 0.25);
  }, [history]);

  // ==========================================================================
  // SUB-TAB A: PRACTICE BY TOPIC STATE & HANDLERS
  // ==========================================================================
  const [practiceSection, setPracticeSection] = useState<SectionType | 'All'>('Quantitative');
  const [practiceTopic, setPracticeTopic] = useState<string>('All');
  const [practiceDifficulty, setPracticeDifficulty] = useState<DifficultyType | 'All'>('All');
  const [practiceQuestionIndex, setPracticeQuestionIndex] = useState<number>(0);
  const [practiceSelectedOption, setPracticeSelectedOption] = useState<number | null>(null);
  const [practiceIsSubmitted, setPracticeIsSubmitted] = useState<boolean>(false);
  const [practiceAnswersLog, setPracticeAnswersLog] = useState<Record<string, { selected: number; isCorrect: boolean }>>({});

  // Gemini AI Explanation Modal State
  const [aiExplanationText, setAiExplanationText] = useState<string | null>(null);
  const [isAiExplaining, setIsAiExplaining] = useState<boolean>(false);

  // Available topics based on selected section
  const availableTopics = useMemo(() => {
    if (practiceSection === 'All') {
      const all: string[] = [];
      Object.values(APTITUDE_TOPICS_BY_SECTION).forEach((list) => all.push(...list));
      return all;
    }
    return APTITUDE_TOPICS_BY_SECTION[practiceSection] || [];
  }, [practiceSection]);

  // Filtered practice questions
  const filteredPracticeQuestions = useMemo(() => {
    return APTITUDE_QUESTION_BANK.filter((q) => {
      if (practiceSection !== 'All' && q.section !== practiceSection) return false;
      if (practiceTopic !== 'All' && q.topic !== practiceTopic) return false;
      if (practiceDifficulty !== 'All' && q.difficulty !== practiceDifficulty) return false;
      return true;
    });
  }, [practiceSection, practiceTopic, practiceDifficulty]);

  // Reset practice index when filters change
  useEffect(() => {
    setPracticeQuestionIndex(0);
    setPracticeSelectedOption(null);
    setPracticeIsSubmitted(false);
  }, [practiceSection, practiceTopic, practiceDifficulty]);

  // Current active practice question (prepared)
  const currentPracticeQ = filteredPracticeQuestions[practiceQuestionIndex];
  const currentPreparedPracticeQ = useMemo(() => {
    if (!currentPracticeQ) return null;
    return prepareQuestion(currentPracticeQ);
  }, [currentPracticeQ]);

  // Check if current practice question was already answered in current session
  useEffect(() => {
    if (currentPracticeQ && practiceAnswersLog[currentPracticeQ.id]) {
      setPracticeSelectedOption(practiceAnswersLog[currentPracticeQ.id].selected);
      setPracticeIsSubmitted(true);
    } else {
      setPracticeSelectedOption(null);
      setPracticeIsSubmitted(false);
    }
  }, [currentPracticeQ, practiceAnswersLog]);

  const handlePracticeOptionSelect = (optionIdx: number) => {
    if (practiceIsSubmitted || !currentPreparedPracticeQ) return;
    setPracticeSelectedOption(optionIdx);
    setPracticeIsSubmitted(true);
    const isCorrect = optionIdx === currentPreparedPracticeQ.newCorrectIndex;
    setPracticeAnswersLog((prev) => ({
      ...prev,
      [currentPreparedPracticeQ.original.id]: {
        selected: optionIdx,
        isCorrect
      }
    }));
  };

  const handleNextPracticeQ = () => {
    if (practiceQuestionIndex < filteredPracticeQuestions.length - 1) {
      setPracticeQuestionIndex((prev) => prev + 1);
    }
  };

  const handlePrevPracticeQ = () => {
    if (practiceQuestionIndex > 0) {
      setPracticeQuestionIndex((prev) => prev - 1);
    }
  };

  const handleExplainWithAi = async (q: AptitudeQuestion) => {
    setIsAiExplaining(true);
    setAiExplanationText(null);
    try {
      const response = await fetch('/api/gemini/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `APTITUDE QUESTION DETAILED SOLUTION:
Section: ${q.section}
Topic: ${q.topic}
Question: "${q.question}"
Options:
1) ${q.options[0]}
2) ${q.options[1]}
3) ${q.options[2]}
4) ${q.options[3]}
Correct Answer: Option ${q.correctIndex + 1}: ${q.options[q.correctIndex]}
Standard Solution: ${q.explanation}
${q.shortcut ? `Shortcut Formula: ${q.shortcut}` : ''}

Provide a step-by-step master breakdown:
1. Concept Fundamentals & Governing Theorem
2. Rigorous Step-by-Step Derivation
3. Mental Math Shortcut or Elimination Trick
4. Common Traps / Pitfalls in Campus Recruitment Tests

Do NOT include any emojis. Keep the tone executive, precise, and mathematical.`,
          systemInstruction:
            'You are an Executive Quantitative and Logical Reasoning Aptitude Instructor for EmployIQ. Deliver structured mathematical proofs, algebraic clarity, and zero emojis.'
        })
      });
      const data = await response.json();
      if (data && data.text) {
        setAiExplanationText(data.text);
      } else {
        setAiExplanationText(
          `STEP-BY-STEP SOLUTION:\n\n${q.explanation}\n\n${
            q.shortcut ? `SHORTCUT / TRICK FORMULA:\n${q.shortcut}` : ''
          }`
        );
      }
    } catch {
      setAiExplanationText(
        `STEP-BY-STEP SOLUTION:\n\n${q.explanation}\n\n${
          q.shortcut ? `SHORTCUT / TRICK FORMULA:\n${q.shortcut}` : ''
        }`
      );
    } finally {
      setIsAiExplaining(false);
    }
  };

  // ==========================================================================
  // SUB-TAB B: TIMED MOCK TEST STATE & HANDLERS
  // ==========================================================================
  const [mockMode, setMockMode] = useState<'idle' | 'running' | 'result'>('idle');
  const [mockType, setMockType] = useState<'full' | 'quant' | 'logical' | 'verbal' | 'di'>('full');
  const [mockQuestions, setMockQuestions] = useState<PreparedQuestion[]>([]);
  const [mockCurrentIndex, setMockCurrentIndex] = useState<number>(0);
  const [mockTimerSeconds, setMockTimerSeconds] = useState<number>(1800);
  const [mockTotalTimeLimit, setMockTotalTimeLimit] = useState<number>(1800);
  const [mockPalette, setMockPalette] = useState<Record<number, QuestionPaletteState>>({});
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);
  const [mockResultData, setMockResultData] = useState<AssessmentAttemptRecord | null>(null);
  const [mockReviewFilter, setMockReviewFilter] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer Tick
  useEffect(() => {
    if (mockMode === 'running') {
      timerRef.current = setInterval(() => {
        setMockTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleFinalizeMock(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [mockMode]);

  const handleStartMock = (type: 'full' | 'quant' | 'logical' | 'verbal' | 'di') => {
    setMockType(type);
    let selected: AptitudeQuestion[] = [];
    let duration = 1800; // 30 mins

    if (type === 'full') {
      duration = 1800; // 30 mins
      // 10 Quant, 8 Logical, 6 Verbal, 6 DI = 30 Qs
      const quantPool = APTITUDE_QUESTION_BANK.filter((q) => q.section === 'Quantitative');
      const logPool = APTITUDE_QUESTION_BANK.filter((q) => q.section === 'Logical Reasoning');
      const verbPool = APTITUDE_QUESTION_BANK.filter((q) => q.section === 'Verbal Ability');
      const diPool = APTITUDE_QUESTION_BANK.filter((q) => q.section === 'Data Interpretation');
      selected = [
        ...quantPool.slice(0, 10),
        ...logPool.slice(0, 8),
        ...verbPool.slice(0, 6),
        ...diPool.slice(0, 6)
      ];
    } else {
      duration = 900; // 15 mins
      const secName: SectionType =
        type === 'quant'
          ? 'Quantitative'
          : type === 'logical'
          ? 'Logical Reasoning'
          : type === 'verbal'
          ? 'Verbal Ability'
          : 'Data Interpretation';
      const pool = APTITUDE_QUESTION_BANK.filter((q) => q.section === secName);
      selected = pool.slice(0, type === 'di' ? 10 : 15);
      if (type === 'di') duration = 720; // 12 mins
    }

    const prepared = selected.map((q) => prepareQuestion(q));
    setMockQuestions(prepared);
    setMockCurrentIndex(0);
    setMockTimerSeconds(duration);
    setMockTotalTimeLimit(duration);

    // Initialize palette
    const initialPalette: Record<number, QuestionPaletteState> = {};
    prepared.forEach((_, idx) => {
      initialPalette[idx] = {
        answered: false,
        markedForReview: false,
        selectedOptionIndex: null
      };
    });
    setMockPalette(initialPalette);
    setMockMode('running');
  };

  const handleMockSelectOption = (optIdx: number) => {
    setMockPalette((prev) => ({
      ...prev,
      [mockCurrentIndex]: {
        ...prev[mockCurrentIndex],
        answered: true,
        selectedOptionIndex: optIdx
      }
    }));
  };

  const handleMockClearResponse = () => {
    setMockPalette((prev) => ({
      ...prev,
      [mockCurrentIndex]: {
        ...prev[mockCurrentIndex],
        answered: false,
        selectedOptionIndex: null
      }
    }));
  };

  const handleMockToggleMarkReview = () => {
    setMockPalette((prev) => ({
      ...prev,
      [mockCurrentIndex]: {
        ...prev[mockCurrentIndex],
        markedForReview: !prev[mockCurrentIndex].markedForReview
      }
    }));
  };

  const handleFinalizeMock = (isAutoSubmit = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setShowSubmitModal(false);

    let correctCount = 0;
    const topicBreakdown: Record<string, { total: number; correct: number }> = {};

    mockQuestions.forEach((q, idx) => {
      const state = mockPalette[idx];
      const isCorrect = state?.answered && state.selectedOptionIndex === q.newCorrectIndex;
      if (isCorrect) correctCount++;

      const topic = q.original.topic;
      if (!topicBreakdown[topic]) {
        topicBreakdown[topic] = { total: 0, correct: 0 };
      }
      topicBreakdown[topic].total += 1;
      if (isCorrect) topicBreakdown[topic].correct += 1;
    });

    const timeSpent = mockTotalTimeLimit - mockTimerSeconds;
    const scorePct = parseFloat(((correctCount / mockQuestions.length) * 100).toFixed(1));

    const record: AssessmentAttemptRecord = {
      id: `MOCK-${Date.now()}`,
      type: mockType === 'full' ? 'Full Mock' : 'Sectional Mock',
      title:
        mockType === 'full'
          ? 'Comprehensive 30-Question Placement Mock'
          : `${mockType.toUpperCase()} Sectional Assessment`,
      section: mockType === 'full' ? 'All Sections' : mockQuestions[0]?.original.section,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      totalQuestions: mockQuestions.length,
      correctAnswers: correctCount,
      scorePct,
      timeSpentSeconds: timeSpent,
      topicBreakdown
    };

    setMockResultData(record);
    setHistory((prev) => [record, ...prev]);
    setMockMode('result');
  };

  // Mock Palette Statistics
  const mockAnsweredCount = Object.values(mockPalette).filter((s) => s.answered).length;
  const mockMarkedCount = Object.values(mockPalette).filter((s) => s.markedForReview).length;
  const mockUnansweredCount = mockQuestions.length - mockAnsweredCount;

  // Format seconds to mm:ss
  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // ==========================================================================
  // SUB-TAB C: DAILY QUIZ STATE & HANDLERS
  // ==========================================================================
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [dailyStreak, setDailyStreak] = useState<number>(() =>
    safeStorage.get<number>('nsep_assess_daily_streak', 1)
  );
  const [lastDailyDate, setLastDailyDate] = useState<string>(() =>
    safeStorage.get<string>('nsep_assess_last_daily_date', '')
  );
  const [dailyQuizCompleted, setDailyQuizCompleted] = useState<boolean>(() => {
    return safeStorage.get<string>('nsep_assess_last_daily_date', '') === todayStr;
  });
  const [dailyIndex, setDailyIndex] = useState<number>(0);
  const [dailyAnswers, setDailyAnswers] = useState<Record<number, number | null>>({});
  const [dailySubmitted, setDailySubmitted] = useState<boolean>(false);
  const [dailyScore, setDailyScore] = useState<number>(0);

  // Deterministic 10-Question Daily Seed
  const dailyQuestions = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < todayStr.length; i++) {
      hash = (hash * 31 + todayStr.charCodeAt(i)) & 0xffffffff;
    }
    const picked: PreparedQuestion[] = [];
    const total = APTITUDE_QUESTION_BANK.length;
    for (let i = 0; i < 10; i++) {
      const idx = Math.abs((hash + i * 43) % total);
      picked.push(prepareQuestion(APTITUDE_QUESTION_BANK[idx]));
    }
    return picked;
  }, [todayStr]);

  const handleDailySelectOption = (optIdx: number) => {
    if (dailySubmitted) return;
    setDailyAnswers((prev) => ({ ...prev, [dailyIndex]: optIdx }));
  };

  const handleDailySubmit = () => {
    let correct = 0;
    dailyQuestions.forEach((q, idx) => {
      if (dailyAnswers[idx] === q.newCorrectIndex) correct++;
    });
    setDailyScore(correct);
    setDailySubmitted(true);
    setDailyQuizCompleted(true);

    // Update Streak
    let newStreak = dailyStreak;
    if (lastDailyDate) {
      const prevDate = new Date(lastDailyDate);
      const currDate = new Date(todayStr);
      const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 3600 * 24));
      if (diffDays === 1) {
        newStreak += 1;
      } else if (diffDays > 1) {
        newStreak = 1;
      }
    } else {
      newStreak = 1;
    }
    setDailyStreak(newStreak);
    setLastDailyDate(todayStr);
    safeStorage.set('nsep_assess_daily_streak', newStreak);
    safeStorage.set('nsep_assess_last_daily_date', todayStr);

    // Add to history
    const record: AssessmentAttemptRecord = {
      id: `DAILY-${Date.now()}`,
      type: 'Daily Quiz',
      title: `Daily Aptitude Challenge (${todayStr})`,
      section: 'All Sections',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      totalQuestions: 10,
      correctAnswers: correct,
      scorePct: correct * 10,
      timeSpentSeconds: 360,
      topicBreakdown: {}
    };
    setHistory((prev) => [record, ...prev]);
  };

  // ==========================================================================
  // SUB-TAB D: MY PERFORMANCE & WEAK-TOPIC DETECTION
  // ==========================================================================
  const performanceAnalytics = useMemo(() => {
    const topicStats: Record<string, { total: number; correct: number; section: SectionType }> = {};

    // Initialize all topics
    Object.entries(APTITUDE_TOPICS_BY_SECTION).forEach(([sec, list]) => {
      list.forEach((top) => {
        topicStats[top] = { total: 0, correct: 0, section: sec as SectionType };
      });
    });

    // Aggregate from history
    history.forEach((attempt) => {
      Object.entries(attempt.topicBreakdown || {}).forEach(([top, data]) => {
        if (!topicStats[top]) {
          topicStats[top] = { total: 0, correct: 0, section: 'Quantitative' };
        }
        topicStats[top].total += data.total;
        topicStats[top].correct += data.correct;
      });
    });

    // Also include answered practice items
    Object.entries(practiceAnswersLog).forEach(([qId, val]) => {
      const foundQ = APTITUDE_QUESTION_BANK.find((q) => q.id === qId);
      if (foundQ) {
        if (!topicStats[foundQ.topic]) {
          topicStats[foundQ.topic] = { total: 0, correct: 0, section: foundQ.section };
        }
        topicStats[foundQ.topic].total += 1;
        if (val.isCorrect) topicStats[foundQ.topic].correct += 1;
      }
    });

    const topicList = Object.entries(topicStats).map(([topic, data]) => {
      const accuracy = data.total > 0 ? (data.correct / data.total) * 100 : 0;
      return {
        topic,
        section: data.section,
        total: data.total,
        correct: data.correct,
        accuracy: parseFloat(accuracy.toFixed(1)),
        isWeak: data.total >= 2 && accuracy < 60
      };
    });

    // Weak topics sorted lowest accuracy first
    const weakTopics = topicList
      .filter((t) => t.isWeak || (t.total > 0 && t.accuracy < 60))
      .sort((a, b) => a.accuracy - b.accuracy);

    // Section Breakdown
    const sectionTotals: Record<SectionType, { total: number; correct: number }> = {
      Quantitative: { total: 0, correct: 0 },
      'Logical Reasoning': { total: 0, correct: 0 },
      'Verbal Ability': { total: 0, correct: 0 },
      'Data Interpretation': { total: 0, correct: 0 }
    };

    topicList.forEach((t) => {
      sectionTotals[t.section].total += t.total;
      sectionTotals[t.section].correct += t.correct;
    });

    return {
      topicList,
      weakTopics,
      sectionTotals,
      totalAttempted: Object.values(topicStats).reduce((sum, d) => sum + d.total, 0),
      totalCorrect: Object.values(topicStats).reduce((sum, d) => sum + d.correct, 0)
    };
  }, [history, practiceAnswersLog]);

  // Jump from Recommended Revision Plan to Practice by Topic
  const handleJumpToTopicPractice = (topic: string, section: SectionType) => {
    setPracticeSection(section);
    setPracticeTopic(topic);
    setActiveSubTab('practice');
  };

  // ==========================================================================
  // SUB-TAB E: FORMULA & TRICKS SHEET STATE
  // ==========================================================================
  const [formulaSearchQuery, setFormulaSearchQuery] = useState<string>('');
  const [formulaSectionFilter, setFormulaSectionFilter] = useState<SectionType | 'All'>('All');
  const [copiedFormulaId, setCopiedFormulaId] = useState<string | null>(null);

  const filteredFormulas = useMemo(() => {
    return APTITUDE_FORMULAS.filter((f) => {
      if (formulaSectionFilter !== 'All' && f.section !== formulaSectionFilter) return false;
      if (!formulaSearchQuery.trim()) return true;
      const q = formulaSearchQuery.toLowerCase();
      return (
        f.title.toLowerCase().includes(q) ||
        f.topic.toLowerCase().includes(q) ||
        f.formula.toLowerCase().includes(q) ||
        f.shortcut.toLowerCase().includes(q)
      );
    });
  }, [formulaSearchQuery, formulaSectionFilter]);

  const handleCopyFormula = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedFormulaId(id);
      setTimeout(() => setCopiedFormulaId(null), 2000);
    }
  };

  // ==========================================================================
  // RENDER: DATA INTERPRETATION VISUALIZERS (TABLE, BAR, LINE, PIE)
  // ==========================================================================
  const renderDataInterpretationView = (data?: DataInterpretationPayload) => {
    if (!data) return null;

    if (data.type === 'table' && data.tableData) {
      return (
        <div className="my-4 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
          <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 text-xs font-bold text-slate-800">
            {data.title}
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-[11px] font-bold uppercase text-slate-600 border-b border-slate-200">
              <tr>
                {data.tableData.headers.map((h, i) => (
                  <th key={i} className="px-3 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.tableData.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/70">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-slate-800 font-medium">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (data.type === 'bar') {
      const maxVal = Math.max(
        ...data.datasets.flatMap((d) => d.values),
        100
      );
      return (
        <div className="my-4 p-4 rounded-lg border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>{data.title}</span>
            <div className="flex gap-3 text-[11px]">
              {data.datasets.map((ds, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span
                    className={`w-3 h-3 rounded ${
                      idx === 0 ? 'bg-purple-600' : 'bg-indigo-400'
                    }`}
                  />
                  <span className="text-slate-600">{ds.name}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2 pt-2">
            {data.labels.map((lbl, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-600 font-medium">
                  <span>{lbl}</span>
                  <span>
                    {data.datasets.map((d) => d.values[idx]).join(' / ')}
                  </span>
                </div>
                <div className="flex gap-1 h-3 rounded bg-slate-100 p-0.5 overflow-hidden">
                  {data.datasets.map((ds, dIdx) => (
                    <div
                      key={dIdx}
                      className={`h-full rounded-xs transition-all duration-300 ${
                        dIdx === 0 ? 'bg-purple-600' : 'bg-indigo-400'
                      }`}
                      style={{ width: `${(ds.values[idx] / maxVal) * 100}%` }}
                      title={`${ds.name}: ${ds.values[idx]}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (data.type === 'line') {
      return (
        <div className="my-4 p-4 rounded-lg border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>{data.title}</span>
            <div className="flex gap-3 text-[11px]">
              {data.datasets.map((ds, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span
                    className={`w-3 h-0.5 ${
                      idx === 0 ? 'bg-purple-600' : 'bg-emerald-600'
                    }`}
                  />
                  <span className="text-slate-600">{ds.name}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto py-2">
            <svg viewBox="0 0 400 160" className="w-full max-w-lg h-36 mx-auto">
              {/* Gridlines */}
              <line x1="40" y1="20" x2="380" y2="20" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="60" x2="380" y2="60" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="100" x2="380" y2="100" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="140" x2="380" y2="140" stroke="#cbd5e1" strokeWidth="1" />
              {/* Datasets */}
              {data.datasets.map((ds, dIdx) => {
                const color = dIdx === 0 ? '#2563eb' : '#059669';
                const points = ds.values
                  .map((val, i) => {
                    const x = 50 + i * ((380 - 50) / (data.labels.length - 1));
                    const y = 140 - (val / 100) * 120;
                    return `${x},${y}`;
                  })
                  .join(' ');
                return (
                  <g key={dIdx}>
                    <polyline
                      fill="none"
                      stroke={color}
                      strokeWidth="2.5"
                      points={points}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {ds.values.map((val, i) => {
                      const x = 50 + i * ((380 - 50) / (data.labels.length - 1));
                      const y = 140 - (val / 100) * 120;
                      return (
                        <circle key={i} cx={x} cy={y} r="3.5" fill="#ffffff" stroke={color} strokeWidth="2" />
                      );
                    })}
                  </g>
                );
              })}
              {/* X Labels */}
              {data.labels.map((lbl, i) => {
                const x = 50 + i * ((380 - 50) / (data.labels.length - 1));
                return (
                  <text key={i} x={x} y="155" textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="600">
                    {lbl}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>
      );
    }

    if (data.type === 'pie') {
      const total = data.datasets[0].values.reduce((a, b) => a + b, 0);
      const colors = ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'];
      return (
        <div className="my-4 p-4 rounded-lg border border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <div className="text-xs font-bold text-slate-800 mb-2">{data.title}</div>
            <div className="space-y-1.5">
              {data.labels.map((lbl, idx) => (
                <div key={idx} className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors[idx % colors.length] }} />
                    <span className="text-slate-700 font-medium">{lbl}</span>
                  </div>
                  <span className="font-bold text-slate-900">{data.datasets[0].values[idx]}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-28 h-28 transform -rotate-90">
              {(() => {
                let cumulative = 0;
                return data.datasets[0].values.map((val, idx) => {
                  const pct = val / total;
                  const dashArray = `${pct * 2 * Math.PI * 32} ${2 * Math.PI * 32}`;
                  const offset = -cumulative * 2 * Math.PI * 32;
                  cumulative += pct;
                  return (
                    <circle
                      key={idx}
                      cx="50"
                      cy="50"
                      r="32"
                      fill="transparent"
                      stroke={colors[idx % colors.length]}
                      strokeWidth="16"
                      strokeDasharray={dashArray}
                      strokeDashoffset={offset}
                    />
                  );
                });
              })()}
            </svg>
          </div>
        </div>
      );
    }

    return null;
  };

  // ==========================================================================
  // VIEW RENDER
  // ==========================================================================
  return (
    <div className="space-y-6">
      {/* -------------------------------------------------------------------- */}
      {/* HEADER BANNER WITH READINESS INDEX & STREAK BADGE */}
      {/* -------------------------------------------------------------------- */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold mb-2">
            <Award className="w-3.5 h-3.5" />
            <span>Campus Placement Aptitude Engine v2.0 • Frequently Asked Patterns</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Aptitude &amp; Placement Assessments
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Targeted preparation for campus placement assessments (TCS NQT, Infosys, Wipro, Accenture, Cognizant, Capgemini).
            Master Quantitative Aptitude, Logical Reasoning, Verbal Ability, and Data Interpretation.
          </p>
        </div>

        {/* Aptitude Readiness Metric & Daily Streak */}
        <div className="flex items-center gap-4">
          {/* Daily Streak Card */}
          <div className="px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200 flex items-center gap-2.5 shadow-xs">
            <Flame className="w-5 h-5 text-orange-600 fill-orange-500" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-orange-700">Daily Streak</div>
              <div className="text-sm font-black text-orange-900">{dailyStreak} Days Active</div>
            </div>
          </div>

          {/* Aptitude Readiness Card (Feature F) */}
          <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white flex items-center gap-3 shadow-xs">
            <Target className="w-5 h-5 text-purple-400" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Aptitude Readiness</div>
              <div className="text-base font-black text-white flex items-baseline gap-1">
                <span>{aptitudeReadinessPct}%</span>
                <span className="text-[10px] font-normal text-slate-400">Target: 80%+</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* SUB-TABS NAVIGATION BAR */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex border-b border-slate-200 text-xs font-bold bg-white px-4 rounded-xl shadow-xs overflow-x-auto">
        {[
          { id: 'practice', label: 'Practice by Topic', icon: BookOpen },
          { id: 'mock', label: 'Timed Mock Test', icon: Clock },
          { id: 'daily', label: 'Daily Quiz', icon: Calendar, badge: dailyQuizCompleted ? 'Completed' : 'Ready' },
          { id: 'performance', label: 'My Performance & Weak Topics', icon: BarChart3 },
          { id: 'formulas', label: 'Formula & Tricks Sheet', icon: FileText }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as AssessmentTab)}
              className={`flex items-center gap-2 py-3 px-4 border-b-2 whitespace-nowrap transition ${
                isActive
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded ${
                    tab.badge === 'Completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-purple-100 text-purple-800'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* SUB-TAB A: PRACTICE BY TOPIC */}
      {/* ===================================================================== */}
      {activeSubTab === 'practice' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Filter className="w-4 h-4 text-purple-600" />
                <span>Filter Question Bank</span>
              </div>
              <div className="text-xs text-slate-500">
                Found <span className="font-bold text-slate-900">{filteredPracticeQuestions.length}</span> questions
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Section Select */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Section</label>
                <select
                  value={practiceSection}
                  onChange={(e) => {
                    setPracticeSection(e.target.value as any);
                    setPracticeTopic('All');
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white"
                >
                  <option value="All">All Sections</option>
                  {APTITUDE_SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic Select */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Topic</label>
                <select
                  value={practiceTopic}
                  onChange={(e) => setPracticeTopic(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white"
                >
                  <option value="All">All Topics ({availableTopics.length})</option>
                  {availableTopics.map((top) => (
                    <option key={top} value={top}>
                      {top}
                    </option>
                  ))}
                </select>
              </div>

              {/* Difficulty Select */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Difficulty</label>
                <select
                  value={practiceDifficulty}
                  onChange={(e) => setPracticeDifficulty(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white"
                >
                  <option value="All">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
          </div>

          {/* Practice Question Card */}
          {filteredPracticeQuestions.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-xs shadow-xs space-y-2">
              <AlertCircle className="w-6 h-6 mx-auto text-amber-500" />
              <div className="font-bold text-slate-700">No questions found matching your filter selection.</div>
              <p>Try selecting "All Topics" or "All Difficulties".</p>
            </div>
          ) : currentPracticeQ && currentPreparedPracticeQ ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
              {/* Question Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    Question {practiceQuestionIndex + 1} of {filteredPracticeQuestions.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    {currentPracticeQ.section} • {currentPracticeQ.topic}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      currentPracticeQ.difficulty === 'Easy'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : currentPracticeQ.difficulty === 'Medium'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {currentPracticeQ.difficulty}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleBookmark(currentPracticeQ.id)}
                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 px-2 py-1 rounded hover:bg-slate-100 transition"
                  >
                    {bookmarkedIds.includes(currentPracticeQ.id) ? (
                      <>
                        <BookmarkCheck className="w-4 h-4 text-purple-600" />
                        <span className="font-bold text-purple-600">Saved</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" />
                        <span>Save for Revision</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Data Interpretation Diagram / Table (if present) */}
              {renderDataInterpretationView(currentPracticeQ.data)}

              {/* Question Statement */}
              <div className="text-sm font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                {currentPracticeQ.question}
              </div>

              {/* Shuffled Options Grid */}
              <div className="space-y-2.5">
                {currentPreparedPracticeQ.shuffledOptions.map((optionText, optIdx) => {
                  const isSelected = practiceSelectedOption === optIdx;
                  const isCorrectAnswer = optIdx === currentPreparedPracticeQ.newCorrectIndex;

                  let optionStyle =
                    'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';

                  if (practiceIsSubmitted) {
                    if (isCorrectAnswer) {
                      optionStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                    } else if (isSelected && !isCorrectAnswer) {
                      optionStyle = 'border-red-500 bg-red-50 text-red-900 font-bold';
                    } else {
                      optionStyle = 'border-slate-200 bg-slate-50/50 text-slate-400 opacity-60';
                    }
                  } else if (isSelected) {
                    optionStyle = 'border-purple-600 bg-purple-50 text-purple-900 font-bold';
                  }

                  return (
                    <button
                      key={optIdx}
                      onClick={() => handlePracticeOptionSelect(optIdx)}
                      disabled={practiceIsSubmitted}
                      className={`w-full text-left p-3.5 rounded-xl border text-xs transition flex items-center justify-between ${optionStyle}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                            practiceIsSubmitted && isCorrectAnswer
                              ? 'bg-emerald-600 text-white'
                              : practiceIsSubmitted && isSelected && !isCorrectAnswer
                              ? 'bg-red-600 text-white'
                              : isSelected
                              ? 'bg-purple-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{optionText}</span>
                      </div>

                      {practiceIsSubmitted && isCorrectAnswer && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />
                      )}
                      {practiceIsSubmitted && isSelected && !isCorrectAnswer && (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant Solution & Feedback Box upon answer */}
              {practiceIsSubmitted && (
                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {practiceSelectedOption === currentPreparedPracticeQ.newCorrectIndex ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded">
                          <CheckCircle2 className="w-4 h-4" /> Correct Answer
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-red-700 bg-red-100 px-2.5 py-1 rounded">
                          <AlertCircle className="w-4 h-4" /> Incorrect Answer
                        </span>
                      )}
                      <span className="text-xs text-slate-600 font-medium">
                        Correct: Option {String.fromCharCode(65 + currentPreparedPracticeQ.newCorrectIndex)}
                      </span>
                    </div>

                    <button
                      onClick={() => handleExplainWithAi(currentPracticeQ)}
                      disabled={isAiExplaining}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition shadow-xs disabled:opacity-50"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isAiExplaining ? 'animate-spin' : ''}`} />
                      <span>{isAiExplaining ? 'Analyzing with AI...' : 'Explain with AI'}</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Step-by-Step Solution:
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-line">
                      {currentPracticeQ.explanation}
                    </p>
                  </div>

                  {currentPracticeQ.shortcut && (
                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 space-y-1">
                      <div className="text-[10px] font-black uppercase text-amber-800 flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-600" />
                        <span>Placement Test Shortcut / Trick:</span>
                      </div>
                      <div className="text-xs text-amber-900 font-medium font-mono">
                        {currentPracticeQ.shortcut}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Navigation Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  onClick={handlePrevPracticeQ}
                  disabled={practiceQuestionIndex === 0}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="text-xs text-slate-400 font-semibold">
                  {practiceQuestionIndex + 1} / {filteredPracticeQuestions.length}
                </div>

                <button
                  onClick={handleNextPracticeQ}
                  disabled={practiceQuestionIndex >= filteredPracticeQuestions.length - 1}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold disabled:opacity-40 transition shadow-xs"
                >
                  <span>Next Question</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-TAB B: TIMED MOCK TEST */}
      {/* ===================================================================== */}
      {activeSubTab === 'mock' && (
        <div className="space-y-6">
          {/* MOCK: IDLE SELECTION VIEW */}
          {mockMode === 'idle' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-2">
                <h2 className="text-lg font-black text-slate-900">Placement Assessment Simulator</h2>
                <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
                  Experience authentic placement examination conditions featuring real-time countdown clocks,
                  color-coded question palettes, and granular section-wise accuracy analytics upon completion.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Full Placement Mock Card */}
                <div className="bg-white rounded-xl border-2 border-purple-500 p-6 shadow-xs flex flex-col justify-between space-y-4 relative">
                  <div className="absolute -top-3 right-4 bg-purple-600 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded shadow-xs">
                    Standard Campus Format
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-purple-600 uppercase tracking-wider">Comprehensive Assessment</span>
                    <h3 className="text-base font-black text-slate-900">Full Placement Mock (30Q / 30m)</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      10 Quantitative, 8 Logical Reasoning, 6 Verbal Ability, and 6 Data Interpretation questions.
                    </p>
                    <div className="flex gap-2 pt-1 text-[11px] text-slate-600 font-semibold">
                      <span className="bg-slate-100 px-2 py-0.5 rounded">30 Questions</span>
                      <span className="bg-slate-100 px-2 py-0.5 rounded">30 Minutes</span>
                      <span className="bg-slate-100 px-2 py-0.5 rounded">Negative Marking: No</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartMock('full')}
                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg transition shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <span>Launch Full Mock Test</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Quantitative Sectional Mock */}
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sectional Speed Test</span>
                    <h3 className="text-base font-bold text-slate-900">Quantitative Aptitude (15Q / 15m)</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Percentages, Profit &amp; Loss, SI/CI, Time &amp; Work, TSD, Mixtures, and Number Systems.
                    </p>
                    <div className="flex gap-2 pt-1 text-[11px] text-slate-600 font-semibold">
                      <span className="bg-slate-100 px-2 py-0.5 rounded">15 Questions</span>
                      <span className="bg-slate-100 px-2 py-0.5 rounded">15 Minutes</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartMock('quant')}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
                  >
                    Launch Quant Sectional
                  </button>
                </div>

                {/* Logical Reasoning Sectional Mock */}
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sectional Speed Test</span>
                    <h3 className="text-base font-bold text-slate-900">Logical Reasoning (15Q / 15m)</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Series, Coding-Decoding, Blood Relations, Direction Sense, Seating Arrangement, and Syllogisms.
                    </p>
                    <div className="flex gap-2 pt-1 text-[11px] text-slate-600 font-semibold">
                      <span className="bg-slate-100 px-2 py-0.5 rounded">15 Questions</span>
                      <span className="bg-slate-100 px-2 py-0.5 rounded">15 Minutes</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartMock('logical')}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
                  >
                    Launch Logical Sectional
                  </button>
                </div>

                {/* Verbal Ability Sectional Mock */}
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sectional Speed Test</span>
                    <h3 className="text-base font-bold text-slate-900">Verbal Ability (15Q / 15m)</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Synonyms/Antonyms, Error Spotting, Sentence Correction, and Para-jumbles.
                    </p>
                    <div className="flex gap-2 pt-1 text-[11px] text-slate-600 font-semibold">
                      <span className="bg-slate-100 px-2 py-0.5 rounded">15 Questions</span>
                      <span className="bg-slate-100 px-2 py-0.5 rounded">15 Minutes</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartMock('verbal')}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
                  >
                    Launch Verbal Sectional
                  </button>
                </div>

                {/* Data Interpretation Sectional Mock */}
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sectional Speed Test</span>
                    <h3 className="text-base font-bold text-slate-900">Data Interpretation (10Q / 12m)</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Tabular Data, Bar Charts, Trend Lines, and Pie Chart distribution analysis.
                    </p>
                    <div className="flex gap-2 pt-1 text-[11px] text-slate-600 font-semibold">
                      <span className="bg-slate-100 px-2 py-0.5 rounded">10 Questions</span>
                      <span className="bg-slate-100 px-2 py-0.5 rounded">12 Minutes</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartMock('di')}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
                  >
                    Launch DI Sectional
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MOCK: ACTIVE RUNNING TEST VIEW */}
          {mockMode === 'running' && mockQuestions.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Question Workspace (8 cols) */}
              <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
                {/* Header with question indices and timers */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-purple-700 bg-purple-50 px-2.5 py-1 rounded border border-purple-200">
                      Question {mockCurrentIndex + 1} of {mockQuestions.length}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {mockQuestions[mockCurrentIndex].original.section} • {mockQuestions[mockCurrentIndex].original.topic}
                    </span>
                  </div>

                  {/* Countdown Timer with Warning Colors */}
                  <div
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-black shadow-xs ${
                      mockTimerSeconds < 60
                        ? 'bg-red-600 text-white animate-pulse'
                        : mockTimerSeconds < 300
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatTimer(mockTimerSeconds)}</span>
                  </div>
                </div>

                {/* DI diagram if present */}
                {renderDataInterpretationView(mockQuestions[mockCurrentIndex].original.data)}

                {/* Question Statement */}
                <div className="text-sm font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                  {mockQuestions[mockCurrentIndex].original.question}
                </div>

                {/* Options Radio List */}
                <div className="space-y-2.5">
                  {mockQuestions[mockCurrentIndex].shuffledOptions.map((optText, optIdx) => {
                    const isSelected =
                      mockPalette[mockCurrentIndex]?.selectedOptionIndex === optIdx;
                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleMockSelectOption(optIdx)}
                        className={`w-full text-left p-3.5 rounded-xl border text-xs transition flex items-center gap-3 ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50 text-purple-900 font-bold shadow-xs'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                            isSelected ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{optText}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Bottom Action Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleMockToggleMarkReview}
                      className={`px-3 py-2 rounded-lg text-xs font-bold transition border ${
                        mockPalette[mockCurrentIndex]?.markedForReview
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'border-purple-300 text-purple-700 bg-purple-50 hover:bg-purple-100'
                      }`}
                    >
                      {mockPalette[mockCurrentIndex]?.markedForReview
                        ? 'Marked for Review'
                        : 'Mark for Review'}
                    </button>

                    <button
                      onClick={handleMockClearResponse}
                      disabled={!mockPalette[mockCurrentIndex]?.answered}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold hover:bg-slate-50 disabled:opacity-40"
                    >
                      Clear Response
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setMockCurrentIndex((p) => Math.max(0, p - 1))}
                      disabled={mockCurrentIndex === 0}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <button
                      onClick={() => {
                        if (mockCurrentIndex < mockQuestions.length - 1) {
                          setMockCurrentIndex((p) => p + 1);
                        } else {
                          setShowSubmitModal(true);
                        }
                      }}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-xs transition"
                    >
                      {mockCurrentIndex < mockQuestions.length - 1 ? 'Save & Next' : 'Finish Test'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Question Palette Sidebar (4 cols) */}
              <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Question Palette
                  </h3>
                  <button
                    onClick={() => setShowSubmitModal(true)}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition"
                  >
                    Submit Test
                  </button>
                </div>

                {/* Palette Legends */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-3.5 h-3.5 rounded bg-emerald-500 text-white font-bold text-[9px] flex items-center justify-center">
                      A
                    </span>
                    <span>Answered ({mockAnsweredCount})</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-3.5 h-3.5 rounded bg-slate-200 text-slate-700 font-bold text-[9px] flex items-center justify-center">
                      U
                    </span>
                    <span>Unanswered ({mockUnansweredCount})</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-3.5 h-3.5 rounded bg-purple-600 text-white font-bold text-[9px] flex items-center justify-center">
                      M
                    </span>
                    <span>Marked Review ({mockMarkedCount})</span>
                  </div>
                </div>

                {/* Palette Button Grid */}
                <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto p-1">
                  {mockQuestions.map((_, idx) => {
                    const st = mockPalette[idx];
                    const isCurrent = mockCurrentIndex === idx;

                    let btnColor = 'bg-slate-100 text-slate-700 border-slate-200';
                    if (st?.answered && st.markedForReview) {
                      btnColor = 'bg-indigo-600 text-white border-indigo-700 font-bold';
                    } else if (st?.answered) {
                      btnColor = 'bg-emerald-600 text-white border-emerald-700 font-bold';
                    } else if (st?.markedForReview) {
                      btnColor = 'bg-purple-600 text-white border-purple-700 font-bold';
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => setMockCurrentIndex(idx)}
                        className={`h-9 rounded-lg border text-xs font-bold transition flex items-center justify-center ${btnColor} ${
                          isCurrent ? 'ring-2 ring-purple-500 ring-offset-1' : ''
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MOCK: SUBMISSION CONFIRMATION MODAL */}
          {showSubmitModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <h3 className="text-sm font-bold text-slate-900">Confirm Assessment Submission</h3>
                  <button onClick={() => setShowSubmitModal(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Questions:</span>
                    <span className="font-bold text-slate-900">{mockQuestions.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Answered:</span>
                    <span className="font-bold text-emerald-600">{mockAnsweredCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Unanswered:</span>
                    <span className="font-bold text-slate-500">{mockUnansweredCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Marked for Review:</span>
                    <span className="font-bold text-purple-600">{mockMarkedCount}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200">
                    <span className="text-slate-600">Time Remaining:</span>
                    <span className="font-mono font-bold text-purple-700">{formatTimer(mockTimerSeconds)}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Are you ready to submit your assessment? Your performance scorecard and solution review will be generated immediately.
                </p>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    onClick={() => setShowSubmitModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Resume Test
                  </button>
                  <button
                    onClick={() => handleFinalizeMock(false)}
                    className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                  >
                    Confirm &amp; Submit
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MOCK: RESULTS & SCORECARD VIEW */}
          {mockMode === 'result' && mockResultData && (
            <div className="space-y-6">
              {/* Scorecard Hero Banner */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-600">
                    Assessment Evaluation Report
                  </span>
                  <h2 className="text-xl font-black text-slate-900 mt-1">{mockResultData.title}</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Completed on {mockResultData.timestamp} • Time Taken: {Math.floor(mockResultData.timeSpentSeconds / 60)}m {mockResultData.timeSpentSeconds % 60}s
                  </p>
                </div>

                <div className="flex items-center gap-6">
                  {/* Score Radial Metric */}
                  <div className="text-center">
                    <div className="text-3xl font-black text-purple-600 leading-none">
                      {mockResultData.correctAnswers} <span className="text-base text-slate-400 font-bold">/ {mockResultData.totalQuestions}</span>
                    </div>
                    <div className="text-[11px] font-bold text-slate-500 mt-1">
                      Score: {mockResultData.scorePct}%
                    </div>
                  </div>

                  <button
                    onClick={() => setMockMode('idle')}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
                  >
                    Back to Mocks
                  </button>
                </div>
              </div>

              {/* 4 Summary Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Correct Answers</div>
                  <div className="text-xl font-black text-emerald-600 mt-1">{mockResultData.correctAnswers}</div>
                  <div className="text-[10px] text-slate-400">Total verified correct</div>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Accuracy %</div>
                  <div className="text-xl font-black text-purple-600 mt-1">{mockResultData.scorePct}%</div>
                  <div className="text-[10px] text-slate-400">Correct / Attempted</div>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Avg Time / Question</div>
                  <div className="text-xl font-black text-slate-800 mt-1">
                    {Math.round(mockResultData.timeSpentSeconds / mockResultData.totalQuestions)}s
                  </div>
                  <div className="text-[10px] text-slate-400">Pacing metric</div>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Placement Benchmark</div>
                  <div className="text-xl font-black text-purple-700 mt-1">
                    {mockResultData.scorePct >= 75 ? 'Qualified' : 'Needs Practice'}
                  </div>
                  <div className="text-[10px] text-slate-400">Institutional standard</div>
                </div>
              </div>

              {/* Topic Breakdown Bar Charts */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Topic-Wise Performance Breakdown
                </h3>
                <div className="space-y-3">
                  {Object.entries(mockResultData.topicBreakdown).map(([topic, data], idx) => {
                    const pct = Math.round((data.correct / data.total) * 100);
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{topic}</span>
                          <span>
                            {data.correct}/{data.total} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-purple-600' : 'bg-red-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Full Answer & Explanation Review */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <h3 className="text-base font-bold text-slate-900">Answer Review &amp; Explanations</h3>
                  {/* Review Filter */}
                  <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
                    {(['all', 'correct', 'incorrect', 'unanswered'] as const).map((filterKey) => (
                      <button
                        key={filterKey}
                        onClick={() => setMockReviewFilter(filterKey)}
                        className={`px-3 py-1 rounded font-bold capitalize transition ${
                          mockReviewFilter === filterKey
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {filterKey}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  {mockQuestions
                    .filter((q, idx) => {
                      const st = mockPalette[idx];
                      const isCorrect = st?.answered && st.selectedOptionIndex === q.newCorrectIndex;
                      if (mockReviewFilter === 'correct') return isCorrect;
                      if (mockReviewFilter === 'incorrect') return st?.answered && !isCorrect;
                      if (mockReviewFilter === 'unanswered') return !st?.answered;
                      return true;
                    })
                    .map((q, idx) => {
                      const origIndex = mockQuestions.findIndex((mq) => mq.original.id === q.original.id);
                      const st = mockPalette[origIndex];
                      const isCorrect = st?.answered && st.selectedOptionIndex === q.newCorrectIndex;

                      return (
                        <div key={idx} className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500">
                              Question #{origIndex + 1} • {q.original.section} • {q.original.topic}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                isCorrect
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : st?.answered
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {isCorrect ? 'Correct' : st?.answered ? 'Incorrect' : 'Unanswered'}
                            </span>
                          </div>

                          <div className="text-xs font-bold text-slate-900">{q.original.question}</div>

                          {/* Options Review */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                            {q.shuffledOptions.map((opt, oIdx) => {
                              const isSelectedOpt = st?.selectedOptionIndex === oIdx;
                              const isCorrectOpt = oIdx === q.newCorrectIndex;
                              let borderClass = 'border-slate-200 bg-slate-50';
                              if (isCorrectOpt) borderClass = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                              if (isSelectedOpt && !isCorrectOpt) borderClass = 'border-red-500 bg-red-50 text-red-900 font-bold';

                              return (
                                <div key={oIdx} className={`p-2 rounded-lg border ${borderClass} flex items-center justify-between`}>
                                  <span>{opt}</span>
                                  {isCorrectOpt && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                                  {isSelectedOpt && !isCorrectOpt && <X className="w-3.5 h-3.5 text-red-600" />}
                                </div>
                              );
                            })}
                          </div>

                          {/* Explanation */}
                          <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1.5 border border-slate-100">
                            <span className="font-bold text-slate-700">Explanation:</span>
                            <p className="text-slate-600 leading-relaxed font-sans">{q.original.explanation}</p>
                            {q.original.shortcut && (
                              <div className="text-[11px] font-mono text-amber-800 pt-1">
                                <span className="font-bold">Shortcut: </span>
                                {q.original.shortcut}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-TAB C: DAILY QUIZ */}
      {/* ===================================================================== */}
      {activeSubTab === 'daily' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-bold mb-2">
                <Calendar className="w-3.5 h-3.5" />
                <span>Deterministic Daily Seed • {todayStr}</span>
              </div>
              <h2 className="text-xl font-black text-slate-900">Daily Placement Aptitude Challenge</h2>
              <p className="text-xs text-slate-500 mt-1">
                Solve 10 curated questions daily across Quant, Logical, and Verbal. Maintain your streak to maximize placement readiness.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-4 py-2 bg-orange-500 text-white rounded-xl text-center shadow-xs">
                <div className="text-[10px] font-bold uppercase">Current Streak</div>
                <div className="text-xl font-black">{dailyStreak} Days</div>
              </div>
            </div>
          </div>

          {dailyQuizCompleted && dailySubmitted ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-xs text-center space-y-4 max-w-lg mx-auto">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">Today's Daily Challenge Completed!</h3>
                <p className="text-xs text-slate-500 mt-1">
                  You scored <span className="font-bold text-slate-900">{dailyScore} out of 10</span> ({dailyScore * 10}%). Streak recorded.
                </p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
                Come back tomorrow at midnight for a fresh batch of 10 placement questions.
              </div>
              <button
                onClick={() => {
                  setDailySubmitted(false);
                  setDailyIndex(0);
                  setDailyAnswers({});
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Retake Daily Challenge
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
              {/* Daily Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded border border-purple-200">
                  Question {dailyIndex + 1} of {dailyQuestions.length}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {dailyQuestions[dailyIndex].original.section} • {dailyQuestions[dailyIndex].original.topic}
                </span>
              </div>

              {/* DI view if any */}
              {renderDataInterpretationView(dailyQuestions[dailyIndex].original.data)}

              {/* Question Statement */}
              <div className="text-sm font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                {dailyQuestions[dailyIndex].original.question}
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                {dailyQuestions[dailyIndex].shuffledOptions.map((opt, oIdx) => {
                  const isSelected = dailyAnswers[dailyIndex] === oIdx;
                  return (
                    <button
                      key={oIdx}
                      onClick={() => handleDailySelectOption(oIdx)}
                      className={`w-full text-left p-3.5 rounded-xl border text-xs transition flex items-center gap-3 ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50 text-purple-900 font-bold shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                          isSelected ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  onClick={() => setDailyIndex((p) => Math.max(0, p - 1))}
                  disabled={dailyIndex === 0}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>

                {dailyIndex < dailyQuestions.length - 1 ? (
                  <button
                    onClick={() => setDailyIndex((p) => p + 1)}
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-xs"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    onClick={handleDailySubmit}
                    disabled={Object.keys(dailyAnswers).length < dailyQuestions.length}
                    className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs disabled:opacity-50"
                  >
                    Submit Daily Quiz
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-TAB D: MY PERFORMANCE & WEAK TOPIC DETECTION */}
      {/* ===================================================================== */}
      {activeSubTab === 'performance' && (
        <div className="space-y-6">
          {/* Header Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-400 uppercase">Total Questions Attempted</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{performanceAnalytics.totalAttempted}</div>
              <div className="text-[11px] text-slate-500 mt-1">Across practice, mocks &amp; daily quizzes</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-400 uppercase">Overall Accuracy</div>
              <div className="text-2xl font-black text-purple-600 mt-1">
                {performanceAnalytics.totalAttempted > 0
                  ? Math.round((performanceAnalytics.totalCorrect / performanceAnalytics.totalAttempted) * 100)
                  : 0}
                %
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {performanceAnalytics.totalCorrect} / {performanceAnalytics.totalAttempted} correct answers
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-400 uppercase">Tests Logged</div>
              <div className="text-2xl font-black text-emerald-600 mt-1">{history.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">Persisted in local audit trail</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-400 uppercase">Weak Topics Detected</div>
              <div className="text-2xl font-black text-red-600 mt-1">{performanceAnalytics.weakTopics.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">Accuracy &lt; 60% threshold</div>
            </div>
          </div>

          {/* RECOMMENDED REVISION PLAN (Weakest Topics First) */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                  Targeted Remediation Engine
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  Recommended Revision Plan (Priority Weak Topics)
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-semibold">Ordered by lowest accuracy</span>
            </div>

            {performanceAnalytics.weakTopics.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                <div className="font-bold text-slate-800">No weak topics currently flagged!</div>
                <p>All attempted topics meet or exceed the 60% placement benchmark threshold.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {performanceAnalytics.weakTopics.map((item, idx) => {
                  const matchingFormula = APTITUDE_FORMULAS.find((f) => f.topic === item.topic);
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-red-200 bg-red-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-red-700 bg-red-100 px-2 py-0.5 rounded">
                            Priority #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{item.topic}</span>
                          <span className="text-[11px] text-slate-500">({item.section})</span>
                        </div>
                        <div className="text-xs text-slate-600">
                          Current Accuracy: <span className="font-bold text-red-700">{item.accuracy}%</span> ({item.correct}/{item.total} correct)
                        </div>
                        {matchingFormula && (
                          <div className="text-[11px] text-slate-500 font-mono mt-1">
                            Key Rule: {matchingFormula.title}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleJumpToTopicPractice(item.topic, item.section)}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-xs transition flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <span>Practice {item.topic} Now</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section Accuracy Summary */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Sectional Proficiency Index
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {APTITUDE_SECTIONS.map((sec) => {
                const sData = performanceAnalytics.sectionTotals[sec];
                const pct = sData.total > 0 ? Math.round((sData.correct / sData.total) * 100) : 0;
                return (
                  <div key={sec} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="text-xs font-bold text-slate-800">{sec}</div>
                    <div className="text-xl font-black text-slate-900">
                      {pct}% <span className="text-[11px] text-slate-400 font-normal">({sData.correct}/{sData.total})</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-purple-600' : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Attempt History Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Assessment Attempt Audit Log ({history.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 uppercase text-[10px] font-bold text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Date &amp; Time</th>
                    <th className="py-2.5 px-3">Assessment Type</th>
                    <th className="py-2.5 px-3">Section Scope</th>
                    <th className="py-2.5 px-3">Questions</th>
                    <th className="py-2.5 px-3">Score %</th>
                    <th className="py-2.5 px-3">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-slate-500">{rec.timestamp}</td>
                      <td className="py-3 px-3 font-bold text-slate-900">{rec.title}</td>
                      <td className="py-3 px-3 text-slate-600">{rec.section}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {rec.correctAnswers} / {rec.totalQuestions}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            rec.scorePct >= 75
                              ? 'bg-emerald-100 text-emerald-800'
                              : rec.scorePct >= 50
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {rec.scorePct}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        {Math.floor(rec.timeSpentSeconds / 60)}m {rec.timeSpentSeconds % 60}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-TAB E: FORMULA & TRICKS SHEET */}
      {/* ===================================================================== */}
      {activeSubTab === 'formulas' && (
        <div className="space-y-6">
          {/* Search & Filter Header */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search formulas, concepts, shortcuts (e.g. CI - SI, alligation, speed)..."
                  value={formulaSearchQuery}
                  onChange={(e) => setFormulaSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Section Filter Pills */}
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                {(['All', 'Quantitative', 'Logical Reasoning', 'Verbal Ability', 'Data Interpretation'] as const).map(
                  (sec) => (
                    <button
                      key={sec}
                      onClick={() => setFormulaSectionFilter(sec)}
                      className={`px-3 py-1.5 rounded-lg border transition ${
                        formulaSectionFilter === sec
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {sec}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Formulas Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredFormulas.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-purple-300 transition space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                      {item.section} • {item.topic}
                    </span>

                    <button
                      onClick={() => handleCopyFormula(item.id, `${item.title}\n${item.formula}\nShortcut: ${item.shortcut}`)}
                      className="text-slate-400 hover:text-slate-700 p-1 transition"
                      title="Copy Formula & Shortcut"
                    >
                      {copiedFormulaId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>

                  {/* Formula Box */}
                  <pre className="p-3 bg-slate-950 text-purple-300 rounded-lg text-xs font-mono whitespace-pre-wrap leading-relaxed">
                    {item.formula}
                  </pre>

                  {/* Shortcut Callout */}
                  <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900">
                    <span className="font-bold">Shortcut / Trick: </span>
                    {item.shortcut}
                  </div>

                  {/* Example */}
                  <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-800">Example: </span>
                    {item.example}
                  </div>
                </div>

                {item.keyPoints && item.keyPoints.length > 0 && (
                  <ul className="list-disc pl-4 text-[11px] text-slate-500 space-y-0.5 pt-2 border-t border-slate-100">
                    {item.keyPoints.map((pt, pIdx) => (
                      <li key={pIdx}>{pt}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* GEMINI AI EXPLANATION MODAL */}
      {/* ===================================================================== */}
      {aiExplanationText && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h3 className="text-base font-bold text-slate-900">AI Placement Tutor Breakdown</h3>
              </div>
              <button onClick={() => setAiExplanationText(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs text-slate-800 leading-relaxed font-sans">
              <pre className="font-sans whitespace-pre-wrap bg-slate-50 p-4 rounded-xl border border-slate-200">
                {aiExplanationText}
              </pre>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setAiExplanationText(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800"
              >
                Close Explanation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
