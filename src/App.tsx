import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragCancelEvent,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useMemo, useRef, useState } from 'react';

import { DragOverlayCard } from './components/DragOverlayCard';
import { SortableTask } from './components/SortableTask';
import { createCollisionDetection } from './lib/collisionDetection';
import { getSiblings, isSameContainer, moveTask } from './lib/position';
import type { DroppableData } from './lib/resolveDrop';
import { resolveDropTarget } from './lib/resolveDrop';
import { initialTasks } from './mockData';
import type { SandboxTask } from './types';
import { containerIdToString } from './types';

// Hoisted to module scope so these are stable references across renders —
// several dnd-kit internals key effects on these props' identity, and an
// inline literal recreated every render can retrigger those effects on
// every render.
const POINTER_ACTIVATION_CONSTRAINT = { distance: 6 };
const DROP_ANIMATION = { duration: 150, easing: 'ease-out' };

export default function App() {
  const [tasks, setTasks] = useState<SandboxTask[]>(initialTasks);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Which container the pointer currently resolves to — used only for the
  // "you're about to drop into THIS parent" ring highlight. Deliberately
  // separate from `tasks`: updating it never touches the task list, so it
  // can't trigger a layout shift, a droppable re-registration, or feed
  // back into collision detection. Just a label.
  const [hoveredContainerId, setHoveredContainerId] = useState<string | null>(null);

  // Snapshot of `tasks` at drag-start, so Escape (drag-cancel) can revert
  // the live same-container preview cleanly instead of leaving it applied.
  const dragStartSnapshot = useRef<SandboxTask[] | null>(null);

  const rootTasks = useMemo(() => getSiblings(tasks, { type: 'root' }), [tasks]);
  const subtasksByParent = useMemo(() => {
    const map: Record<string, SandboxTask[]> = {};
    for (const t of rootTasks) {
      map[t.id] = getSiblings(tasks, { type: 'subtasks', parentId: t.id });
    }
    return map;
  }, [tasks, rootTasks]);

  const itemsByContainer = useMemo(() => {
    const map: Record<string, string[]> = {
      root: rootTasks.map((t) => t.id),
    };
    for (const t of rootTasks) {
      map[containerIdToString({ type: 'subtasks', parentId: t.id })] =
        subtasksByParent[t.id].map((s) => s.id);
    }
    return map;
  }, [rootTasks, subtasksByParent]);

  const collisionDetection = useMemo(
    () => createCollisionDetection(itemsByContainer),
    [itemsByContainer]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: POINTER_ACTIVATION_CONSTRAINT }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activeTask = useMemo(
    () => activeId ? tasks.find((t) => t.id === activeId) ?? null : null,
    [tasks, activeId]
  );
  // `commit` controls whether a CROSS-container move actually applies:
  // - dragOver (commit=false): only same-container reordering is applied
  //   live. A same-container move just reindexes items within the one
  //   SortableContext that's already mounted — no mount/unmount, no
  //   droppable re-registration, so it's safe to do on every hover frame
  //   (this is standard, ordinary dnd-kit sortable behavior).
  // - dragEnd (commit=true): the resolved move ALWAYS applies, including
  //   reparenting into a different container.
  //
  // Why split it this way: reparenting mid-drag means unmounting a
  // SortableSubtask from one parent's SubtaskList and mounting a fresh one
  // in another's, every time the resolved container changes. If that
  // resolution is ever ambiguous for a near-stationary pointer (ties
  // between overlapping droppable rects, ordering effects from
  // repeatedly re-registering the same id), it can flip back and forth —
  // each flip re-triggering dnd-kit's droppable register/unregister
  // dispatch, which is what actually produced the last two "Maximum
  // update depth exceeded" crashes. Only committing the cross-container
  // move on drop removes the mount/unmount churn from every hover frame
  // entirely, at the cost of the destination list only reflowing once you
  // release rather than live as you hover. The `hoveredContainerId` ring
  // highlight is what carries "here's where it's going" during the hover
  // itself, so that information isn't lost.
  function applyDrop(event: DragOverEvent | DragEndEvent, commit: boolean) {
    const { active, over } = event;
    if (!over) {
      setHoveredContainerId(null);
      return;
    }

    const overData = over.data.current as DroppableData | undefined;
    const target = resolveDropTarget(String(active.id), String(over.id), overData, tasks);
    if (!target) return;

    const targetContainerId = containerIdToString(target.container);
    setHoveredContainerId(targetContainerId);

    const activeTaskNow = tasks.find((t) => t.id === active.id);
    const sameContainer = activeTaskNow != null && isSameContainer(activeTaskNow, target.container);

    if (sameContainer || commit) {
      setTasks((prev) => {
        const next = moveTask(
          prev,
          String(active.id),
          target.container,
          target.index
        );

        if (next === prev) return prev;

        return next;
      });
    }
  }

  function handleDragStart(event: DragStartEvent) {
    dragStartSnapshot.current = tasks;
    setActiveId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    applyDrop(event, false);
  }

  function handleDragEnd(event: DragEndEvent) {
    applyDrop(event, true);
    resetDragState();
  }

  function handleDragCancel(_event: DragCancelEvent) {
    if (dragStartSnapshot.current) setTasks(dragStartSnapshot.current);
    resetDragState();
  }

  function resetDragState() {
    setActiveId(null);
    setHoveredContainerId(null);
    dragStartSnapshot.current = null;
  }

  const itemIds = useMemo(
    () => rootTasks.map(item => item.id),
    [rootTasks]
  );

  return (
    <div className="bg-background mx-auto min-h-screen max-w-2xl px-4 py-8">
      <h1 className="mb-1 text-lg font-semibold">Drag &amp; drop sandbox</h1>
      <p className="text-muted-foreground mb-6 text-sm">
        Reorder tasks, reorder subtasks, and drag subtasks between different
        parent tasks.
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-3">
            {rootTasks.map((task) => (
              <SortableTask
                key={task.id}
                task={task}
                subtasks={subtasksByParent[task.id]}
                activeId={activeId}
                hoveredContainerId={hoveredContainerId}
              />
            ))}
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={DROP_ANIMATION}>
          {activeTask ? <DragOverlayCard task={activeTask} /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
