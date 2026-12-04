import { LayoutDashboard, Briefcase, Settings, PlusCircle, FileText } from 'lucide-react';
import { ADMIN, EMPLOYER, JOB_SEEKER } from '../../constants/roles';

// Menu items for each role (used by the sidebar and the mobile drawer).
export function getNavItems(role) {
  if (role === ADMIN) {
    return [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Admin dashboard' },
      { to: '/jobs/create', icon: PlusCircle, label: 'Post a job' },
      { to: '/jobs/my-jobs', icon: FileText, label: 'My jobs' },
      { to: '/jobs', icon: Briefcase, label: 'All open jobs' },
      { to: '/settings', icon: Settings, label: 'Settings' },
    ];
  }
  if (role === EMPLOYER) {
    return [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/jobs/create', icon: PlusCircle, label: 'Post a job' },
      { to: '/jobs/my-jobs', icon: Briefcase, label: 'My jobs' },
      { to: '/settings', icon: Settings, label: 'Settings' },
    ];
  }
  if (role === JOB_SEEKER) {
    return [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/jobs', icon: Briefcase, label: 'Jobs' },
      { to: '/applications/my-applications', icon: FileText, label: 'My applications' },
      { to: '/settings', icon: Settings, label: 'Settings' },
    ];
  }
  return [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/jobs', icon: Briefcase, label: 'Jobs' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];
}
