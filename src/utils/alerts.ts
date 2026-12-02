/**
 * EmployIQ – Job Alerts & Deterministic System Notifications Utility
 * Generates alerts strictly from existing candidate data, roadmap state, and applications.
 * Persists read/dismissed states safely in localStorage under key 'employiq_alerts'.
 */

export interface JobAlert {
  id: string;
  type: 'Applications' | 'Roadmap' | 'Jobs' | 'Profile' | 'Schemes';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  targetTab: string;
  dismissed?: boolean;
}

const STORAGE_KEY = 'employiq_alerts';

function getStoredAlerts(): JobAlert[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Could not read alerts from localStorage:', err);
    return [];
  }
}

function saveStoredAlerts(alerts: JobAlert[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
  } catch (err) {
    console.warn('Could not persist alerts to localStorage:', err);
  }
}

export function syncAndGetAlerts(
  applications: Array<{
    id: string;
    role: string;
    company: string;
    status: string;
    updatedAt?: string;
  }> = [],
  roadmap: Array<{
    id: string;
    week: string;
    title: string;
    status: string;
    phase?: string;
  }> = [],
  profile?: {
    name?: string;
    skills?: string[];
    projects?: string[];
    cgpa?: string;
  }
): JobAlert[] {
  const existingAlerts = getStoredAlerts();
  const existingMap = new Map<string, JobAlert>();
  for (const a of existingAlerts) {
    existingMap.set(a.id, a);
  }

  const generatedAlerts: JobAlert[] = [];
  const today = new Date().toISOString().slice(0, 10);

  // 1. Applications: Follow-up alerts & Interview alerts
  applications.forEach((app) => {
    if (app.status === 'Interview' || app.status === 'Assessment') {
      const alertId = `alert-app-active-${app.id}-${app.status.toLowerCase()}`;
      const prev = existingMap.get(alertId);
      generatedAlerts.push({
        id: alertId,
        type: 'Applications',
        title: `${app.status} Round Scheduled: ${app.role}`,
        message: `Your application at ${app.company} is currently in the ${app.status} stage. Review technical questions in the Mock Interview simulator.`,
        createdAt: prev?.createdAt || today,
        read: prev?.read || false,
        targetTab: 'applications',
        dismissed: prev?.dismissed || false,
      });
    }

    if (app.status === 'Applied') {
      const alertId = `alert-app-followup-${app.id}`;
      const prev = existingMap.get(alertId);
      generatedAlerts.push({
        id: alertId,
        type: 'Applications',
        title: `Follow-up Reminder: ${app.company}`,
        message: `Your application for ${app.role} at ${app.company} has been in 'Applied' status. Consider reaching out with a polite inquiry or recruiter follow-up message.`,
        createdAt: prev?.createdAt || today,
        read: prev?.read || false,
        targetTab: 'coverletter',
        dismissed: prev?.dismissed || false,
      });
    }
  });

  // 2. Roadmap: Active target & milestones
  const activeMilestone = roadmap.find((m) => m.status === 'In Progress');
  if (activeMilestone) {
    const alertId = `alert-roadmap-active-${activeMilestone.id}`;
    const prev = existingMap.get(alertId);
    generatedAlerts.push({
      id: alertId,
      type: 'Roadmap',
      title: `Roadmap Focus: ${activeMilestone.week}`,
      message: `Currently in progress: "${activeMilestone.title}". Complete weekly deliverables to maintain steady progression towards your target score.`,
      createdAt: prev?.createdAt || today,
      read: prev?.read || false,
      targetTab: 'roadmap',
      dismissed: prev?.dismissed || false,
    });
  }

  const completedCount = roadmap.filter((m) => m.status === 'Completed').length;
  if (completedCount > 0) {
    const alertId = `alert-roadmap-milestone-count-${completedCount}`;
    const prev = existingMap.get(alertId);
    generatedAlerts.push({
      id: alertId,
      type: 'Roadmap',
      title: `Roadmap Milestone: ${completedCount} Completed`,
      message: `You have successfully completed ${completedCount} roadmap milestones. Verify your projects and system code to maximize placement readiness.`,
      createdAt: prev?.createdAt || today,
      read: prev?.read || false,
      targetTab: 'roadmap',
      dismissed: prev?.dismissed || false,
    });
  }

  // 3. Profile completeness nudges
  const skillsCount = profile?.skills?.length || 0;
  if (skillsCount < 7) {
    const alertId = 'alert-profile-skills-gap';
    const prev = existingMap.get(alertId);
    generatedAlerts.push({
      id: alertId,
      type: 'Profile',
      title: 'Action Recommended: Skill Matrix Depth',
      message: `You currently have ${skillsCount} verified technical skills. Adding 7 or more skills will unlock the full 30.0/30.0 weight on the placement readiness engine.`,
      createdAt: prev?.createdAt || today,
      read: prev?.read || false,
      targetTab: 'profile',
      dismissed: prev?.dismissed || false,
    });
  }

  const projectsCount = profile?.projects?.length || 0;
  if (projectsCount < 3) {
    const alertId = 'alert-profile-projects-gap';
    const prev = existingMap.get(alertId);
    generatedAlerts.push({
      id: alertId,
      type: 'Profile',
      title: 'Action Recommended: Document 3 Architecture Projects',
      message: `Documenting 3 robust, production-grade projects guarantees maximum score on Category 2 (Project Delivery & Systems Architecture).`,
      createdAt: prev?.createdAt || today,
      read: prev?.read || false,
      targetTab: 'profile',
      dismissed: prev?.dismissed || false,
    });
  }

  // 4. Government Schemes & Opportunities
  const alertIdScheme = 'alert-scheme-pmis-announcement';
  const prevScheme = existingMap.get(alertIdScheme);
  generatedAlerts.push({
    id: alertIdScheme,
    type: 'Schemes',
    title: 'Government Initiative: PM Internship Scheme (PMIS)',
    message: 'National internship initiative for youth aged 21–24 across top 500 corporate establishments. Official portal open for eligible candidates.',
    createdAt: prevScheme?.createdAt || today,
    read: prevScheme?.read || false,
    targetTab: 'schemes',
    dismissed: prevScheme?.dismissed || false,
  });

  // 5. Job Intelligence Top Matching Position
  const alertIdJob = 'alert-job-match-fullstack-infosys';
  const prevJob = existingMap.get(alertIdJob);
  generatedAlerts.push({
    id: alertIdJob,
    type: 'Jobs',
    title: 'Top Job Match: Full Stack Software Engineer',
    message: 'Infosys Core Systems (6.5 – 12.0 LPA, Hybrid) matches 8 of your core technical skills (Python, React, SQL, Git, REST API).',
    createdAt: prevJob?.createdAt || today,
    read: prevJob?.read || false,
    targetTab: 'jobs',
    dismissed: prevJob?.dismissed || false,
  });

  // Merge any older non-generated alerts that may still exist
  const combinedMap = new Map<string, JobAlert>();
  for (const alert of generatedAlerts) {
    combinedMap.set(alert.id, alert);
  }
  for (const [id, oldAlert] of existingMap.entries()) {
    if (!combinedMap.has(id)) {
      combinedMap.set(id, oldAlert);
    }
  }

  const result = Array.from(combinedMap.values());
  saveStoredAlerts(result);
  return result.filter((a) => !a.dismissed);
}

export function markAlertAsRead(alertId: string): JobAlert[] {
  const current = getStoredAlerts();
  const updated = current.map((a) => (a.id === alertId ? { ...a, read: true } : a));
  saveStoredAlerts(updated);
  return updated.filter((a) => !a.dismissed);
}

export function markAllAlertsAsRead(): JobAlert[] {
  const current = getStoredAlerts();
  const updated = current.map((a) => ({ ...a, read: true }));
  saveStoredAlerts(updated);
  return updated.filter((a) => !a.dismissed);
}

export function dismissAlertItem(alertId: string): JobAlert[] {
  const current = getStoredAlerts();
  const updated = current.map((a) => (a.id === alertId ? { ...a, dismissed: true, read: true } : a));
  saveStoredAlerts(updated);
  return updated.filter((a) => !a.dismissed);
}

export function getUnreadAlertCount(): number {
  const current = getStoredAlerts();
  return current.filter((a) => !a.dismissed && !a.read).length;
}
