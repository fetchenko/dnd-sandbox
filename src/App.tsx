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
import { calculateDropIndex, getSiblings, isSameContainer, moveTask } from './lib/position';
import type { DroppableData } from './lib/resolveDrop';
import { resolveDropTarget } from './lib/resolveDrop';
import { initialTasks } from './mockData';
import type { SandboxTask } from './types';
import { containerIdToString } from './types';
import { getVisibleTaskIds } from './lib/search';

// Hoisted to module scope so these are stable references across renders —
// several dnd-kit internals key effects on these props' identity, and an
// inline literal recreated every render can retrigger those effects on
// every render.
const POINTER_ACTIVATION_CONSTRAINT = { distance: 6 };
const DROP_ANIMATION = { duration: 150, easing: 'ease-out' };

export type DropIndicatorPosition = {
  containerId: string;
  index: number;
  height: number;
} | null;

export default function App() {
  const [tasks, setTasks] = useState<SandboxTask[]>(initialTasks);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  // Which container the pointer currently resolves to — used only for the
  // "you're about to drop into THIS parent" ring highlight. Deliberately
  // separate from `tasks`: updating it never touches the task list, so it
  // can't trigger a layout shift, a droppable re-registration, or feed
  // back into collision detection. Just a label.
  const [hoveredContainerId, setHoveredContainerId] = useState<string | null>(null);

  // Snapshot of `tasks` at drag-start, so Escape (drag-cancel) can revert
  // the live same-container preview cleanly instead of leaving it applied.
  const dragStartSnapshot = useRef<SandboxTask[] | null>(null);

  // `tasks` (below) stays the FULL, unfiltered list — positions and
  // ordering are always computed relative to real siblings, filtered or
  // not, so nothing jumps when the search is cleared. `visibleTaskIds` is
  // the only thing search touches: it controls what gets RENDERED (and
  // therefore what ends up in SortableContext `items` / itemsByContainer,
  // which must always match what's actually mounted). A task is visible
  // if its own title matches, or any descendant's does, so a matching
  // subtask keeps its parent in view.
  //
  // The search input is disabled while dragging (see below), so
  // `searchQuery` can't change mid-drag and unmount the item being
  // dragged out from under the pointer — the exact "reparenting mid-drag"
  // pattern that caused earlier crashes.
  const visibleTaskIds = useMemo(
    () => getVisibleTaskIds(tasks, searchQuery),
    [tasks, searchQuery]
  );

  const rootTasks = useMemo(
    () => getSiblings(tasks, { type: 'root' }).filter((t) => visibleTaskIds.has(t.id)),
    [tasks, visibleTaskIds]
  );
  const subtasksByParent = useMemo(() => {
    const map: Record<string, SandboxTask[]> = {};
    for (const t of rootTasks) {
      map[t.id] = getSiblings(tasks, { type: 'subtasks', parentId: t.id }).filter((s) =>
        visibleTaskIds.has(s.id)
      );
    }
    return map;
  }, [tasks, rootTasks, visibleTaskIds]);
  // Unfiltered counts, purely so SubtaskList can tell "genuinely no
  // subtasks" apart from "subtasks exist but search filtered them out."
  const totalSubtaskCountByParent = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of rootTasks) {
      map[t.id] = getSiblings(tasks, { type: 'subtasks', parentId: t.id }).length;
    }
    return map;
  }, [tasks, rootTasks]);

  const [dropIndicator, setDropIndicator] =
    useState<DropIndicatorPosition>(null);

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

  // Kept in a ref, not state/memo: the collision-detection function itself
  // must stay referentially stable for the whole drag (see the comment in
  // collisionDetection.ts). We still want it reading up-to-date data, so we
  // mutate the ref's `.current` on every render and let the function read
  // through it at call time instead of closing over a fresh object.
  const itemsByContainerRef = useRef(itemsByContainer);
  itemsByContainerRef.current = itemsByContainer;

  const collisionDetection = useMemo(
    () => createCollisionDetection(itemsByContainerRef),
    []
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

    if (commit) {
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
    const { active, over } = event;

    if (!over) {
      setDropIndicator(null);
      applyDrop(event, false);
      return;
    }

    const overId = String(over.id);

    const overData =
      over.data.current as DroppableData | undefined;

    let containerId: string | null = null;

    if (overData?.kind === 'subtasks') {
      // Hovering the container itself (empty space / list background)
      containerId = overId;
    } else if (overData?.type === 'subtask') {
      // Hovering a sortable item — derive its container, don't use over.id
      containerId =
        overData.sortable?.containerId ??
        containerIdToString({ type: 'subtasks', parentId: overData.parentId ?? '' });
    }

    const activeRect = event.active.rect.current.translated ?? event.active.rect.current.initial;
    const height = activeRect?.height ?? 40;

    if (containerId) {
      const items =
        itemsByContainer[containerId] ?? [];

      const index = calculateDropIndex(
        items,
        overId,
        event
      );

      if (dropIndicator?.containerId === containerId && dropIndicator.index === index) {
        return;
      }

      setDropIndicator({
        containerId,
        index,
        height,
      });
    }

    applyDrop(event, false);
  }

  function handleDragEnd(event: DragEndEvent) {
    applyDrop(event, true);
    resetDragState();

    setDropIndicator(null)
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
      <p className="text-muted-foreground mb-4 text-sm">
        Reorder tasks, reorder subtasks, and drag subtasks between different
        parent tasks.
      </p>

      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search tasks..."
        // Disabled mid-drag so the visible set can't change (and unmount
        // the item being dragged) while a drag is in progress.
        disabled={activeId != null}
        className="border-border bg-background mb-6 w-full rounded-md border px-3 py-2 text-sm disabled:opacity-60"
      />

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
            {rootTasks.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                {searchQuery.trim() ? `No tasks match "${searchQuery}".` : 'No tasks yet.'}
              </p>
            ) : (
              rootTasks.map((task) => (
                <SortableTask
                  key={task.id}
                  task={task}
                  subtasks={subtasksByParent[task.id]}
                  totalSubtaskCount={totalSubtaskCountByParent[task.id]}
                  activeId={activeId}
                  hoveredContainerId={hoveredContainerId}
                  dropIndicator={dropIndicator}
                />
              ))
            )}
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={DROP_ANIMATION}>
          {activeTask ?
            <DragOverlayCard task={activeTask} />
            : null
          }
        </DragOverlay>
      </DndContext>
    </div>
  );
}