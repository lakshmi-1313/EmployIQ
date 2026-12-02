/**
 * EmployIQ – Progress Badges & Achievements Dashboard Card
 * Computes verifiable placement milestones from candidate state and assessments.
 * Tracks daily visit streak safely under 'employiq_badges'.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  Lock,
  Flame,
  Star,
  FileText,
  User,
  CheckSquare,
  Layers,
  Video,
  GraduationCap,
  Building2,
  Send,
  Zap
} from 'lucide-react';

interface ProgressBadgesProps {
  profile: {
    name: string;
    skills: string[];
    projects: string[];
    isComplete?: boolean;
  };
  roadmapTasks: Array<{
    id: string;
    status: string;
  }>;
  applications: Array<{
    id: string;
  }>;
  interviewAttempts: Array<{
    id: string;
    score: number;
  }>;
}

interface BadgeItem {
  id: string;
  name: string;
  howToEarn: string;
  icon: React.ElementType;
  unlocked: boolean;
  progressText?: string;
  progressPct?: number;
}

const STORAGE_BADGES_KEY = 'employiq_badges';

export default function ProgressBadges({
  profile,
  roadmapTasks,
  applications,
  interviewAttempts,
}: ProgressBadgesProps) {
  // Streak State
  const [streak, setStreak] = useState<number>(1);

  useEffect(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem(STORAGE_BADGES_KEY);
      let data: { lastDate: string; streak: number } = { lastDate: '', streak: 1 };

      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          // ignore
        }
      }

      if (data.lastDate === today) {
        setStreak(data.streak || 1);
      } else {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        let newStreak = 1;
        if (data.lastDate === yesterday) {
          newStreak = (data.streak || 1) + 1;
        }
        setStreak(newStreak);
        localStorage.setItem(
          STORAGE_BADGES_KEY,
          JSON.stringify({ lastDate: today, streak: newStreak })
        );
      }
    } catch (err) {
      console.warn('Could not update streak:', err);
    }
  }, []);

  // External assessment history and saved schemes check
  const assessStats = useMemo(() => {
    try {
      const raw = localStorage.getItem('nsep_assess_history');
      if (!raw) return { count: 0, highScored: false };
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        const highScored = list.some((item: any) => item.score >= 80);
        return { count: list.length, highScored };
      }
    } catch {
      // ignore
    }
    return { count: 0, highScored: false };
  }, []);

  const savedSchemesCount = useMemo(() => {
    try {
      const raw = localStorage.getItem('employiq_schemes_saved');
      if (!raw) return 0;
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list.length : 0;
    } catch {
      return 0;
    }
  }, []);

  const lettersCount = useMemo(() => {
    try {
      return parseInt(localStorage.getItem('employiq_letters_count') || '0', 10);
    } catch {
      return 0;
    }
  }, []);

  // Compute all 12 Badges
  const badges: BadgeItem[] = useMemo(() => {
    const completedRoadmapCount = roadmapTasks.filter((t) => t.status === 'Completed').length;
    const totalRoadmap = Math.max(roadmapTasks.length, 1);
    const roadmapPct = Math.round((completedRoadmapCount / totalRoadmap) * 100);

    return [
      {
        id: 'badge-profile',
        name: 'Profile Starter',
        howToEarn: 'Fill profile with name and verified technical skills',
        icon: User,
        unlocked: (profile.skills?.length || 0) >= 5 && Boolean(profile.name),
        progressText: `${profile.skills?.length || 0}/5 skills`,
        progressPct: Math.min(100, Math.round(((profile.skills?.length || 0) / 5) * 100)),
      },
      {
        id: 'badge-resume',
        name: 'Resume Ready',
        howToEarn: 'Document 3 architectural projects in portfolio',
        icon: FileText,
        unlocked: (profile.projects?.length || 0) >= 3,
        progressText: `${profile.projects?.length || 0}/3 projects`,
        progressPct: Math.min(100, Math.round(((profile.projects?.length || 0) / 3) * 100)),
      },
      {
        id: 'badge-roadmap-rookie',
        name: 'Roadmap Rookie',
        howToEarn: 'Complete first Learning Roadmap milestone',
        icon: CheckSquare,
        unlocked: completedRoadmapCount >= 1,
        progressText: `${completedRoadmapCount}/1 milestone`,
        progressPct: completedRoadmapCount >= 1 ? 100 : 0,
      },
      {
        id: 'badge-halfway',
        name: 'Halfway There',
        howToEarn: 'Reach 50% milestone completion on Learning Roadmap',
        icon: Zap,
        unlocked: roadmapPct >= 50,
        progressText: `${roadmapPct}% / 50%`,
        progressPct: Math.min(100, Math.round((roadmapPct / 50) * 100)),
      },
      {
        id: 'badge-roadmap-champ',
        name: 'Roadmap Champion',
        howToEarn: 'Complete 100% of Learning Roadmap milestones',
        icon: Award,
        unlocked: roadmapPct === 100,
        progressText: `${roadmapPct}% / 100%`,
        progressPct: roadmapPct,
      },
      {
        id: 'badge-first-app',
        name: 'First Application',
        howToEarn: 'Log your first corporate job application in tracker',
        icon: Layers,
        unlocked: applications.length >= 1,
        progressText: `${applications.length}/1 tracked`,
        progressPct: applications.length >= 1 ? 100 : 0,
      },
      {
        id: 'badge-pipeline',
        name: 'Pipeline Builder',
        howToEarn: 'Maintain 3 or more active target applications',
        icon: Star,
        unlocked: applications.length >= 3,
        progressText: `${applications.length}/3 tracked`,
        progressPct: Math.min(100, Math.round((applications.length / 3) * 100)),
      },
      {
        id: 'badge-interview-ready',
        name: 'Interview Ready',
        howToEarn: 'Complete a simulated mock interview evaluation',
        icon: Video,
        unlocked: interviewAttempts.length >= 1,
        progressText: `${interviewAttempts.length}/1 completed`,
        progressPct: interviewAttempts.length >= 1 ? 100 : 0,
      },
      {
        id: 'badge-quiz-taker',
        name: 'Quiz Taker',
        howToEarn: 'Complete at least 1 aptitude test in Assessments',
        icon: GraduationCap,
        unlocked: assessStats.count >= 1,
        progressText: `${assessStats.count}/1 tests`,
        progressPct: assessStats.count >= 1 ? 100 : 0,
      },
      {
        id: 'badge-aptitude-ace',
        name: 'Aptitude Ace',
        howToEarn: 'Score 80% or higher on an Aptitude Assessment',
        icon: Star,
        unlocked: assessStats.highScored,
        progressText: assessStats.highScored ? 'Achieved 80%+' : 'Target: >= 80%',
        progressPct: assessStats.highScored ? 100 : 0,
      },
      {
        id: 'badge-scheme-explorer',
        name: 'Scheme Explorer',
        howToEarn: 'Bookmark a government scheme or internship',
        icon: Building2,
        unlocked: savedSchemesCount >= 1,
        progressText: `${savedSchemesCount}/1 saved`,
        progressPct: savedSchemesCount >= 1 ? 100 : 0,
      },
      {
        id: 'badge-letter-writer',
        name: 'Letter Writer',
        howToEarn: 'Generate a cover letter or recruiter outreach message',
        icon: Send,
        unlocked: lettersCount >= 1,
        progressText: `${lettersCount}/1 generated`,
        progressPct: lettersCount >= 1 ? 100 : 0,
      },
    ];
  }, [profile, roadmapTasks, applications, interviewAttempts, assessStats, savedSchemesCount, lettersCount]);

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const totalBadges = badges.length;
  const overallPct = Math.round((unlockedCount / totalBadges) * 100);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-600" />
            <h2 className="text-lg font-bold text-slate-900">Your Achievements</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Earn official badges by progressing through your candidate roadmap, completing tests, and tracking opportunities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Daily Streak Counter */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
            <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
            <span>{streak} Day Streak</span>
          </div>

          {/* Unlocked Metric */}
          <div className="text-right">
            <div className="text-xs font-bold text-slate-800">
              <span className="text-purple-700 text-sm font-black">{unlockedCount}</span> of {totalBadges} Unlocked
            </div>
            <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-purple-600 transition-all duration-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Badges Grid (12 Badges) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {badges.map((b) => {
          const Icon = b.icon;
          return (
            <div
              key={b.id}
              className={`p-3.5 rounded-xl border flex flex-col justify-between text-center transition ${
                b.unlocked
                  ? 'bg-white border-purple-200 shadow-xs hover:border-purple-400'
                  : 'bg-slate-50/60 border-slate-200 opacity-60'
              }`}
            >
              <div>
                {/* Icon Badge */}
                <div className="mx-auto w-10 h-10 rounded-full flex items-center justify-center mb-2.5 relative">
                  <div
                    className={`w-full h-full rounded-full flex items-center justify-center ${
                      b.unlocked
                        ? 'bg-purple-100 text-purple-700 border border-purple-200'
                        : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {b.unlocked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 bg-white rounded-full absolute -top-0.5 -right-0.5" />
                  ) : (
                    <Lock className="w-3 h-3 text-slate-400 bg-slate-100 rounded-full p-0.5 absolute -top-0.5 -right-0.5" />
                  )}
                </div>

                <div className="font-bold text-xs text-slate-900 leading-tight mb-1">{b.name}</div>
                <p className="text-[10px] text-slate-500 leading-tight">{b.howToEarn}</p>
              </div>

              {/* Progress Bar & Status */}
              <div className="mt-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold mb-1">
                  <span>{b.progressText}</span>
                  <span>{b.unlocked ? 'Earned' : 'Locked'}</span>
                </div>
                <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${b.unlocked ? 'bg-emerald-500' : 'bg-slate-300'}`}
                    style={{ width: `${b.progressPct || 0}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
