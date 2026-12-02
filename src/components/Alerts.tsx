/**
 * EmployIQ – Job Alerts & Deterministic System Notifications
 * Generated from authentic application statuses, roadmap milestones, and profile health.
 * Persists read/dismissed flags safely under 'employiq_alerts' in localStorage.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  CheckCircle2,
  Check,
  ChevronRight,
  Trash2,
  Filter,
  Layers,
  CheckSquare,
  Briefcase,
  User,
  Building2,
  Clock
} from 'lucide-react';
import {
  JobAlert,
  syncAndGetAlerts,
  markAlertAsRead,
  markAllAlertsAsRead,
  dismissAlertItem
} from '../utils/alerts';

interface AlertsProps {
  applications: any[];
  roadmapTasks: any[];
  profile: any;
  onNavigateTab: (tab: string) => void;
  onAlertsChange?: () => void;
}

export default function Alerts({
  applications,
  roadmapTasks,
  profile,
  onNavigateTab,
  onAlertsChange
}: AlertsProps) {
  const [alerts, setAlerts] = useState<JobAlert[]>([]);
  const [filterType, setFilterType] = useState<string>('All');

  const refreshAlerts = () => {
    const list = syncAndGetAlerts(applications, roadmapTasks, profile);
    setAlerts(list);
    if (onAlertsChange) onAlertsChange();
  };

  useEffect(() => {
    refreshAlerts();
  }, [applications, roadmapTasks, profile]);

  const handleMarkRead = (id: string) => {
    const updated = markAlertAsRead(id);
    setAlerts(updated);
    if (onAlertsChange) onAlertsChange();
  };

  const handleMarkAllRead = () => {
    const updated = markAllAlertsAsRead();
    setAlerts(updated);
    if (onAlertsChange) onAlertsChange();
  };

  const handleDismiss = (id: string) => {
    const updated = dismissAlertItem(id);
    setAlerts(updated);
    if (onAlertsChange) onAlertsChange();
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (filterType === 'All') return true;
      if (filterType === 'Unread') return !a.read;
      return a.type === filterType;
    });
  }, [alerts, filterType]);

  const { todayAlerts, earlierAlerts } = useMemo(() => {
    const todayList: JobAlert[] = [];
    const earlierList: JobAlert[] = [];
    filteredAlerts.forEach((item) => {
      if (item.createdAt === todayStr || item.createdAt.includes('Today') || item.createdAt.includes('Just now')) {
        todayList.push(item);
      } else {
        earlierList.push(item);
      }
    });
    return { todayAlerts: todayList, earlierAlerts: earlierList };
  }, [filteredAlerts, todayStr]);

  const unreadCount = alerts.filter((a) => !a.read).length;

  const getTypeIcon = (type: JobAlert['type']) => {
    switch (type) {
      case 'Applications':
        return <Layers className="w-4 h-4 text-purple-600" />;
      case 'Roadmap':
        return <CheckSquare className="w-4 h-4 text-emerald-600" />;
      case 'Jobs':
        return <Briefcase className="w-4 h-4 text-purple-600" />;
      case 'Profile':
        return <User className="w-4 h-4 text-amber-600" />;
      case 'Schemes':
        return <Building2 className="w-4 h-4 text-slate-700" />;
      default:
        return <Bell className="w-4 h-4 text-purple-600" />;
    }
  };

  const renderAlertCard = (alert: JobAlert) => {
    return (
      <div
        key={alert.id}
        className={`p-4 rounded-xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
          alert.read
            ? 'bg-white border-slate-200 text-slate-600'
            : 'bg-purple-50/40 border-purple-200 text-slate-900 shadow-xs'
        }`}
      >
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-xs shrink-0 mt-0.5">
            {getTypeIcon(alert.type)}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-900 leading-snug">{alert.title}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                {alert.type}
              </span>
              {!alert.read && (
                <span className="w-2 h-2 rounded-full bg-purple-600 shrink-0" title="Unread" />
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{alert.message}</p>
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <Clock className="w-3 h-3" />
              <span>{alert.createdAt}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            onClick={() => onNavigateTab(alert.targetTab)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <span>Go to {alert.type}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {!alert.read && (
            <button
              onClick={() => handleMarkRead(alert.id)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs transition cursor-pointer"
              title="Mark as read"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => handleDismiss(alert.id)}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-400 text-xs transition cursor-pointer"
            title="Dismiss notification"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-bold mb-2">
            <Bell className="w-3.5 h-3.5" />
            <span>Operational Placement Alerts</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Notifications &amp; Job Alerts</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time actionable alerts generated from your application timelines, roadmap milestones, and verified skill gaps.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Mark All as Read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['All', 'Unread', 'Applications', 'Roadmap', 'Jobs'] as string[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterType(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
              filterType === tab
                ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab}
            {tab === 'Unread' && unreadCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-purple-700 text-white text-[10px]">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Alerts Groups */}
      <div className="space-y-6">
        {/* Today Group */}
        {todayAlerts.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <span>Today</span>
              <span className="px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 text-[10px]">
                {todayAlerts.length}
              </span>
            </h2>
            <div className="space-y-3">
              {todayAlerts.map((a) => renderAlertCard(a))}
            </div>
          </div>
        )}

        {/* Earlier Group */}
        {earlierAlerts.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <span>Earlier</span>
              <span className="px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 text-[10px]">
                {earlierAlerts.length}
              </span>
            </h2>
            <div className="space-y-3">
              {earlierAlerts.map((a) => renderAlertCard(a))}
            </div>
          </div>
        )}

        {filteredAlerts.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-xs">
            No active alerts matching the selected filter.
          </div>
        )}
      </div>
    </div>
  );
}
