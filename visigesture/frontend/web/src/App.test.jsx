import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

function renderAtRoute(initialPath) {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe('VisiGesture routing and auth form validation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated visitors from /dashboard to /login', async () => {
    renderAtRoute('/dashboard');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('validates login fields before calling the API', async () => {
    renderAtRoute('/login');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/enter your email address or mobile number/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();
  });

  it('validates signup required fields and password confirmation mismatch', async () => {
    renderAtRoute('/signup');

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Avery Quinn' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'avery@example.com' } });
    fireEvent.change(screen.getByLabelText(/mobile number/i), { target: { value: '+15550102020' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'StrongPass123' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Mismatch123' } });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });
});
