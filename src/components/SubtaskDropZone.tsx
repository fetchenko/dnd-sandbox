import { useDroppable } from "@dnd-kit/core";

export function SubtaskDropZone({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const { setNodeRef } = useDroppable({
    id,
    data: {
      type: 'container',
      kind: 'subtasks',
    },
  });

  return (
    <div ref={setNodeRef}>
      {children}
    </div>
  );
}