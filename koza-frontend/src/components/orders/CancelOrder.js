import React, { useState } from 'react';
import { btnPrimary } from '../../styles/classNames';
import { formatOrderDate, formatPrice } from '../../utils/formatters';

/** Shown wherever a customer can cancel. Keep in step with REFUND_TIME_NOTE in the backend. */
export const REFUND_NOTE = 'Refunds take 1 to 2 weeks after cancellation.';

const REASONS = ['Ordered by mistake', 'Ordered the wrong item or size', 'Found a better price', 'Delivery will take too long', 'Other'];

/** Refund progress for a cancelled order. */
export const RefundStatus = ({ order }) => {
    if (order.status !== 'Cancelled' || !order.refundStatus) return null;
    const refunded = order.refundStatus === 'Refunded';
    return (
        <div role="status" className={`border p-4 text-sm leading-relaxed ${refunded ? 'border-green-300 text-green-800 dark:text-green-300' : 'border-[#D4AF37]/60 text-[#111] dark:text-white'}`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] mb-2">{refunded ? 'Refund sent' : 'Refund in progress'}</p>
            {refunded ? (
                <p>We sent your refund of {formatPrice(order.total)}{order.refundedAt ? ` on ${formatOrderDate(order.refundedAt)}` : ''}. Depending on your bank, it can take a few business days to show in your account.</p>
            ) : (
                <p>
                    Your refund of {formatPrice(order.total)} will be paid back to the card or account you paid with. {REFUND_NOTE}
                    {order.cancelledAt && <span className="block text-xs text-gray-500 mt-1">Cancelled on {formatOrderDate(order.cancelledAt)}.</span>}
                </p>
            )}
        </div>
    );
};

/**
 * "Cancel order" for orders that have not been dispatched yet.
 * `onCancel(reason)` must cancel on the server and resolve once done (or throw with a message).
 */
const CancelOrder = ({ order, onCancel }) => {
    const [confirming, setConfirming] = useState(false);
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    if (order.status !== 'Processing') return null;

    const submit = async () => {
        setBusy(true);
        setError('');
        try {
            await onCancel(reason);
            setConfirming(false);
        } catch (err) {
            setError(err.message || 'Could not cancel your order. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    if (!confirming) {
        return (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <button type="button" onClick={() => setConfirming(true)}
                    className="self-start text-[10px] font-bold uppercase tracking-[0.2em] text-red-600 dark:text-red-400 border-b border-red-600 dark:border-red-400 pb-0.5 hover:opacity-60 transition-opacity">
                    Cancel order
                </button>
                <p className="text-xs text-gray-500">You can cancel until your order is dispatched. {REFUND_NOTE}</p>
            </div>
        );
    }

    return (
        <div role="group" aria-label="Cancel this order" className="border border-red-300 dark:border-red-900 p-5 sm:p-6">
            <p className="text-sm font-bold text-[#111] dark:text-white mb-2">Cancel this order?</p>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-5">
                Your refund of <strong>{formatPrice(order.total)}</strong> will be paid back to the card or account you paid with.{' '}
                <strong>{REFUND_NOTE}</strong> This can’t be undone.
            </p>
            <label htmlFor={`cancel-reason-${order.orderNumber || order._id}`} className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-2">Reason (optional)</label>
            <select id={`cancel-reason-${order.orderNumber || order._id}`} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy}
                className="w-full mb-5 p-3 border border-gray-300 dark:border-gray-700 bg-transparent text-sm text-[#111] dark:text-white rounded-none">
                <option value="">Choose a reason</option>
                {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400 mb-4">{error}</p>}
            <div className="flex flex-col sm:flex-row gap-3">
                <button type="button" onClick={submit} disabled={busy} className="flex-1 py-3 text-xs font-bold uppercase tracking-[0.2em] bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 rounded-none">
                    {busy ? 'Cancelling…' : 'Yes, cancel order'}
                </button>
                <button type="button" onClick={() => { setConfirming(false); setError(''); }} disabled={busy} className={`flex-1 py-3 ${btnPrimary}`}>
                    Keep my order
                </button>
            </div>
        </div>
    );
};

export default CancelOrder;
