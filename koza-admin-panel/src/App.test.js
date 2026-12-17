import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { FeedbackProvider } from './components/Feedback';
import { clearResourceCache } from './hooks/useCachedResource';
import EnrollmentsPage from './pages/EnrollmentsPage';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';

jest.mock('recharts', () => ({
    ResponsiveContainer: ({ children }) => <div>{children}</div>,
    LineChart: ({ children }) => <div>{children}</div>,
    Line: () => null, XAxis: () => null, YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null,
}));

const json = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

const PRODUCTS = [
    { _id: 'p1', name: 'Oud Royale', price: 30000, bottleSize: '50ml', stockAmount: 5, isActive: true, category: 'Perfume' },
    { _id: 'p2', name: 'Liora Diffuser', price: 12000, bottleSize: '100ml', stockAmount: 9, isActive: true, category: 'Diffuser' },
];

/** Fake backend: answers by method + path, records every call. */
const mockServer = (routes) => {
    global.fetch = jest.fn((url, options = {}) => {
        const key = `${options.method || 'GET'} ${url.replace(/^.*\/api/, '')}`;
        const handler = routes[key];
        if (!handler) throw new Error(`Unexpected request: ${key}`);
        return handler(options);
    });
};

const renderWithFeedback = (ui) => render(<FeedbackProvider>{ui}</FeedbackProvider>);
const callsTo = (key) => global.fetch.mock.calls.filter(([url, o = {}]) => `${o.method || 'GET'} ${url.replace(/^.*\/api/, '')}` === key);

beforeEach(() => {
    clearResourceCache();
    localStorage.clear();
    window.alert = jest.fn();
    window.confirm = jest.fn();
});

test('shows the login screen when signed out', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /admin login/i })).toBeInTheDocument();
});

test('editing a product updates the row in place, with an in-app notice and no reload', async () => {
    mockServer({
        'GET /products?preview=1': () => json(200, { data: { products: PRODUCTS } }),
        'GET /products/categories': () => json(200, { categories: ['Perfume', 'Diffuser', 'Car Diffuser'] }),
        'PUT /products/p1': () => json(200, { data: { product: { ...PRODUCTS[0], name: 'Oud Royale Intense', category: 'Car Diffuser' } } }),
    });
    renderWithFeedback(<ProductsPage adminRole="manager" />);

    const row = (await screen.findByText('Oud Royale')).closest('tr');
    fireEvent.click(within(row).getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('option', { name: 'Car Diffuser' })).toBeInTheDocument(); // list came from the backend
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('"Oud Royale Intense" updated');
    expect(screen.getByText('Oud Royale Intense')).toBeInTheDocument();
    expect(screen.queryByText(/loading products/i)).not.toBeInTheDocument();
    expect(callsTo('GET /products?preview=1')).toHaveLength(1); // the list was not downloaded again
    expect(window.alert).not.toHaveBeenCalled();
});

test('deleting asks in an in-app dialog and removes only that row', async () => {
    mockServer({
        'GET /products?preview=1': () => json(200, { data: { products: PRODUCTS } }),
        'GET /products/categories': () => json(200, { categories: ['Perfume'] }),
        'DELETE /products/p2': () => Promise.resolve({ ok: true, status: 204, json: () => Promise.resolve(null) }),
    });
    renderWithFeedback(<ProductsPage adminRole="superadmin" />);

    const row = (await screen.findByText('Liora Diffuser')).closest('tr');
    fireEvent.click(within(row).getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('Liora Diffuser');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.queryByText('Liora Diffuser')).not.toBeInTheDocument());
    expect(screen.getByText('Oud Royale')).toBeInTheDocument();
    expect(window.confirm).not.toHaveBeenCalled();
});

test('a failed save shows the error and keeps the form open', async () => {
    mockServer({
        'GET /products?preview=1': () => json(200, { data: { products: PRODUCTS } }),
        'GET /products/categories': () => json(200, { categories: ['Perfume'] }),
        'PUT /products/p1': () => json(400, { message: 'Price must be a number' }),
    });
    renderWithFeedback(<ProductsPage adminRole="manager" />);
    fireEvent.click(within((await screen.findByText('Oud Royale')).closest('tr')).getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Price must be a number');
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
});

test('order status changes instantly and rolls back if the server refuses', async () => {
    const orders = [{ id: 'aaaaaaaaaaaa111111', reference: 'R1', status: 'Processing', total: 5000, date: '2026-11-01', customer: { name: 'Ada', email: 'ada@x.com' }, cart: [] }];
    let fail = false;
    mockServer({
        'GET /orders': () => json(200, { data: { orders } }),
        'PATCH /orders/aaaaaaaaaaaa111111/status': () => (fail ? json(500, { message: 'Email service down' }) : json(200, { order: {} })),
    });
    renderWithFeedback(<OrdersPage adminRole="manager" />);

    const select = await screen.findByLabelText('Status for order 111111');
    fireEvent.change(select, { target: { value: 'Shipped' } });
    expect(select).toHaveValue('Shipped');
    expect(await screen.findByRole('status')).toHaveTextContent('Order #111111 marked Shipped');

    fail = true;
    fireEvent.change(select, { target: { value: 'Delivered' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Email service down');
    await waitFor(() => expect(select).toHaveValue('Shipped'));
    expect(callsTo('GET /orders')).toHaveLength(1);
});

test('changing an enrollment status tells the admin the student was emailed', async () => {
    const enrollment = { _id: 'e1', reference: 'ENR1', status: 'Paid', amount: 70000, courseTitle: 'Gypsum Craft', format: 'physical', date: '2026-11-01', student: { name: 'Ada Obi', email: 'ada@x.com', phone: '0803' } };
    mockServer({
        'GET /admin/enrollments': () => json(200, { enrollments: [enrollment] }),
        'PATCH /admin/enrollments/e1/status': () => json(200, { enrollment: { ...enrollment, status: 'Contacted' }, emailSent: true }),
    });
    renderWithFeedback(<EnrollmentsPage adminRole="manager" />);

    const select = await screen.findByLabelText('Status for Ada Obi');
    fireEvent.change(select, { target: { value: 'Contacted' } });
    expect(await screen.findByRole('status')).toHaveTextContent('Email sent to the student');
    expect(select).toHaveValue('Contacted');
});

test('cancelling an order needs confirmation in the app', async () => {
    const orders = [{ id: 'bbbbbbbbbbbb222222', reference: 'R2', status: 'Processing', total: 5000, date: '2026-11-01', customer: { name: 'Bayo', email: 'b@x.com' }, cart: [] }];
    mockServer({
        'GET /orders': () => json(200, { data: { orders } }),
        'PATCH /orders/bbbbbbbbbbbb222222/status': () => json(200, { order: {} }),
    });
    renderWithFeedback(<OrdersPage adminRole="manager" />);

    const select = await screen.findByLabelText('Status for order 222222');
    fireEvent.change(select, { target: { value: 'Cancelled' } });
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Keep order' }));
    expect(select).toHaveValue('Processing');
    expect(callsTo('PATCH /orders/bbbbbbbbbbbb222222/status')).toHaveLength(0);
});

test('settings shows whether payments can be confirmed and the webhook address', async () => {
    const SettingsPage = require('./pages/SettingsPage').default;
    mockServer({
        'GET /admin/users': () => json(200, [{ _id: 'a1', name: 'Ope', email: 'ope@x.com', role: 'superadmin' }]),
        'GET /admin/payments-status': () => json(200, {
            ok: false, mode: 'live',
            message: 'Paystack rejected the secret key (Invalid key). Paste the current live secret key into PAYSTACK_SECRET_KEY on Render.',
            webhookUrl: 'https://koza-2fkh.onrender.com/api/payments/webhook',
        }),
    });
    renderWithFeedback(<SettingsPage />);
    expect(await screen.findByText(/payments cannot be confirmed/i)).toBeInTheDocument();
    expect(screen.getByText(/rejected the secret key/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Webhook address')).toHaveValue('https://koza-2fkh.onrender.com/api/payments/webhook');
});

test('orders list and order details show when the order was placed', async () => {
    const orders = [{ id: 'cccccccccccc333333', reference: 'R3', status: 'Delivered', total: 6000, date: '2026-12-08T10:37:00Z', customer: { name: 'Tolu', email: 't@x.com', phone: '0803', address: '20 Olorunishola', city: 'Lagos', state: 'Lagos' }, cart: [{ name: 'Storm', quantity: 1, price: 6000 }] }];
    mockServer({ 'GET /orders': () => json(200, { data: { orders } }) });
    renderWithFeedback(<OrdersPage adminRole="manager" />);

    // 10:37 UTC is 11:37 am in Lagos
    const row = (await screen.findByText('#333333')).closest('tr');
    expect(within(row).getByText(/8 Dec 2026, 11:37\s?am/i)).toBeInTheDocument();
    fireEvent.click(within(row).getByRole('button', { name: /View/ }));
    expect(screen.getByText('Order Placed')).toBeInTheDocument();
    expect(screen.getAllByText(/Tue, 8 Dec 2026, 11:37\s?am/i)).toHaveLength(2);
});

test('customer cancellations show on Orders, and a refund can be marked as sent', async () => {
    const orders = [
        { id: 'dddddddddddd444444', reference: 'R4', status: 'Cancelled', total: 6000, date: '2026-12-08T10:37:00Z', cancelledBy: 'customer', cancelledAt: '2026-12-09T08:00:00Z', cancelReason: 'Ordered by mistake', refundStatus: 'Pending', customer: { name: 'Ada', email: 'a@x.com', phone: '0803', address: 'x', city: 'Lagos', state: 'Lagos' }, cart: [] },
        { id: 'eeeeeeeeeeee555555', reference: 'R5', status: 'Processing', total: 9000, date: '2026-12-08T11:00:00Z', customer: { name: 'Bayo', email: 'b@x.com', phone: '0805', address: 'y', city: 'Lagos', state: 'Lagos' }, cart: [] },
    ];
    mockServer({
        'GET /orders': () => json(200, { data: { orders } }),
        'PATCH /orders/dddddddddddd444444/refund': () => json(200, { order: { refundStatus: 'Refunded', refundedAt: '2026-12-10T09:00:00Z' } }),
    });
    renderWithFeedback(<OrdersPage adminRole="manager" />);

    const row = (await screen.findByText('#444444')).closest('tr');
    expect(within(row).getByText('By customer')).toBeInTheDocument();
    expect(within(row).getByText('↩ Refund due')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Refund due/ }));
    expect(screen.queryByText('#555555')).not.toBeInTheDocument();

    fireEvent.click(within(row).getByRole('button', { name: /View/ }));
    expect(screen.getByText('The customer (from the website)')).toBeInTheDocument();
    expect(screen.getByText('Ordered by mistake')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mark as refunded' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Mark as refunded' }));
    await waitFor(() => expect(callsTo('PATCH /orders/dddddddddddd444444/refund')).toHaveLength(1));
    expect(await screen.findByText(/^Refunded on/)).toBeInTheDocument();
});

test('dashboard lists refunds still to make', async () => {
    mockServer({ 'GET /analytics': () => json(200, { refundsDue: [{ id: 'd4', orderNumber: '444444', customerName: 'Ada', total: 6000, cancelledBy: 'customer', cancelledAt: '2026-12-09T08:00:00Z' }] }) });
    const setPage = jest.fn();
    const AnalyticsPage = require('./pages/AnalyticsPage').default;
    renderWithFeedback(<AnalyticsPage setPage={setPage} />);
    const card = await screen.findByRole('region', { name: 'Refunds to make' });
    expect(within(card).getByText('Refunds to make: 1 · ₦6,000')).toBeInTheDocument();
    expect(within(card).getByText('#444444 · Ada')).toBeInTheDocument();
    fireEvent.click(within(card).getByRole('button', { name: 'Open in Orders →' }));
    expect(setPage).toHaveBeenCalledWith('orders');
});

// --- Opevicky Fashion & Accessories ---
const FashionPage = require('./pages/FashionPage').default;
const FASHION = [
    { _id: 'f1', store: 'fashion', name: 'Floral Midi Dress', price: 18000, stockAmount: 1, isActive: true, department: 'Women', category: 'Dresses', size: 'UK 12', condition: 'Like new', createdAt: '2026-12-10' },
    { _id: 'f2', store: 'fashion', name: 'Gold Hoop Earrings', price: 6000, stockAmount: 0, isActive: true, department: 'Jewellery', category: 'Earrings', condition: 'Very good', createdAt: '2026-12-09' },
];

test('fashion items are kept off the perfume Products page', async () => {
    mockServer({
        'GET /products?preview=1': () => json(200, { data: { products: [...PRODUCTS, ...FASHION] } }),
        'GET /products/categories': () => json(200, { categories: ['Perfume'] }),
    });
    renderWithFeedback(<ProductsPage adminRole="manager" />);
    expect(await screen.findByText('Oud Royale')).toBeInTheDocument();
    expect(screen.queryByText('Floral Midi Dress')).not.toBeInTheDocument();
});

test('Fashion page: coming-soon launch switch, status filters and mark as sold', async () => {
    mockServer({
        'GET /products?preview=1': () => json(200, { data: { products: [...PRODUCTS, ...FASHION] } }),
        'GET /products/categories': () => json(200, { categories: [], fashion: { departments: { Women: ['Dresses'], Men: ['Shoes'], Jewellery: ['Earrings'] }, conditions: ['Like new', 'Good'] } }),
        'GET /site-settings': () => json(200, { fashionLaunched: false }),
        'PATCH /admin/site-settings': () => json(200, { fashionLaunched: true }),
        'PATCH /products/f1/availability': () => json(200, { data: { product: { ...FASHION[0], stockAmount: 0 } } }),
    });
    renderWithFeedback(<FashionPage adminRole="manager" />);

    const launch = await screen.findByRole('region', { name: 'Launch status' });
    expect(await within(launch).findByText('● Coming soon')).toBeInTheDocument();
    expect(within(launch).getByRole('link', { name: /Preview on website/ })).toHaveAttribute('href', expect.stringMatching(/\/fashion\?preview=1$/));
    expect(screen.queryByText('Oud Royale')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sold' }));
    expect(screen.queryByText('Floral Midi Dress')).not.toBeInTheDocument();
    expect(screen.getByText('Gold Hoop Earrings')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('group', { name: 'Filter by status' })).getByRole('button', { name: 'All' }));

    const row = (await screen.findByText('Floral Midi Dress')).closest('tr');
    fireEvent.click(within(row).getByRole('button', { name: 'Mark sold' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Mark as sold' }));
    await waitFor(() => expect(callsTo('PATCH /products/f1/availability')).toHaveLength(1));
    expect(JSON.parse(callsTo('PATCH /products/f1/availability')[0][1].body)).toEqual({ sold: true });
    expect(await within(row).findByRole('button', { name: 'Relist' })).toBeInTheDocument();

    fireEvent.click(within(launch).getByRole('button', { name: 'Launch section' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Launch now' }));
    expect(await within(launch).findByText('● Live on the website')).toBeInTheDocument();
    expect(JSON.parse(callsTo('PATCH /admin/site-settings')[0][1].body)).toEqual({ fashionLaunched: true });
});

test('adding a fashion item sends the fashion fields and measurements', async () => {
    mockServer({
        'GET /products?preview=1': () => json(200, { data: { products: [] } }),
        'GET /products/categories': () => json(200, { categories: [] }),
        'GET /site-settings': () => json(200, { fashionLaunched: false }),
        'POST /products': (options) => json(201, { data: { product: { _id: 'f9', store: 'fashion', stockAmount: 1, ...Object.fromEntries(options.body.entries()) } } }),
    });
    renderWithFeedback(<FashionPage adminRole="manager" />);
    expect(await screen.findByText(/No fashion items yet/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Add Item' }));
    fireEvent.change(screen.getByLabelText('Item name'), { target: { value: 'Denim Jacket' } });
    fireEvent.change(screen.getByLabelText('Department'), { target: { value: 'Men' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Jackets & Outerwear' } });
    // Suggested measurements appear for the category
    fireEvent.change(screen.getByLabelText('Chest value'), { target: { value: '44 in' } });
    fireEvent.click(screen.getByLabelText(/^Good/));
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'L' } });
    fireEvent.change(screen.getByLabelText('Price (₦)'), { target: { value: '15000' } });
    const photo = new File(['x'], 'front.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText(/Photos/), { target: { files: [photo] } });
    fireEvent.submit(screen.getByRole('button', { name: 'Add Item' }).closest('form'));

    await waitFor(() => expect(callsTo('POST /products')).toHaveLength(1));
    const sent = callsTo('POST /products')[0][1].body;
    expect(sent.get('store')).toBe('fashion');
    expect(sent.get('department')).toBe('Men');
    expect(sent.get('condition')).toBe('Good');
    expect(JSON.parse(sent.get('measurements'))).toEqual([{ label: 'Chest', value: '44 in' }]);
    expect(sent.getAll('images')).toHaveLength(1);
    expect(await screen.findByText('Denim Jacket')).toBeInTheDocument();
});
