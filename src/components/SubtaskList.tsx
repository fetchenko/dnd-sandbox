import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

import { cn } from '../lib/cn';
import { containerIdToString } from '../types';
import type { SandboxTask } from '../types';
import { PlusIcon } from './icons';
import { SortableSubtask } from './SortableSubtask';
import { Fragment, useMemo } from 'react';
import { SubtaskDropZone } from './SubtaskDropZone';
import { DropIndicator } from './DropIndicator';
import type { DropIndicatorPosition } from '../App';

interface SubtaskListProps {
  parentId: string;
  subtasks: SandboxTask[]; // already sorted by position, post search-filter
  totalSubtaskCount: number; // unfiltered count
  activeId: string | null;
  hoveredContainerId: string | null;
  dropIndicator: DropIndicatorPosition;
}

export function SubtaskList({
  parentId,
  subtasks,
  totalSubtaskCount,
  activeId,
  hoveredContainerId,
  dropIndicator
}: SubtaskListProps) {
  const containerId = containerIdToString({ type: 'subtasks', parentId });

  const { setNodeRef } = useDroppable({
    id: containerId,
    data: { type: 'container', kind: 'subtasks', parentId },
  });

  // Two distinct reasons this container might light up, both worth
  // showing: it currently holds the active item (same-container reorders
  // live-move, so this is reliable for that case), OR the pointer is
  // currently resolving onto it as a cross-parent drop target — a signal
  // that no longer moves the real data until drop (see App.tsx), so it
  // needs its own explicit state rather than being inferred from `tasks`.
  const containsActiveItem = activeId != null && subtasks.some((t) => t.id === activeId);
  const isHoveredTarget = hoveredContainerId === containerId;
  const isActiveContainer = containsActiveItem || isHoveredTarget;

  const itemIds = useMemo(
    () => subtasks.map(item => item.id),
    [subtasks]
  );

  return (
    <SubtaskDropZone id={containerId}>
      <SortableContext
        id={containerId}
        items={itemIds}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={cn(
            'mx-4 mb-3 rounded-lg border border-transparent p-1 transition-colors',
            isActiveContainer && 'border-primary/40 bg-primary/5'
          )}
        >
          {subtasks.length === 0 ? (
            <EmptyDropZone
              active={isActiveContainer}
              filtered={totalSubtaskCount > 0}
            />
          ) : (
            <div className="flex flex-col gap-1.5">
              {subtasks.map((task, index) => (
                <Fragment key={task.id}>
                  {dropIndicator?.containerId === containerId &&
                    dropIndicator.index === index && (
                      <DropIndicator />
                    )}

                  <SortableSubtask key={task.id} task={task} parentId={parentId} />
                </Fragment>
              ))}
              {dropIndicator?.containerId === containerId &&
                dropIndicator.index === subtasks.length && (
                  <DropIndicator />
                )}
            </div>
          )}

          {/* Footer buffer zone — mock "add subtask" affordance, deliberately
            rendered INSIDE the same droppable region as the list above it.
            Hovering here has no dedicated item to be "closest to" below the
            last subtask, so collision detection resolves to this container
            and falls back to "insert at the end". */}
          <button
            type="button"
            disabled
            className="text-muted-foreground/70 mt-1.5 flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-xs disabled:cursor-default"
          >
            <PlusIcon />
            Add subtask
          </button>
        </div>
      </SortableContext>
    </SubtaskDropZone>
  );
}

function EmptyDropZone({ active, filtered }: { active: boolean; filtered: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-md border border-dashed py-3 text-xs',
        active
          ? 'border-primary/50 text-primary'
          : 'border-border text-muted-foreground/60'
      )}
    >
      {active ? 'Drop here' : filtered ? 'No subtasks match' : 'No subtasks yet'}
    </div>
  );
}