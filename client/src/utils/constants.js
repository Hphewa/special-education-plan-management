import { routePaths } from '../routes/routePaths';

export const appNavigation = [
  {
    label: 'Dashboard',
    shortLabel: 'DB',
    description: 'Snapshot and quick actions',
    path: routePaths.dashboard,
    roles: ['ADMIN', 'TEACHER', 'PARENT'],
  },
  {
    label: 'Students',
    shortLabel: 'ST',
    description: 'Profiles, support, and records',
    path: routePaths.students,
    roles: ['ADMIN', 'TEACHER', 'PARENT'],
  },
  {
    label: 'IEP',
    shortLabel: 'IP',
    description: 'Plans, goals, and milestones',
    path: routePaths.iep,
    roles: ['ADMIN', 'TEACHER', 'PARENT'],
  },
  {
    label: 'Activities',
    shortLabel: 'AC',
    description: 'Learning tasks and assignments',
    path: routePaths.activities,
    roles: ['ADMIN', 'TEACHER'],
  },
  {
    label: 'Reviews',
    shortLabel: 'RV',
    description: 'Meetings, notes, and outcomes',
    path: routePaths.reviews,
    roles: ['ADMIN', 'TEACHER', 'PARENT'],
  },
  {
    label: 'Payments',
    shortLabel: 'PY',
    description: 'Billing, slips, and approvals',
    path: routePaths.payments,
    roles: ['ADMIN', 'PARENT'],
  },
];

export const routeTitles = {
  [routePaths.dashboard]: 'Dashboard',
  [routePaths.students]: 'Students',
  [routePaths.iep]: 'IEP Plans',
  [routePaths.activities]: 'Activities',
  [routePaths.reviews]: 'Reviews',
  [routePaths.payments]: 'Payments',
};
