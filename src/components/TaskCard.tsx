import { forwardRef, type ReactNode } from 'react';

import { cn } from '../lib/cn';
import { GripIcon } from './icons';

interface TaskCardProps {
  title: string;
  notes?: string;
  isDragging?: boolean;
  isOverlay?: boolean;
  dragHandleProps?: Record<string, unknown>;
  children?: ReactNode;
  style?: React.CSSProperties;
  className?: string;
  id?: string;
}

/**
 * Pure presentation. Header and footer are intentionally OUTSIDE the
 * scrollable/droppable subtask body (see SubtaskList) — that's what makes
 * "dropped above the header" / "dropped below the footer" resolve
 * naturally to "insert at the start/end of the subtask list" rather than
 * needing special-cased hit-testing against those regions.
 */
export const TaskCard = forwardRef<HTMLDivElement, TaskCardProps>(
  (
    { id, title, notes, isDragging, isOverlay, dragHandleProps, children, style, className },
    ref
  ) => {
    // Collapses to a compact placeholder slot while being dragged — same
    // reasoning as SubtaskRow: this card is live-moved to its resolved
    // position on every dragOver, so its own slot already answers "where
    // will this land." SortableTask also skips rendering subtasks in this
    // state, so there's no tall nested list hiding under a tiny bar.
    if (isDragging) {
      return (
        <div
          ref={ref}
          style={style}
          className="h-16 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5"
        />
      );
    }

    return (
      <div
        ref={ref}
        style={style}
        className={cn(
          'bg-card text-card-foreground rounded-xl border shadow-sm',
          isOverlay && 'shadow-lg ring-1 ring-primary/30 rotate-1',
          className
        )}
      >
        {/* Header — parent task info. Not part of the subtask droppable. */}
        <div className="flex items-start gap-2 p-4 pb-3">
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground mt-0.5 cursor-grab touch-none active:cursor-grabbing"
            aria-label={`Reorder ${title}`}
            {...dragHandleProps}
          >
            <GripIcon />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium leading-snug">{`${id} `}{title}</p>
            {notes && (
              <p className="text-muted-foreground mt-1 text-sm leading-snug">
                {notes}
              </p>
            )}
          </div>
        </div>

        {/* Body — this is where SubtaskList renders its droppable area. */}
        {children}
      </div>
    );
  }
);
TaskCard.displayName = 'TaskCard';
