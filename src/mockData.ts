import type { SandboxTask } from './types';

// Deliberately variable-length titles/notes so cards render at different
// heights — this is the scenario that breaks naive drag-and-drop
// implementations that assume uniform row height.
export const initialTasks: SandboxTask[] = [
  { id: 'p1', parentId: null, title: 'Plan Q3 roadmap', position: 'a0' },
  {
    id: 's1',
    parentId: 'p1',
    title: 'Draft goals doc',
    position: 'a0',
    notes:
      'Include a section on cross-team dependencies and a rough timeline for each initiative, since leadership asked for that last time.',
  },
  { id: 's2', parentId: 'p1', title: 'Review with leads', position: 'a1' },

  { id: 'p2', parentId: null, title: 'Ship search feature', position: 'a1' },
  { id: 's3', parentId: 'p2', title: 'Write tests', position: 'a0' },

  {
    id: 'p3',
    parentId: null,
    title: 'Fix onboarding drop-off',
    position: 'a2',
    notes: 'Funnel data shows most users bail on step 2.',
  },
  // p3 starts with zero subtasks — exercises the empty-container drop zone.

  { id: 'p4', parentId: null, title: 'Renew SSL certs', position: 'a3' },
  { id: 's4', parentId: 'p4', title: 'Staging', position: 'a0' },
  { id: 's5', parentId: 'p4', title: 'Production', position: 'a1' },
  {
    id: 's6',
    parentId: 'p4',
    title: 'Update runbook',
    position: 'a2',
    notes:
      'Document the rotation steps in Confluence so the on-call engineer next quarter does not have to reverse-engineer this again.',
  },
];
