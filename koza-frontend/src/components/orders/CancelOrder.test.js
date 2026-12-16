import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import OrdersPage from '../../pages/OrdersPage';
import TrackOrderPage from '../../pages/TrackOrderPage';
import ShopFilters from '../shop/ShopFilters';
import { DEFAULT_FILTERS } from '../../utils/filters';

const json = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });
afterEach(() => jest.resetAllMocks());

const processing = { _id: '64b0000000000000000a1b2c', date: '2026-12-08T10:37:00Z', total: 6000, status: 'Processing', cart: [{ name: 'Storm', quantity: 1 }] };

test('signed-in customer can cancel a processing order after seeing the refund note', async () => {
    const onCancelOrder = jest.fn(() => Promise.resolve());
    render(<OrdersPage orders={[processing]} onNavigate={() => {}} onCancelOrder={onCancelOrder} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    expect(screen.getAllByText(/Refunds take 1 to 2 weeks after cancellation\./).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Reason (optional)'), { target: { value: 'Ordered by mistake' } });
    fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel order' }));
    await waitFor(() => expect(onCancelOrder).toHaveBeenCalledWith(processing, 'Ordered by mistake'));
});

test('"Keep my order" backs out, and shipped orders have no cancel option', () => {
    const onCancelOrder = jest.fn();
    const shipped = { ...processing, _id: '64b0000000000000000d4e5f', status: 'Shipped' };
    render(<OrdersPage orders={[processing, shipped]} onNavigate={() => {}} onCancelOrder={onCancelOrder} />);
    expect(screen.getAllByRole('button', { name: 'Cancel order' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep my order' }));
    expect(onCancelOrder).not.toHaveBeenCalled();
});

test('cancelled orders show whether the refund is on its way or sent', () => {
    render(<OrdersPage onNavigate={() => {}} orders={[
        { ...processing, status: 'Cancelled', refundStatus: 'Pending', cancelledAt: '2026-12-09T09:00:00Z' },
        { ...processing, _id: '64b0000000000000000aaaaa', status: 'Cancelled', refundStatus: 'Refunded', refundedAt: '2026-12-12T09:00:00Z' },
    ]} />);
    expect(screen.getByText('Refund in progress')).toBeInTheDocument();
    expect(screen.getByText('Refund sent')).toBeInTheDocument();
});

test('guest can cancel from Track Your Order with the same email and order number', async () => {
    const tracked = { orderNumber: '0A1B2C', status: 'Processing', date: '2026-12-08T10:37:00Z', total: 6000, items: [{ name: 'Storm', quantity: 1, price: 6000 }] };
    global.fetch = jest.fn((url) => (url.endsWith('/orders/track/cancel')
        ? json(200, { order: { ...tracked, status: 'Cancelled', refundStatus: 'Pending' } })
        : json(200, { order: tracked })));
    render(<TrackOrderPage onNavigate={() => {}} />);
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ada@mail.com' } });
    fireEvent.change(screen.getByLabelText('Order number'), { target: { value: '0a1b2c' } });
    fireEvent.click(screen.getByRole('button', { name: 'Track Order' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel order' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel order' }));
    expect(await screen.findByText('Refund in progress')).toBeInTheDocument();
    const [, options] = global.fetch.mock.calls.find(([url]) => url.endsWith('/orders/track/cancel'));
    expect(JSON.parse(options.body)).toMatchObject({ email: 'ada@mail.com', orderNumber: '0A1B2C' });
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
});

test('a refused cancellation shows the reason', async () => {
    const onCancelOrder = jest.fn(() => Promise.reject(new Error('This order has already been shipped, so it can no longer be cancelled online.')));
    render(<OrdersPage orders={[processing]} onNavigate={() => {}} onCancelOrder={onCancelOrder} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, cancel order' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already been shipped/);
});

test('shop: "In stock only" and "Out of stock" switch each other off', () => {
    const onChange = jest.fn();
    render(<ShopFilters filters={{ ...DEFAULT_FILTERS, inStockOnly: true }} onChange={onChange} categories={[]} totalCount={3} resultCount={2} />);
    fireEvent.click(screen.getByLabelText('Out of stock'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ outOfStockOnly: true, inStockOnly: false }));
});
