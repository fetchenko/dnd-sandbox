import {
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
} from "@dnd-kit/core";
import type { RefObject } from "react";

import type { DroppableData } from "./resolveDrop";

/**
 * Parent cards double as root-level sortable items AND wrap a nested
 * subtask droppable — their DOM rects overlap. Left to dnd-kit's default
 * collision detection, dragging a subtask near another parent's header
 * can resolve onto that parent's ROOT item instead of its subtask
 * container. We prevent that by scoping candidates to only the
 * containers/items that make sense for what's currently being dragged:
 * a task can only target the root container, a subtask can only target
 * `subtasks:*` containers.
 *
 * IMPORTANT: this factory must be called ONCE and its result kept as a
 * stable function reference for the lifetime of the <DndContext>. dnd-kit
 * treats a change in the `collisionDetection` prop's identity as a reason
 * to re-measure droppables. `itemsByContainer` changes on every same-
 * container live reorder (applyDrop calls setTasks from onDragOver), so if
 * you rebuild this function from a plain object each render, the prop
 * identity churns mid-drag → dnd-kit re-measures → that can produce
 * another dragOver → setTasks again → infinite update loop. Passing a ref
 * instead lets the returned function always read the LATEST
 * itemsByContainer without ever changing its own identity.
 */
export function createCollisionDetection(
  itemsByContainerRef: RefObject<Record<string, string[]>>,
): CollisionDetection {
  return (args) => {
    const itemsByContainer = itemsByContainerRef.current;
    const activeType = (args.active.data.current as DroppableData | undefined)
      ?.type;

    const isAllowed = (data: DroppableData | undefined) => {
      if (!data?.type) return false;
      if (activeType === "task") {
        return (
          (data.type === "container" && data.kind === "root") ||
          data.type === "task"
        );
      }
      if (activeType === "subtask") {
        return (
          (data.type === "container" && data.kind === "subtasks") ||
          data.type === "subtask"
        );
      }
      return false;
    };

    const candidates = args.droppableContainers.filter(
      (c) =>
        // Once the dragged item live-moves into the destination container
        // (see App.tsx's onDragOver), it becomes a real member of that
        // SortableContext — and therefore a candidate collision target
        // for itself on the very next pointer-move frame. Left unfiltered,
        // that self-collision makes resolveDropTarget fall back to
        // "append at the end" essentially at random, which is exactly
        // what made the insertion point look unclear/wrong.
        c.id !== args.active.id &&
        isAllowed(c.data.current as DroppableData | undefined),
    );
    const scopedArgs = { ...args, droppableContainers: candidates };

    const pointerCollisions = pointerWithin(scopedArgs);
    const collisions =
      pointerCollisions.length > 0
        ? pointerCollisions
        : rectIntersection(scopedArgs);

    let overId = getFirstCollision(collisions, "id");
    if (overId == null) return [];

    // Landed on a container id directly (empty list, or the
    // background/footer buffer with no item right under the pointer) —
    // refine to the closest item inside it so index resolution stays
    // precise. A container with zero items has nothing to refine against;
    // keep the container id itself in that case (resolveDropTarget treats
    // that as "insert at index 0").
    //
    // Deliberately NOT using dnd-kit's built-in closestCenter here: it
    // compares the ACTIVE DRAGGABLE's measured rect (captured once, then
    // offset by pointer delta) against each candidate's center — not the
    // literal cursor position. Our active row collapses to a much shorter
    // placeholder the instant dragging starts, so that captured rect can
    // disagree with where the placeholder visually sits, which is exactly
    // what produced "have to move much higher than expected." Comparing
    // the raw pointer Y directly against each candidate's rect sidesteps
    // that mismatch entirely.
    const containerItems = itemsByContainer[String(overId)];
    if (
      containerItems &&
      containerItems.length > 0 &&
      args.pointerCoordinates
    ) {
      const pointerY = args.pointerCoordinates.y;
      let closestId: string | null = null;
      let minDistance = Infinity;

      for (const id of containerItems) {
        const rect = args.droppableRects.get(id);
        if (!rect) continue;
        const distance = Math.abs(pointerY - (rect.top + rect.height / 2));
        if (distance < minDistance) {
          minDistance = distance;
          closestId = String(id);
        }
      }

      overId = closestId ?? overId;
    }

    return [{ id: overId }];
  };
}
