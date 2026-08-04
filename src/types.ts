export type SandboxTask = {
  id: string;
  /** null = top-level task. Mirrors the real app's parentTaskId. */
  parentId: string | null;
  title: string;
  /** Lexicographic fractional index, scoped to siblings sharing the same parentId. */
  position: string;
  /** Mock content so cards render at varying, realistic heights. */
  notes?: string;
};

/** The two "container" kinds a draggable can be dropped into. */
export type ContainerId =
  | { type: 'root' }
  | { type: 'subtasks'; parentId: string };

export function containerIdToString(id: ContainerId): string {
  return id.type === 'root' ? 'root' : `subtasks:${id.parentId}`;
}

export function parseContainerId(raw: string): ContainerId {
  if (raw === 'root') return { type: 'root' };
  const parentId = raw.replace('subtasks:', '');
  return { type: 'subtasks', parentId };
}
