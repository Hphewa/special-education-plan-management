import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/authContext.js';

// Default mock user for each role
export const mockUsers = {
  admin: { id: 'admin1', _id: 'admin1', fullName: 'Admin User', role: 'ADMIN', email: 'admin@school.com' },
  teacher: { id: 'teacher1', _id: 'teacher1', fullName: 'Jane Teacher', role: 'TEACHER', email: 'teacher@school.com' },
  parent: { id: 'parent1', _id: 'parent1', fullName: 'John Parent', role: 'PARENT', email: 'parent@school.com' },
};

// Renders a component wrapped in MemoryRouter + AuthContext
export function renderWithProviders(ui, {
  user = mockUsers.admin,
  initialEntries = ['/'],
  route = '/',
} = {}) {
  const authValue = {
    user,
    token: 'mock-token',
    isAuthenticated: true,
    booting: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  };

  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthContext.Provider value={authValue}>
        {ui}
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

// Renders for unauthenticated state
export function renderUnauthenticated(ui) {
  const authValue = {
    user: null,
    token: null,
    isAuthenticated: false,
    booting: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  };

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={authValue}>
        {ui}
      </AuthContext.Provider>
    </MemoryRouter>
  );
}
