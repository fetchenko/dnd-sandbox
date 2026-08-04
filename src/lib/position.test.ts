import { describe, expect, it } from 'vitest';

import type { SandboxTask } from '../types';
import { computePositionForIndex, getSiblings, moveTask } from './position';

function task(overrides: Partial<SandboxTask>): SandboxTask {
  return {
    id: 'x',
    parentId: null,
    title: 'Task',
    position: 'a0',
    ...overrides,
  };
}

describe('computePositionForIndex', () => {
  it('generates a position before the first item when index is 0', () => {
    const siblings = [task({ id: 'a', position: 'a1' })];
    const pos = computePositionForIndex(siblings, 0);
    expect(pos < 'a1').toBe(true);
  });

  it('generates a position after the last item when index is at the end', () => {
    const siblings = [task({ id: 'a', position: 'a1' })];
    const pos = computePositionForIndex(siblings, 1);
    expect(pos > 'a1').toBe(true);
  });

  it('generates a position between two items when inserted in the middle', () => {
    const siblings = [
      task({ id: 'a', position: 'a1' }),
      task({ id: 'b', position: 'a3' }),
    ];
    const pos = computePositionForIndex(siblings, 1);
    expect(pos > 'a1' && pos < 'a3').toBe(true);
  });

  it('generates a position with no bounds when the list is empty', () => {
    const pos = computePositionForIndex([], 0);
    expect(typeof pos).toBe('string');
    expect(pos.length).toBeGreaterThan(0);
  });

  it('clamps an out-of-range index to the end of the list', () => {
    const siblings = [task({ id: 'a', position: 'a1' })];
    const pos = computePositionForIndex(siblings, 99);
    expect(pos > 'a1').toBe(true);
  });
});

describe('getSiblings', () => {
  it('returns only root tasks, sorted by position', () => {
    const tasks = [
      task({ id: 'a', position: 'a2' }),
      task({ id: 'b', position: 'a1' }),
      task({ id: 'c', parentId: 'a', position: 'a0' }), // subtask, excluded
    ];

    const result = getSiblings(tasks, { type: 'root' });

    expect(result.map((t) => t.id)).toEqual(['b', 'a']);
  });

  it('returns only the given parent\u2019s subtasks, sorted', () => {
    const tasks = [
      task({ id: 'p1' }),
      task({ id: 's1', parentId: 'p1', position: 'a1' }),
      task({ id: 's2', parentId: 'p1', position: 'a0' }),
      task({ id: 's3', parentId: 'p2', position: 'a0' }), // different parent
    ];

    const result = getSiblings(tasks, { type: 'subtasks', parentId: 'p1' });

    expect(result.map((t) => t.id)).toEqual(['s2', 's1']);
  });
});

describe('moveTask — top-level reordering', () => {
  it('moves a root task to a new index among other root tasks', () => {
    const tasks = [
      task({ id: 'a', position: 'a0' }),
      task({ id: 'b', position: 'a1' }),
      task({ id: 'c', position: 'a2' }),
    ];

    // Move 'a' to the end.
    const result = moveTask(tasks, 'a', { type: 'root' }, 2);
    const sorted = getSiblings(result, { type: 'root' });

    expect(sorted.map((t) => t.id)).toEqual(['b', 'c', 'a']);
  });

  it('is a no-op (same array reference) when dropped back at its own spot', () => {
    const tasks = [
      task({ id: 'a', position: 'a0' }),
      task({ id: 'b', position: 'a1' }),
    ];

    const result = moveTask(tasks, 'a', { type: 'root' }, 0);

    expect(result).toBe(tasks);
  });
});

describe('moveTask — subtask reordering within the same parent', () => {
  it('reorders subtasks without touching their parentId', () => {
    const tasks = [
      task({ id: 'p1' }),
      task({ id: 's1', parentId: 'p1', position: 'a0' }),
      task({ id: 's2', parentId: 'p1', position: 'a1' }),
    ];

    const result = moveTask(
      tasks,
      's1',
      { type: 'subtasks', parentId: 'p1' },
      1
    );
    const sorted = getSiblings(result, { type: 'subtasks', parentId: 'p1' });

    expect(sorted.map((t) => t.id)).toEqual(['s2', 's1']);
    expect(result.find((t) => t.id === 's1')?.parentId).toBe('p1');
  });
});

describe('moveTask — cross-parent subtask reordering (reparenting)', () => {
  it('moves a subtask from one parent to another, updating parentId and position', () => {
    const tasks = [
      task({ id: 'p1' }),
      task({ id: 'p2' }),
      task({ id: 's1', parentId: 'p1', position: 'a0' }),
      task({ id: 's2', parentId: 'p2', position: 'a0' }),
    ];

    const result = moveTask(
      tasks,
      's1',
      { type: 'subtasks', parentId: 'p2' },
      0
    );

    const moved = result.find((t) => t.id === 's1');
    expect(moved?.parentId).toBe('p2');

    const p2Subtasks = getSiblings(result, { type: 'subtasks', parentId: 'p2' });
    expect(p2Subtasks.map((t) => t.id)).toEqual(['s1', 's2']);

    const p1Subtasks = getSiblings(result, { type: 'subtasks', parentId: 'p1' });
    expect(p1Subtasks).toEqual([]);
  });

  it('drops correctly into a parent that currently has zero subtasks', () => {
    const tasks = [
      task({ id: 'p1' }),
      task({ id: 'p2' }), // no subtasks yet
      task({ id: 's1', parentId: 'p1', position: 'a0' }),
    ];

    const result = moveTask(
      tasks,
      's1',
      { type: 'subtasks', parentId: 'p2' },
      0
    );

    const p2Subtasks = getSiblings(result, { type: 'subtasks', parentId: 'p2' });
    expect(p2Subtasks.map((t) => t.id)).toEqual(['s1']);
  });

  it('does not corrupt sibling order in the destination when inserting at the end', () => {
    const tasks = [
      task({ id: 'p1' }),
      task({ id: 'p2' }),
      task({ id: 's1', parentId: 'p1', position: 'a0' }),
      task({ id: 'd1', parentId: 'p2', position: 'a0' }),
      task({ id: 'd2', parentId: 'p2', position: 'a1' }),
    ];

    const result = moveTask(
      tasks,
      's1',
      { type: 'subtasks', parentId: 'p2' },
      2 // append after d1, d2
    );

    const p2Subtasks = getSiblings(result, { type: 'subtasks', parentId: 'p2' });
    expect(p2Subtasks.map((t) => t.id)).toEqual(['d1', 'd2', 's1']);
  });
});

describe('moveTask — invalid moves are rejected as no-ops', () => {
  it('refuses to make a task its own parent', () => {
    const tasks = [task({ id: 'p1' })];

    const result = moveTask(tasks, 'p1', { type: 'subtasks', parentId: 'p1' }, 0);

    expect(result).toBe(tasks);
  });

  it('refuses to move a task into a descendant (cycle guard)', () => {
    const tasks = [
      task({ id: 'p1' }),
      task({ id: 's1', parentId: 'p1', position: 'a0' }),
    ];

    // s1 is a subtask of p1; trying to put p1 "inside" s1 must be rejected.
    const result = moveTask(tasks, 'p1', { type: 'subtasks', parentId: 's1' }, 0);

    expect(result).toBe(tasks);
  });

  it('returns the original array when the dragged task does not exist', () => {
    const tasks = [task({ id: 'a' })];

    const result = moveTask(tasks, 'missing', { type: 'root' }, 0);

    expect(result).toBe(tasks);
  });
});
