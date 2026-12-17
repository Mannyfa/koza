import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { AnnouncementBar, FashionHomeBanner } from '../components/fashion/FashionAnnouncement';
import ProductCard from '../components/product/ProductCard';
import { applyFashionFilters, DEFAULT_FASHION_FILTERS, sizeOptions } from '../utils/fashionFilters';
import { productSlug } from '../utils/formatters';
import FashionPage from './FashionPage';
import ProductDetailPage from './ProductDetailPage';

const piece = (fields) => ({ store: 'fashion', price: 10000, stockAmount: 1, isActive: true, condition: 'Like new', reviews: [], images: [], ...fields });
const DRESS = piece({ id: 'd1', _id: '64b0000000000000000d1d1d', name: 'Floral Midi Dress', department: 'Women', category: 'Dresses', size: 'M', createdAt: '2026-12-10', measurements: [{ label: 'Bust', value: '18 in' }], flaws: 'Tiny mark on the hem', brand: 'Zara' });
const SKIRT = piece({ id: 's1', name: 'Pleated Skirt', department: 'Women', category: 'Skirts', size: 'S', price: 4000, createdAt: '2026-12-12' });
const SOLD_TOP = piece({ id: 't1', name: 'Silk Top', department: 'Women', category: 'Tops', size: 'L', stockAmount: 0, createdAt: '2026-12-14' });
const SHIRT = piece({ id: 'm1', name: 'Linen Shirt', department: 'Men', category: 'Shirts & Tops', size: 'XL', createdAt: '2026-12-11' });
const PERFUME = { id: 'p1', name: 'Storm', price: 20000, stockAmount: 4, bottleSize: '100ml' };
const ITEMS = [DRESS, SKIRT, SOLD_TOP, SHIRT, PERFUME];

beforeEach(() => {
    window.scrollTo = jest.fn();
    localStorage.clear();
    sessionStorage.clear();
});
afterEach(() => jest.restoreAllMocks());

const renderFashion = (props) => render(
    <FashionPage page="fashion" isOpen allProducts={ITEMS} loading={false} onNavigate={jest.fn()} onProductClick={jest.fn()} {...props} />,
);

test('before launch, every fashion page shows a big Coming Soon', () => {
    const onNavigate = jest.fn();
    renderFashion({ isOpen: false, page: 'fashion/women', onNavigate });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Coming\s*Soon/i);
    expect(screen.getByRole('heading', { name: 'Opevicky Fashion & Accessories' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tell me when it opens' })).toHaveAttribute('href', expect.stringContaining('wa.me'));
    expect(screen.queryByText('Floral Midi Dress')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Shop fragrances' }));
    expect(onNavigate).toHaveBeenCalledWith('shop');
});

test('the shop lists only fashion pieces, available first, with sold pieces marked', () => {
    renderFashion();
    expect(screen.queryByText('Storm')).not.toBeInTheDocument();
    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(['Pleated Skirt', 'Linen Shirt', 'Floral Midi Dress', 'Silk Top']); // newest first, sold last
    expect(screen.getByText('4 pieces')).toBeInTheDocument();
    expect(screen.getAllByText('One of a kind').length).toBe(3);
    expect(screen.getAllByText('Sold').length).toBeGreaterThan(0);
});

test('department pages filter by department, size and "hide sold"', () => {
    const onNavigate = jest.fn();
    renderFashion({ page: 'fashion/women', onNavigate });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Women’s Fashion');
    expect(screen.queryByText('Linen Shirt')).not.toBeInTheDocument();

    expect(within(screen.getByLabelText('Size')).getAllByRole('option').map((o) => o.textContent)).toEqual(['All sizes', 'S', 'M', 'L']);
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'M' } });
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Floral Midi Dress']);

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    fireEvent.click(screen.getByLabelText('Hide sold pieces'));
    expect(screen.queryByText('Silk Top')).not.toBeInTheDocument();

    fireEvent.click(within(screen.getByRole('navigation', { name: 'Departments' })).getByRole('button', { name: 'Men' }));
    expect(onNavigate).toHaveBeenCalledWith('fashion/men');
});

test('the admin preview shows a banner explaining checkout is still closed', () => {
    renderFashion({ isPreview: true });
    expect(screen.getByRole('status')).toHaveTextContent(/Preview: customers still see “Coming soon”/);
});

test('item page shows condition, measurements and flaws, and sells exactly one', () => {
    const onAddToCart = jest.fn();
    const { rerender } = render(<ProductDetailPage product={DRESS} onAddToCart={onAddToCart} onBack={jest.fn()} orders={[]} onSubmitReview={jest.fn()} />);
    expect(screen.getByText('Like new')).toBeInTheDocument();
    expect(screen.getByText(/Worn once or twice/)).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Bust 18 in/ })).toBeInTheDocument();
    expect(screen.getByText('Tiny mark on the hem')).toBeInTheDocument();
    expect(screen.getByText('Zara')).toBeInTheDocument();
    expect(screen.queryByLabelText('Increase quantity')).not.toBeInTheDocument();
    expect(screen.queryByText(/Reviews/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add to Bag' }));
    expect(onAddToCart).toHaveBeenCalledWith(DRESS, 1);

    rerender(<ProductDetailPage product={DRESS} inCart onAddToCart={onAddToCart} onBack={jest.fn()} orders={[]} onSubmitReview={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'In your bag' })).toBeDisabled();
    rerender(<ProductDetailPage product={DRESS} canBuy={false} onAddToCart={onAddToCart} onBack={jest.fn()} orders={[]} onSubmitReview={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Available at launch' })).toBeDisabled();
    rerender(<ProductDetailPage product={SOLD_TOP} onAddToCart={onAddToCart} onBack={jest.fn()} orders={[]} onSubmitReview={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Sold' })).toBeDisabled();
});

test('product cards show size and condition for fashion, bottle size for perfume', () => {
    render(<><ProductCard product={DRESS} onProductClick={jest.fn()} /><ProductCard product={PERFUME} onProductClick={jest.fn()} /></>);
    expect(screen.getByText('Size M · Like new')).toBeInTheDocument();
    expect(screen.getByText('Size: 100ml')).toBeInTheDocument();
});

test('announcement bar: coming soon, links to the section, and can be dismissed', () => {
    const onNavigate = jest.fn();
    const { unmount } = render(<AnnouncementBar launched={false} onNavigate={onNavigate} currentPage="home" />);
    const bar = screen.getByRole('region', { name: 'Announcement' });
    expect(bar).toHaveTextContent('Coming soon');
    expect(bar).toHaveTextContent('Opevicky Fashion & Accessories');
    fireEvent.click(within(bar).getByRole('button', { name: /Opevicky Fashion & Accessories/ }));
    expect(onNavigate).toHaveBeenCalledWith('fashion');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss announcement' }));
    expect(screen.queryByRole('region', { name: 'Announcement' })).not.toBeInTheDocument();
    unmount();

    // Stays hidden while still "coming soon", and comes back once the section opens
    render(<AnnouncementBar launched={false} onNavigate={onNavigate} currentPage="home" />);
    expect(screen.queryByRole('region', { name: 'Announcement' })).not.toBeInTheDocument();
    render(<AnnouncementBar launched onNavigate={onNavigate} currentPage="home" />);
    expect(screen.getByRole('region', { name: 'Announcement' })).toHaveTextContent('Now open');
});

test('home banner announces the section', () => {
    const onNavigate = jest.fn();
    render(<FashionHomeBanner launched={false} onNavigate={onNavigate} />);
    expect(screen.getByRole('heading', { name: 'Opevicky Fashion & Accessories' })).toBeInTheDocument();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Take a first look' }));
    expect(onNavigate).toHaveBeenCalledWith('fashion');
});

test('filters and helpers', () => {
    expect(applyFashionFilters(ITEMS, 'Women', { ...DEFAULT_FASHION_FILTERS, price: 'under-5000' }).map((p) => p.name)).toEqual(['Pleated Skirt']);
    expect(applyFashionFilters(ITEMS, '', { ...DEFAULT_FASHION_FILTERS, sort: 'price-asc' }).map((p) => p.name)).toEqual(['Pleated Skirt', 'Floral Midi Dress', 'Linen Shirt', 'Silk Top']); // equal prices keep their order
    expect(sizeOptions([piece({ size: '42' }), piece({ size: 'XS' }), piece({ size: 'UK 10' }), piece({ size: 'M' })], '')).toEqual(['XS', 'M', 'UK 10', '42']);
    expect(productSlug(DRESS)).toBe('floral-midi-dress-m-0d1d1d');
});

describe('whole site', () => {
    const answer = (settings) => jest.fn((url) => Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: () => Promise.resolve(String(url).includes('/site-settings') ? settings : { data: { products: [PERFUME] } }),
    }));

    test('home page and menu announce the section as coming soon', async () => {
        window.history.pushState({}, '', '/');
        global.fetch = answer({ fashionLaunched: false });
        render(<App />);
        expect(await screen.findByRole('region', { name: 'Announcement' })).toHaveTextContent('Coming soon');
        expect(screen.getByRole('heading', { name: 'Opevicky Fashion & Accessories' })).toBeInTheDocument();
        expect(screen.getAllByText('Soon').length).toBeGreaterThan(0);
    });

    test('/fashion shows Coming Soon until launch', async () => {
        window.history.pushState({}, '', '/fashion');
        global.fetch = answer({ fashionLaunched: false });
        render(<App />);
        expect(await screen.findByRole('link', { name: 'Tell me when it opens' })).toBeInTheDocument();
        // The top strip isn't repeated on the section's own page
        expect(screen.queryByRole('region', { name: 'Announcement' })).not.toBeInTheDocument();
    });

    test('the preview link opens the finished section and asks the API for fashion items', async () => {
        window.history.pushState({}, '', '/fashion?preview=1');
        global.fetch = answer({ fashionLaunched: false });
        await act(async () => { render(<App />); });
        expect(await screen.findByText(/Preview: customers still see/)).toBeInTheDocument();
        expect(global.fetch.mock.calls.some(([url]) => String(url).endsWith('/products?preview=1'))).toBe(true);
        expect(window.location.search).toBe('');
    });
});

test('checkout holds fashion pieces with this browser’s id and releases them if the payment window is closed', async () => {
    const CheckoutPage = require('./CheckoutPage').default;
    let paystackOptions;
    window.PaystackPop = { setup: (options) => { paystackOptions = options; return { openIframe: () => {} }; } };
    global.fetch = jest.fn((url) => Promise.resolve({
        ok: true,
        json: () => Promise.resolve(String(url).endsWith('/validate-cart') ? { total: 10000, heldUntil: '2026-12-17T10:15:00Z' } : { status: 'success' }),
    }));
    render(<CheckoutPage cart={[{ ...DRESS, quantity: 1 }]} currentUser={{ email: 'ada@mail.com' }} onNavigate={jest.fn()} onPaymentSuccess={jest.fn()} />);
    [['Full Name', 'Ada'], ['Phone Number', '0803'], ['Street Address', '1 Road'], ['City', 'Ikeja'], ['State', 'Lagos']].forEach(([label, value]) => {
        const input = screen.queryByLabelText(new RegExp(label, 'i'));
        if (input) fireEvent.change(input, { target: { value } });
    });
    screen.getAllByRole('textbox').forEach((input) => { if (!input.value) fireEvent.change(input, { target: { value: 'x' } }); });

    fireEvent.click(screen.getByRole('button', { name: /pay/i }));
    await act(async () => {});
    const [, validate] = global.fetch.mock.calls.find(([url]) => String(url).endsWith('/orders/validate-cart'));
    const { holdToken } = JSON.parse(validate.body);
    expect(holdToken).toMatch(/^[0-9a-f]{32}$/);

    await act(async () => { paystackOptions.onClose(); });
    const release = global.fetch.mock.calls.find(([url]) => String(url).endsWith('/orders/release-hold'));
    expect(JSON.parse(release[1].body)).toEqual({ holdToken });
    delete window.PaystackPop;
});
