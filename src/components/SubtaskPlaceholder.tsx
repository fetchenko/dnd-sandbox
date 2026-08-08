// components/SubtaskPlaceholder.tsx
export const SUBTASK_PLACEHOLDER_CLASS =
  'rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 transition-all';

export function SubtaskPlaceholder({
  height,
  style,
}: {
  height: number;
  style?: React.CSSProperties;
}) {
  return <div style={{ ...style, height }} className={SUBTASK_PLACEHOLDER_CLASS} />;
}