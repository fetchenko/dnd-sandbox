import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

  it('filters to a matching subtask and keeps its parent visible', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('Search tasks...'), 'staging');

    // Ancestor of the match stays visible so the match has context...
    expect(screen.getByText('Renew SSL certs')).toBeInTheDocument();
    expect(screen.getByText('Staging')).toBeInTheDocument();
    // ...but unrelated tasks, and unrelated siblings under the same
    // parent, are filtered out.
    expect(screen.queryByText('Plan Q3 roadmap')).not.toBeInTheDocument();
    expect(screen.queryByText('Production')).not.toBeInTheDocument();
  });

  it('shows a no-results message when nothing matches the search', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('Search tasks...'), 'zzz-no-match');

    expect(screen.getByText('No tasks match "zzz-no-match".')).toBeInTheDocument();
    expect(screen.queryByText('Plan Q3 roadmap')).not.toBeInTheDocument();
  });

  it('disables the search input while a drag is in progress', async () => {
    render(<App />);

    const input = screen.getByPlaceholderText('Search tasks...');
    expect(input).toBeEnabled();

    const handle = screen.getByLabelText('Reorder Plan Q3 roadmap');
    handle.focus();
    fireEvent.keyDown(handle, { key: ' ', code: 'Space' });

    expect(input).toBeDisabled();

    fireEvent.keyDown(handle, { key: 'Escape', code: 'Escape' });
  });
});