import type { SandboxTask } from "../types";

/**
 * A task is visible if ITS OWN title matches, or any of its descendants'
 * titles match. (Not "or an ancestor matches" — we want a parent to stay
 * visible only because it's leading you to a real match underneath it,
 * not just because a sibling elsewhere matches.)
 *
 * Returns the full set of visible ids in one pass so callers can filter
 * both the root list and every subtask list against the same set.
 */
export function getVisibleTaskIds(
  tasks: SandboxTask[],
  query: string,
): Set<string> {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return new Set(tasks.map((t) => t.id));

  const childrenByParent = new Map<string | null, SandboxTask[]>();
  for (const t of tasks) {
    const list = childrenByParent.get(t.parentId) ?? [];
    list.push(t);
    childrenByParent.set(t.parentId, list);
  }

  const visible = new Set<string>();

  // Post-order so a parent can check whether any child already matched.
  function visit(task: SandboxTask): boolean {
    const children = childrenByParent.get(task.id) ?? [];
    let anyDescendantMatches = false;
    for (const child of children) {
      if (visit(child)) anyDescendantMatches = true;
    }

    const selfMatches = task.title.toLowerCase().includes(trimmed);
    const isVisible = selfMatches || anyDescendantMatches;
    if (isVisible) visible.add(task.id);
    return isVisible;
  }

  for (const t of childrenByParent.get(null) ?? []) {
    visit(t);
  }

  return visible;
}
