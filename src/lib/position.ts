import { generateKeyBetween } from "fractional-indexing";

import type { ContainerId, SandboxTask } from "../types";
import type { DragOverEvent } from "@dnd-kit/core";

/** All tasks belonging to a container (root list, or one parent's subtasks), sorted by position. */
export function getSiblings(
  tasks: SandboxTask[],
  container: ContainerId,
): SandboxTask[] {
  const parentId = container.type === "root" ? null : container.parentId;
  return tasks
    .filter((t) => t.parentId === parentId)
    .sort((a, b) =>
      a.position < b.position ? -1 : a.position > b.position ? 1 : 0,
    );
}

/**
 * Which container a task currently belongs to, based on committed state.
 */
export function containerOf(task: SandboxTask): ContainerId {
  return task.parentId == null
    ? { type: "root" }
    : { type: "subtasks", parentId: task.parentId };
}

/**
 * True if `container` is where `task` already lives. App.tsx uses this to
 * decide whether a drag-over move is safe to apply live (same container —
 * ordinary reordering, no mount/unmount involved) or must wait for drop
 * (a different container — reparenting, which unmounts/remounts across
 * React parents and is the thing that produced repeated infinite-loop
 * crashes when applied on every hover frame).
 */
export function isSameContainer(
  task: SandboxTask,
  container: ContainerId,
): boolean {
  const current = containerOf(task);
  if (current.type !== container.type) return false;
  if (current.type === "root") return true;
  return (
    current.parentId ===
    (container as { type: "subtasks"; parentId: string }).parentId
  );
}

/**
 * Computes the position a task should have if inserted at `index` among
 * `siblings` (siblings must already exclude the dragged task, and must
 * already be sorted by position).
 */
export function computePositionForIndex(
  siblings: SandboxTask[],
  index: number,
): string {
  const clamped = Math.max(0, Math.min(index, siblings.length));
  const before = siblings[clamped - 1]?.position ?? null;
  const after = siblings[clamped] ?? null;
  return generateKeyBetween(before, after?.position ?? null);
}

/**
 * Returns a NEW tasks array with `taskId` moved to `targetIndex` within
 * `targetContainer`. Pure — no dnd-kit, no DOM, fully unit-testable.
 *
 * If the move is a no-op (task already sits at that exact spot), the
 * original array reference is returned unchanged, so callers can use
 * reference equality to skip redundant renders/writes.
 */
export function moveTask(
  tasks: SandboxTask[],
  taskId: string,
  targetContainer: ContainerId,
  targetIndex: number,
): SandboxTask[] {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return tasks;

  const targetParentId =
    targetContainer.type === "root" ? null : targetContainer.parentId;

  // A task can never become its own subtask, directly or transitively.
  if (targetParentId != null && isDescendantOf(tasks, targetParentId, taskId)) {
    return tasks;
  }
  if (targetParentId === taskId) return tasks;

  const siblings = getSiblings(tasks, targetContainer).filter(
    (t) => t.id !== taskId,
  );
  const newPosition = computePositionForIndex(siblings, targetIndex);

  if (task.parentId === targetParentId && task.position === newPosition) {
    return tasks; // no-op
  }

  const mappedTasks = tasks.map((t) =>
    t.id === taskId
      ? { ...t, parentId: targetParentId, position: newPosition }
      : t,
  );
  return [...mappedTasks];
}

/** True if `maybeAncestorId` is `taskId` or one of its ancestors. Guards against cycles. */
function isDescendantOf(
  tasks: SandboxTask[],
  candidateId: string,
  taskId: string,
): boolean {
  let current = tasks.find((t) => t.id === candidateId);
  while (current) {
    if (current.id === taskId) return true;
    current = current.parentId
      ? tasks.find((t) => t.id === current!.parentId)
      : undefined;
  }
  return false;
}

export function calculateDropIndex(
  items: string[],
  overId: string,
  event: DragOverEvent,
) {
  const overIndex = items.indexOf(overId);

  if (overIndex === -1) {
    return items.length;
  }

  const rect = event.active.rect.current.translated;

  const overRect = event.active.data.current?.rect;

  if (!rect || !overRect) {
    return overIndex;
  }

  const pointerY =
    event.activatorEvent instanceof PointerEvent
      ? event.activatorEvent.clientY
      : 0;

  const middle = overRect.top + overRect.height / 2;

  if (pointerY > middle) {
    return overIndex + 1;
  }

  return overIndex;
}
