import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import type { SandboxTask } from '../types';
import { SubtaskRow } from './SubtaskRow';

interface SortableSubtaskProps {
  task: SandboxTask;
  parentId: string;
}

export function SortableSubtask({ task, parentId }: SortableSubtaskProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({
      id: task.id,
      data: { type: 'subtask', kind: 'subtask', parentId },
    });

  return (
    <SubtaskRow
      id={task.id}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      title={task.title}
      notes={task.notes}
      isDragging={isDragging}
      dragHandleProps={{ ...attributes, ...listeners, ref: setActivatorNodeRef }}
    />
  );
}
