import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { getSeason } from '../../config/season';
import GiftPicks from './GiftPicks';
import SeasonalAnnouncement from './SeasonalAnnouncement';
import SnowLayer from './SnowLayer';

const mockMatchMedia = (matches) => {
    window.matchMedia = jest.fn().mockReturnValue({ matches, addEventListener: jest.fn(), removeEventListener: jest.fn() });
};

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    delete window.matchMedia;
});
afterEach(() => jest.useRealTimers());

describe('getSeason', () => {
    test.each([
        [new Date(2026, 10, 30), null],
        [new Date(2026, 11, 1), 'christmas'],
        [new Date(2026, 11, 30), 'christmas'],
        [new Date(2026, 11, 31), 'newyear'],
        [new Date(2027, 0, 6), 'newyear'],
        [new Date(2027, 0, 7), null],
    ])('%s -> %s', (date, expected) => {
        expect(getSeason(date)).toBe(expected);
    });
});

describe('snow', () => {
    test('toggle flips its label and saves the choice', () => {
        render(<SnowLayer season="christmas" page="home" />);
        fireEvent.click(screen.getByRole('button', { name: 'Turn snow off' }));
        expect(localStorage.getItem('snowEnabled')).toBe('false');
        const button = screen.getByRole('button', { name: 'Turn snow on' });
        expect(button).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(button);
        expect(localStorage.getItem('snowEnabled')).toBe('true');
        expect(screen.getByRole('button', { name: 'Turn snow off' })).toBeInTheDocument();
    });

    test('defaults to off for visitors who prefer reduced motion', () => {
        mockMatchMedia(true);
        render(<SnowLayer season="christmas" page="home" />);
        expect(screen.getByRole('button', { name: 'Turn snow on' })).toBeInTheDocument();
    });

    test('a saved choice beats the reduced-motion default', () => {
        mockMatchMedia(true);
        localStorage.setItem('snowEnabled', 'true');
        render(<SnowLayer season="christmas" page="home" />);
        expect(screen.getByRole('button', { name: 'Turn snow off' })).toBeInTheDocument();
    });

    test('renders the canvas without throwing when canvas is unsupported', () => {
        // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
        const { container } = render(<SnowLayer season="christmas" page="home" />);
        // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
        expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
    });

    test('nothing on checkout, cart or order confirmation, or out of season', () => {
        const { container, rerender } = render(<SnowLayer season="christmas" page="checkout" />);
        expect(container).toBeEmptyDOMElement();
        rerender(<SnowLayer season="christmas" page="cart" />);
        expect(container).toBeEmptyDOMElement();
        rerender(<SnowLayer season={null} page="home" />);
        expect(container).toBeEmptyDOMElement();
    });
});

describe('GiftPicks', () => {
    const perfume = (fields) => ({ stockAmount: 3, isActive: true, ...fields });
    const PRODUCTS = [
        perfume({ id: 'a', name: 'Cheap Scent', price: 15000 }),
        perfume({ id: 'b', name: 'Mid Scent', price: 35000 }),
        perfume({ id: 'c', name: 'Grand Scent', price: 80000 }),
        perfume({ id: 'd', name: 'Sold Out Scent', price: 10000, stockAmount: 0 }),
        perfume({ id: 'e', name: 'Fashion Dress', price: 12000, store: 'fashion' }),
        perfume({ id: 'f', name: 'Hidden Scent', price: 12000, isActive: false }),
    ];
    const renderPicks = (products = PRODUCTS) => render(
        <GiftPicks season="christmas" products={products} loading={false} onProductClick={jest.fn()} onNavigate={jest.fn()} />,
    );

    test('tabs filter by budget and skip fashion, sold-out and inactive items', () => {
        renderPicks();
        expect(screen.getByRole('heading', { name: 'Christmas Gift Picks' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Under ₦20,000', selected: true })).toBeInTheDocument();
        expect(screen.getByText('Cheap Scent')).toBeInTheDocument();
        expect(screen.queryByText('Sold Out Scent')).not.toBeInTheDocument();
        expect(screen.queryByText('Fashion Dress')).not.toBeInTheDocument();
        expect(screen.queryByText('Hidden Scent')).not.toBeInTheDocument();
        expect(screen.queryByText('Mid Scent')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('tab', { name: 'Under ₦50,000' }));
        expect(screen.getByText('Mid Scent')).toBeInTheDocument();
        expect(screen.getByText('Cheap Scent')).toBeInTheDocument();
        expect(screen.queryByText('Grand Scent')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('tab', { name: 'Luxury Gifts' }));
        expect(screen.getByText('Grand Scent')).toBeInTheDocument();
        expect(screen.queryByText('Mid Scent')).not.toBeInTheDocument();
    });

    test('shows a message when a budget has nothing', () => {
        renderPicks([PRODUCTS[0]]);
        fireEvent.click(screen.getByRole('tab', { name: 'Luxury Gifts' }));
        expect(screen.getByText('New gifts are on their way.')).toBeInTheDocument();
    });
});

describe('SeasonalAnnouncement', () => {
    test('out of season it is just the fashion bar', () => {
        render(<SeasonalAnnouncement season={null} launched={false} onNavigate={jest.fn()} currentPage="home" />);
        expect(screen.getByRole('region', { name: 'Announcement' })).toHaveTextContent('Coming soon');
        expect(screen.queryByRole('region', { name: 'Season\'s greetings' })).not.toBeInTheDocument();
    });

    test('in season it starts with the fashion strip, then alternates', () => {
        jest.useFakeTimers();
        const onNavigate = jest.fn();
        render(<SeasonalAnnouncement season="christmas" launched={false} onNavigate={onNavigate} currentPage="home" />);
        expect(screen.getByRole('region', { name: 'Announcement' })).toHaveTextContent('Coming soon');
        expect(screen.queryByRole('region', { name: 'Season\'s greetings' })).not.toBeInTheDocument();

        act(() => { jest.advanceTimersByTime(7000); });
        const strip = screen.getByRole('region', { name: 'Season\'s greetings' });
        expect(strip).toHaveTextContent('Merry Christmas');
        expect(screen.queryByRole('region', { name: 'Announcement' })).not.toBeInTheDocument(); // hidden

        fireEvent.click(within(strip).getByRole('button', { name: /^Merry Christmas.*Opevicky/ }));
        expect(onNavigate).toHaveBeenCalledWith('shop');

        act(() => { jest.advanceTimersByTime(7000); });
        expect(screen.getByRole('region', { name: 'Announcement' })).toBeInTheDocument();
    });

    test('dismissing the Christmas message remembers it', () => {
        jest.useFakeTimers();
        render(<SeasonalAnnouncement season="christmas" launched={false} onNavigate={jest.fn()} currentPage="home" />);
        act(() => { jest.advanceTimersByTime(7000); });
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss Merry Christmas message' }));
        expect(localStorage.getItem('seasonBannerDismissed')).toBe('christmas');
        expect(screen.queryByRole('region', { name: 'Season\'s greetings' })).not.toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Announcement' })).toBeInTheDocument();
        act(() => { jest.advanceTimersByTime(14000); });
        expect(screen.queryByRole('region', { name: 'Season\'s greetings' })).not.toBeInTheDocument();
    });

    test('on a fashion page, or after the fashion strip is dismissed, the greeting shows alone', () => {
        const { unmount } = render(<SeasonalAnnouncement season="newyear" launched={false} onNavigate={jest.fn()} currentPage="fashion/women" />);
        expect(screen.getByRole('region', { name: 'Season\'s greetings' })).toHaveTextContent('Happy New Year');
        unmount();

        render(<SeasonalAnnouncement season="christmas" launched={false} onNavigate={jest.fn()} currentPage="home" />);
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss announcement' }));
        expect(screen.getByRole('region', { name: 'Season\'s greetings' })).toBeInTheDocument();
    });

    test('reduced motion keeps the fashion strip and never rotates', () => {
        jest.useFakeTimers();
        mockMatchMedia(true);
        render(<SeasonalAnnouncement season="christmas" launched={false} onNavigate={jest.fn()} currentPage="home" />);
        act(() => { jest.advanceTimersByTime(30000); });
        expect(screen.getByRole('region', { name: 'Announcement' })).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Season\'s greetings' })).not.toBeInTheDocument();
    });
});
