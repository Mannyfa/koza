import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import InstallPrompt, { openInstallPrompt, SHOW_AFTER_MS } from './InstallPrompt';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36';
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36';

const setUserAgent = (ua) => Object.defineProperty(window.navigator, 'userAgent', { value: ua, configurable: true });
const passTime = (ms = SHOW_AFTER_MS) => act(() => { jest.advanceTimersByTime(ms); });
// The pop-up fades out before it leaves the page
const expectClosed = async () => {
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
};

beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    window.matchMedia = jest.fn(() => ({ matches: false }));
});
afterEach(() => jest.useRealTimers());

test('iPhone: step cards appear after 20 seconds of browsing', () => {
    setUserAgent(IPHONE);
    render(<InstallPrompt currentPage="home" />);
    passTime(SHOW_AFTER_MS - 1000);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    passTime(1000);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('1. Tap Share')).toBeInTheDocument();
    expect(screen.getByText('2. Tap “Add to Home Screen”')).toBeInTheDocument();
    expect(screen.getByText('3. Tap “Add”')).toBeInTheDocument();
});

test('Android: one Install button opens the browser’s install prompt', async () => {
    setUserAgent(ANDROID);
    render(<InstallPrompt currentPage="shop" />);
    const prompt = jest.fn();
    const event = new Event('beforeinstallprompt');
    Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    act(() => { window.dispatchEvent(event); });
    passTime();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Install' })); });
    expect(prompt).toHaveBeenCalled();
    jest.useRealTimers();
    await expectClosed();
});

test('waits until checkout is finished, and "Maybe later" snoozes it', async () => {
    setUserAgent(IPHONE);
    const { rerender } = render(<InstallPrompt currentPage="checkout" />);
    passTime();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rerender(<InstallPrompt currentPage="home" />);
    fireEvent.click(screen.getByRole('button', { name: 'Maybe later' }));
    jest.useRealTimers();
    await expectClosed();
    expect(Number(localStorage.getItem('installPromptDismissedAt'))).toBeGreaterThan(0);
});

test('not shown again within 14 days, but the footer link still opens it', () => {
    setUserAgent(IPHONE);
    localStorage.setItem('installPromptDismissedAt', String(Date.now()));
    render(<InstallPrompt currentPage="home" />);
    passTime();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { openInstallPrompt(); });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('never shown when already opened from the home screen, or on a desktop browser that cannot install', () => {
    setUserAgent(IPHONE);
    window.matchMedia = jest.fn(() => ({ matches: true }));
    const { unmount } = render(<InstallPrompt currentPage="home" />);
    passTime();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    unmount();

    setUserAgent(DESKTOP);
    window.matchMedia = jest.fn(() => ({ matches: false }));
    render(<InstallPrompt currentPage="home" />);
    passTime();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
