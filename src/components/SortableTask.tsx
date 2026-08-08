import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import type { SandboxTask } from '../types';
import { SubtaskList } from './SubtaskList';
import { TaskCard } from './TaskCard';
import { DropIndicator } from './DropIndicator';
import type { DropIndicatorPosition } from '../App';

interface SortableTaskProps {
  task: SandboxTask;
  subtasks: SandboxTask[]; // this task's subtasks, already sorted (post search-filter)
  totalSubtaskCount: number; // unfiltered count, for the "filtered vs empty" empty-state message
  activeId: string | null;
  hoveredContainerId: string | null;
  dropIndicator: DropIndicatorPosition;
}

export function SortableTask({ dropIndicator, task, subtasks, totalSubtaskCount, activeId, hoveredContainerId }: SortableTaskProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({
      id: task.id,
      data: { type: 'task' },
    });

  return (
    <TaskCard
      id={task.id}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      title={task.title}
      notes={task.notes}
      isDragging={isDragging}
      dragHandleProps={{ ...attributes, ...listeners, ref: setActivatorNodeRef }}
    >
      {/* Skip rendering subtasks while this card itself is the thing
          being dragged — TaskCard collapses to a compact placeholder
          slot in that state, so a full nested subtask list underneath
          would defeat the point of collapsing it. */}
      {!isDragging && (
        <SubtaskList
          parentId={task.id}
          subtasks={subtasks}
          totalSubtaskCount={totalSubtaskCount}
          activeId={activeId}
          hoveredContainerId={hoveredContainerId}
          dropIndicator={dropIndicator}
        />
      )}
    </TaskCard>
  );
}