import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { ConversationPanel } from './components/dashboard/ConversationPanel';
import { ProgressSection } from './components/dashboard/ProgressSection';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  );
}

function renderAt(path) {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe('v0.2 web features', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('runs the two-step password reset flow', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).endsWith('/auth/password-reset/request')) {
        return jsonResponse({ message: 'If an account matches, a reset code has been issued.', devCode: '12345678', expiresInMinutes: 15 });
      }
      return jsonResponse({ message: 'Password has been reset.' });
    });

    renderAt('/forgot-password');
    fireEvent.change(screen.getByLabelText(/email or mobile number/i), { target: { value: 'sam@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /send reset code/i }));

    expect(await screen.findByText('12345678')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/reset code/i), { target: { value: '12345678' } });
    fireEvent.change(screen.getByLabelText(/^new password$/i), { target: { value: 'NewPassword1' } });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), { target: { value: 'NewPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: /set new password/i }));

    expect(await screen.findByText(/your password has been reset/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const confirmBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(confirmBody).toEqual({ code: '12345678', newPassword: 'NewPassword1' });
  });

  it('login page links to password reset', () => {
    renderAt('/login');
    expect(screen.getByRole('link', { name: /forgot your password/i })).toHaveAttribute('href', '/forgot-password');
  });

  it('translates the sign queue through the backend and clears it', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).endsWith('/translate/status')) return jsonResponse({ llmEnabled: false });
      return jsonResponse({ text: 'Hello, Ann.', engine: 'rules', note: 'Rule-based formatter' });
    });
    const onClear = vi.fn();
    render(<ConversationPanel queue={['HELLO', 'A', 'N', 'N']} onClearQueue={onClear} autoSpeak={false} />);

    expect(await screen.findByText(/rule-based translation/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /translate & send signs \(4\)/i }));

    expect(await screen.findByText('Hello, Ann.')).toBeInTheDocument();
    expect(screen.getByText(/gloss: hello a n n/i)).toBeInTheDocument();
    await waitFor(() => expect(onClear).toHaveBeenCalled());
  });

  it('shows persisted progress and lets the user clear history', () => {
    const onClear = vi.fn();
    render(
      <ProgressSection
        demoXp={50}
        practicedPoses={['A', 'J']}
        recentDetections={[{ id: '1', sign: 'J', heuristicScore: 0.7, engine: 'motion', timestamp: 'now' }]}
        detectionCount={12}
        quizBestScore={4}
        syncState="synced"
        onClearHistory={onClear}
      />
    );
    expect(screen.getByText(/synced to your account/i)).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText(/via motion/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /clear history/i }));
    expect(onClear).toHaveBeenCalled();
  });
});
