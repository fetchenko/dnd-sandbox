import type { SandboxTask } from '../types';
import { SubtaskRow } from './SubtaskRow';
import { TaskCard } from './TaskCard';

interface DragOverlayCardProps {
  task: SandboxTask;
}

/**
 * The overlay is deliberately a SIMPLIFIED view: a parent task's overlay
 * shows only its header (no subtasks), regardless of how tall the real
 * card is. Two reasons: 1) it keeps the overlay a predictable, compact
 * size no matter how much content a given card has, so it never visually
 * dwarfs the list it's flying over; 2) it sidesteps re-measuring an
 * arbitrarily tall subtree every drag frame purely for a floating ghost
 * that doesn't need to be interactive.
 */
export function DragOverlayCard({ task }: DragOverlayCardProps) {
  if (task.parentId == null) {
    return <TaskCard title={task.title} notes={task.notes} isOverlay className="w-[420px]" />;
  }

  return (
    <div className="w-[380px]">
      <SubtaskRow id={task.id} title={task.title} notes={task.notes} isOverlay />
    </div>
  );
}
