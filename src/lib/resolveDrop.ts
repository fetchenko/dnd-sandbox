import type { ContainerId, SandboxTask } from "../types";
import { getSiblings } from "./position";

export interface DroppableData {
  type?: "container" | "task" | "subtask";
  kind?: "root" | "subtasks";
  parentId?: string;
  sortable?: any;
}

export interface DropTarget {
  container: ContainerId;
  index: number;
}

/**
 * Given the id of the thing currently under the pointer (`overId`) and its
 * dnd-kit `data.current`, figures out which container it belongs to and
 * what index the active item should land at within that container.
 */
export function resolveDropTarget(
  activeId: string,
  overId: string,
  overData: DroppableData | undefined,
  tasks: SandboxTask[],
): DropTarget | null {
  if (!overData?.type) return null;

  let container: ContainerId;
  if (overData.type === "container") {
    container =
      overData.kind === "root"
        ? { type: "root" }
        : { type: "subtasks", parentId: overData.parentId! };
  } else if (overData.type === "task") {
    container = { type: "root" };
  } else {
    // overData.type === 'subtask'
    container = { type: "subtasks", parentId: overData.parentId! };
  }

  const siblings = getSiblings(tasks, container).filter(
    (t) => t.id !== activeId,
  );
  const index = siblings.findIndex((t) => t.id === overId);

  return { container, index: index === -1 ? siblings.length : index };
}
