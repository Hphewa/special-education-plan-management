import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/authContext.js';
import HomePage from '../../pages/HomePage.jsx';

function renderPage(isAuthenticated = false) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: null, token: null, isAuthenticated, booting: false }}>
        <HomePage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('HomePage', () => {
  it('renders the system name heading', () => {
    renderPage();
    expect(screen.getAllByText(/BrightPath/i).length).toBeGreaterThan(0);
  });

  it('shows Login link when not authenticated', () => {
    renderPage(false);
    expect(screen.getAllByRole('link', { name: /login/i }).length).toBeGreaterThan(0);
  });

  it('shows Open Portal link when authenticated', () => {
    renderPage(true);
    expect(screen.getAllByRole('link', { name: /open portal/i }).length).toBeGreaterThan(0);
  });

  it('renders About us section', () => {
    renderPage();
    expect(screen.getAllByText(/about us/i).length).toBeGreaterThan(0);
  });

  it('renders Contact us section', () => {
    renderPage();
    expect(screen.getAllByText(/contact us/i).length).toBeGreaterThan(0);
  });

  it('renders school phone number', () => {
    renderPage();
    expect(screen.getByText(/\+94 11 234 5678/)).toBeInTheDocument();
  });

  it('renders school email', () => {
    renderPage();
    expect(screen.getByText('info@brightpath.lk')).toBeInTheDocument();
  });
});
