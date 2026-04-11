import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PasswordField from '../../components/PasswordField.jsx';

describe('PasswordField', () => {
  it('renders the label text', () => {
    render(<PasswordField label="Password" value="" onChange={() => {}} />);
    expect(screen.getByText('Password')).toBeInTheDocument();
  });

  it('renders as a password input by default (text hidden)', () => {
    render(<PasswordField label="Password" value="secret" onChange={() => {}} />);
    const input = document.querySelector('input');
    expect(input.type).toBe('password');
    expect(screen.getByRole('button', { name: /show/i })).toBeInTheDocument();
  });

  it('shows the input value when Show is clicked', () => {
    render(<PasswordField label="Password" value="secret" onChange={() => {}} />);
    const toggle = screen.getByRole('button', { name: /show/i });
    fireEvent.click(toggle);
    const input = document.querySelector('input');
    expect(input.type).toBe('text');
    expect(screen.getByRole('button', { name: /hide/i })).toBeInTheDocument();
  });

  it('hides the input again when Hide is clicked', () => {
    render(<PasswordField label="Password" value="secret" onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /show/i }));
    fireEvent.click(screen.getByRole('button', { name: /hide/i }));
    const input = document.querySelector('input');
    expect(input.type).toBe('password');
  });

  it('displays error message when error prop is provided', () => {
    render(<PasswordField label="Password" value="" onChange={() => {}} error="Password is required" />);
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('displays hint when no error is present', () => {
    render(<PasswordField label="Password" value="" onChange={() => {}} hint="Min 8 characters" />);
    expect(screen.getByText('Min 8 characters')).toBeInTheDocument();
  });

  it('does not show hint when error is present', () => {
    render(
      <PasswordField label="Password" value="" onChange={() => {}} error="Required" hint="Min 8 characters" />
    );
    expect(screen.queryByText('Min 8 characters')).not.toBeInTheDocument();
  });

  it('calls onChange when user types', () => {
    const onChange = vi.fn();
    render(<PasswordField label="Password" value="" onChange={onChange} />);
    const input = document.querySelector('input');
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
