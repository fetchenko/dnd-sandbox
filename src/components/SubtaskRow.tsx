import { forwardRef } from 'react';

import { cn } from '../lib/cn';
import { GripIcon } from './icons';
import { SUBTASK_PLACEHOLDER_CLASS } from './SubtaskPlaceholder';

interface SubtaskRowProps {
  title: string;
  notes?: string;
  isDragging?: boolean;
  isOverlay?: boolean;
  dragHandleProps?: Record<string, unknown>;
  style?: React.CSSProperties;
  id: string;
}

export const SubtaskRow = forwardRef<HTMLDivElement, SubtaskRowProps>(
  ({ id, title, notes, isDragging, isOverlay, dragHandleProps, style }, ref) => {
    // While this row is the one being dragged, it's still live-moved into
    // whichever list (and index) is currently the resolved drop target —
    // see App.tsx's applyDrop. So THIS row's position already IS the
    // answer to "where will it land." Rendering it as an unmistakable
    // dashed slot (rather than a dim copy of the real content) is what
    // actually makes that answer legible, instead of relying on the user
    // to spot a low-opacity row among a list of full-opacity ones.
    if (isDragging) {
      return (
        <div
          ref={ref}
          style={style}
          className={SUBTASK_PLACEHOLDER_CLASS}
        />
      );
    }

    return (
      <div
        ref={ref}
        style={style}
        className={cn(
          'flex items-start gap-2 rounded-lg border bg-background px-3 py-2',
          isOverlay && 'shadow-lg ring-1 ring-primary/30',
          // Plays once on mount only — same-parent reordering never
          // unmounts this node (React reuses it via key match within the
          // same parent), so this only fires for genuine new mounts: a
          // subtask landing under a *different* parent, or first load.
          !isOverlay && 'animate-[row-landed_160ms_ease-out]'
        )}
      >
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground mt-0.5 cursor-grab touch-none active:cursor-grabbing"
          aria-label={`Reorder subtask ${title}`}
          {...dragHandleProps}
        >
          <GripIcon />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-snug">{`${id}  `}{title}</p>
          {notes && (
            <p className="text-muted-foreground mt-1 text-xs leading-snug">
              {notes}
            </p>
          )}
        </div>
      </div>
    );
  }
);
SubtaskRow.displayName = 'SubtaskRow';
