import { describe, expect, it } from 'vitest';

import type { SandboxTask } from '../types';
import { resolveDropTarget } from './resolveDrop';

function task(overrides: Partial<SandboxTask>): SandboxTask {
  return { id: 'x', parentId: null, title: 'Task', position: 'a0', ...overrides };
}

describe('resolveDropTarget', () => {
  it('resolves hovering a root container id (background/no item) to the end of the root list', () => {
    const tasks = [task({ id: 'a', position: 'a0' }), task({ id: 'b', position: 'a1' })];

    const result = resolveDropTarget('c', 'root', { type: 'container', kind: 'root' }, tasks);

    expect(result).toEqual({ container: { type: 'root' }, index: 2 });
  });

  it('resolves hovering a specific root task item to that item\u2019s index', () => {
    const tasks = [task({ id: 'a', position: 'a0' }), task({ id: 'b', position: 'a1' })];

    const result = resolveDropTarget('c', 'a', { type: 'task' }, tasks);

    expect(result).toEqual({ container: { type: 'root' }, index: 0 });
  });

  it('excludes the active task itself from index computation', () => {
    const tasks = [
      task({ id: 'a', position: 'a0' }),
      task({ id: 'b', position: 'a1' }),
      task({ id: 'c', position: 'a2' }),
    ];

    // dragging 'a', hovering over 'c' — 'a' must not count toward c's index
    const result = resolveDropTarget('a', 'c', { type: 'task' }, tasks);

    expect(result).toEqual({ container: { type: 'root' }, index: 1 });
  });

  it('resolves hovering an empty subtask container to index 0', () => {
    const tasks = [task({ id: 'p1' })]; // no subtasks

    const result = resolveDropTarget(
      's1',
      'subtasks:p1',
      { type: 'container', kind: 'subtasks', parentId: 'p1' },
      tasks
    );

    expect(result).toEqual({
      container: { type: 'subtasks', parentId: 'p1' },
      index: 0,
    });
  });

  it('resolves hovering a specific subtask item to that subtask\u2019s index within its parent', () => {
    const tasks = [
      task({ id: 'p1' }),
      task({ id: 's1', parentId: 'p1', position: 'a0' }),
      task({ id: 's2', parentId: 'p1', position: 'a1' }),
    ];

    const result = resolveDropTarget('sX', 's2', { type: 'subtask', parentId: 'p1' }, tasks);

    expect(result).toEqual({
      container: { type: 'subtasks', parentId: 'p1' },
      index: 1,
    });
  });

  it('returns null when over data is missing/unrecognized', () => {
    const tasks = [task({ id: 'a' })];

    expect(resolveDropTarget('x', 'a', undefined, tasks)).toBeNull();
  });
});
