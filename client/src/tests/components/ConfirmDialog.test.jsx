import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';

describe('ConfirmDialog', () => {
  it('renders nothing when open is false', () => {
    const { container } = render(
      <ConfirmDialog open={false} title="Delete?" onConfirm={vi.fn()} onCancel={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders title when open is true', () => {
    render(<ConfirmDialog open title="Are you sure?" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });

  it('renders message when provided', () => {
    render(<ConfirmDialog open title="Delete?" message="This cannot be undone." onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
  });

  it('renders default Confirm and Cancel buttons', () => {
    render(<ConfirmDialog open title="Delete?" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole('button', { name: /confirm/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('renders custom confirmLabel and cancelLabel', () => {
    render(
      <ConfirmDialog open title="Delete?" confirmLabel="Yes, delete" cancelLabel="Go back" onConfirm={vi.fn()} onCancel={vi.fn()} />
    );
    expect(screen.getByRole('button', { name: /yes, delete/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /go back/i })).toBeInTheDocument();
  });

  it('calls onConfirm when confirm button clicked', () => {
    const onConfirm = vi.fn();
    render(<ConfirmDialog open title="Delete?" onConfirm={onConfirm} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('calls onCancel when cancel button clicked', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="Delete?" onConfirm={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('shows "Working..." on confirm button when busy', () => {
    render(<ConfirmDialog open title="Delete?" busy onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText('Working...')).toBeInTheDocument();
  });

  it('disables buttons when busy', () => {
    render(<ConfirmDialog open title="Delete?" busy onConfirm={vi.fn()} onCancel={vi.fn()} />);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((btn) => expect(btn).toBeDisabled());
  });

  it('hides action buttons when hideActions is true', () => {
    render(<ConfirmDialog open title="Info" hideActions onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /confirm/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('renders children inside the dialog', () => {
    render(
      <ConfirmDialog open title="Info" onConfirm={vi.fn()} onCancel={vi.fn()}>
        <p>Custom content here</p>
      </ConfirmDialog>
    );
    expect(screen.getByText('Custom content here')).toBeInTheDocument();
  });
});
