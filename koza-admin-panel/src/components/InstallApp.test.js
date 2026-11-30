import { act, fireEvent, render, screen } from '@testing-library/react';
import InstallApp from './InstallApp';

const setUserAgent = (ua) => Object.defineProperty(window.navigator, 'userAgent', { value: ua, configurable: true });

beforeEach(() => { window.matchMedia = jest.fn(() => ({ matches: false })); });

test('iPhone: shows the three home-screen steps', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1');
    const onDone = jest.fn();
    render(<InstallApp onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Install app' }));
    expect(onDone).toHaveBeenCalled();
    expect(screen.getByText('Install OPV Admin')).toBeInTheDocument();
    expect(screen.getByText('1. Tap Share')).toBeInTheDocument();
    expect(screen.getByText('3. Tap “Add”')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByText('Install OPV Admin')).not.toBeInTheDocument();
});

test('Chrome / Android: uses the browser’s one-tap install, then hides the option', async () => {
    setUserAgent('Mozilla/5.0 (Linux; Android 14) Chrome/120.0 Mobile Safari/537.36');
    render(<InstallApp />);
    const prompt = jest.fn();
    const event = Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    act(() => { window.dispatchEvent(event); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Install app' })); });
    expect(prompt).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Install app' })).not.toBeInTheDocument();
});

test('hidden when the admin panel is already running as an installed app', () => {
    window.matchMedia = jest.fn(() => ({ matches: true }));
    render(<InstallApp />);
    expect(screen.queryByRole('button', { name: 'Install app' })).not.toBeInTheDocument();
});
