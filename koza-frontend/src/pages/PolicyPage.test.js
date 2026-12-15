import { fireEvent, render, screen, within } from '@testing-library/react';
import PolicyPage from './PolicyPage';
import Footer from '../components/layout/Footer';

test('business policy shows all ten numbered sections with a contents list', () => {
    render(<PolicyPage page="policies" onNavigate={() => {}} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Opevicky Scents Business Policy' })).toBeInTheDocument();
    const contents = within(screen.getByRole('navigation', { name: 'Contents' }));
    expect(contents.getAllByRole('link')).toHaveLength(10);
    expect(screen.getByRole('heading', { level: 2, name: /^1\.\s*Returns, Refunds & Exchange Policy$/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /^10\.\s*Product Information & Usage Policy$/ })).toBeInTheDocument();
    expect(screen.getByText('We currently do not accept Cash on Delivery (COD).')).toBeInTheDocument();
    expect(screen.getByText('Orders are processed after full payment has been confirmed.')).toBeInTheDocument();
});

test('delivery page shows its sections and links to the business policy', () => {
    const onNavigate = jest.fn();
    render(<PolicyPage page="delivery" onNavigate={onNavigate} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Delivery Information & Policy' })).toBeInTheDocument();
    expect(screen.getByText(/Deliveries to other states typically take 2–4 business days/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Read our Business Policy' }));
    expect(onNavigate).toHaveBeenCalledWith('policies');
});

test('footer links open both policy pages', () => {
    const onNavigate = jest.fn();
    render(<Footer onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delivery Information' }));
    fireEvent.click(screen.getByRole('button', { name: 'Business Policy' }));
    expect(onNavigate.mock.calls).toEqual([['delivery'], ['policies']]);
});
