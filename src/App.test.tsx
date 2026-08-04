import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';

describe('App', () => {
  it('mounts and renders the seeded tasks and subtasks', () => {
    render(<App />);

    expect(screen.getByText('Plan Q3 roadmap')).toBeInTheDocument();
    expect(screen.getByText('Draft goals doc')).toBeInTheDocument();
    expect(screen.getByText('Review with leads')).toBeInTheDocument();
  });

  it('renders an empty-subtask-list placeholder for a parent with no subtasks', () => {
    render(<App />);

    expect(screen.getByText('No subtasks yet')).toBeInTheDocument();
  });

  it('renders a drag handle for every task and subtask', () => {
    render(<App />);

    expect(screen.getByLabelText('Reorder Plan Q3 roadmap')).toBeInTheDocument();
    expect(screen.getByLabelText('Reorder subtask Draft goals doc')).toBeInTheDocument();
  });

  it('shows every subtask\u2019s title when nothing is being dragged', () => {
    // Sanity check for the placeholder-slot mechanism: rows only collapse
    // to a dashed slot while `isDragging`, which is false at rest — so
    // every subtask's real content (not a placeholder) should be visible.
    render(<App />);

    expect(screen.getByText('Draft goals doc')).toBeVisible();
    expect(screen.getByText('Review with leads')).toBeVisible();
    expect(screen.getByText('Write tests')).toBeVisible();
  });
});
