import { useDroppable } from "@dnd-kit/core";

export function SubtaskDropZone({
  id,
  parentId,
  children,
}: {
  id: string;
  parentId: string;
  children: React.ReactNode;
}) {
  const { setNodeRef } = useDroppable({
    id,
    data: {
      type: 'container',
      kind: 'subtasks',
      parentId
    },
  });

  return (
    <div ref={setNodeRef}>
      {children}
    </div>
  );
}