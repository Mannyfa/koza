import { render, screen } from '@testing-library/react';
import OrdersPage from './OrdersPage';
import { formatOrderDate } from '../utils/formatters';

test('order history shows when each order was placed', () => {
    const orders = [{ _id: '64b0000000000000000a1b2c', date: '2026-12-08T10:37:00Z', total: 6000, status: 'Delivered', cart: [{ name: 'Storm', quantity: 1 }] }];
    render(<OrdersPage orders={orders} onNavigate={() => {}} />);
    expect(screen.getByText('Order #0A1B2C')).toBeInTheDocument();
    expect(screen.getByText('8 December 2026 at 11:37 am')).toBeInTheDocument(); // 10:37 UTC = 11:37 in Lagos
    expect(screen.getByText(/Placed on/)).toBeInTheDocument();
});

test('a missing or broken date is left out instead of showing "Invalid Date"', () => {
    expect(formatOrderDate(undefined)).toBe('');
    expect(formatOrderDate('not a date')).toBe('');
});
