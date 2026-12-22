// The words order emails use, chosen by what was bought, so fashion customers aren't told about fragrance.
const { isFashion, SECTION_NAME } = require('./fashion');

/** 'fashion' when every line is fashion, 'mixed' when only some are, otherwise 'scents'. */
const orderKind = (cart) => {
    const lines = Array.isArray(cart) ? cart : [];
    const fashionLines = lines.filter(isFashion).length;
    if (!fashionLines) return 'scents';
    return fashionLines === lines.length ? 'fashion' : 'mixed';
};

// Perfume orders keep the original wording exactly
const SCENTS_WORDING = {
    brand: 'Opevicky Scents',
    tagline: 'Scented perfection timeless impression',
    receivedClosing: 'Thank you for choosing Opevicky Scents. We truly appreciate your support and can’t wait for your fragrance to get to you.',
    shippedIntro: 'Your fragrance is making its way to the shipping address provided at checkout. Please keep an eye out for your delivery.',
    shippedExcited: 'We hope you’re just as excited to receive it as we were to prepare it for you.',
    shippedThanks: 'Thank you for trusting Opevicky Scents with your fragrance needs. We truly appreciate your order.',
    deliveredHope: 'We hope your new fragrance brings you exactly the experience you were looking for and becomes a scent you genuinely enjoy.',
    deliveredThanks: 'Thank you for choosing Opevicky Scents and for allowing us to be part of your fragrance journey.',
    deliveredClosing: 'Enjoy your new scent, and we look forward to welcoming you back soon.',
};

const MIXED_WORDING = {
    brand: 'Opevicky',
    tagline: 'Fragrance, fashion & accessories',
    receivedClosing: 'Thank you for choosing Opevicky. We truly appreciate your support and can’t wait for your order to get to you.',
    shippedIntro: 'Your order is making its way to the shipping address provided at checkout. Please keep an eye out for your delivery.',
    shippedExcited: 'We hope you’re just as excited to receive it as we were to prepare it for you.',
    shippedThanks: 'Thank you for shopping with Opevicky. We truly appreciate your order.',
    deliveredHope: 'We hope you love everything in your order.',
    deliveredThanks: 'Thank you for choosing Opevicky.',
    deliveredClosing: 'Enjoy your order, and we look forward to welcoming you back soon.',
};

// Each fashion line is a one-of-a-kind item, so the line count says whether to write "piece" or "pieces"
const fashionWording = (several) => {
    const piece = several ? 'pieces' : 'piece';
    return {
        brand: SECTION_NAME,
        tagline: 'One of a kind, chosen for you',
        receivedClosing: `Thank you for choosing ${SECTION_NAME}. We truly appreciate your support and can’t wait for your new ${piece} to get to you.`,
        shippedIntro: `Your new ${piece} ${several ? 'are making their' : 'is making its'} way to the shipping address provided at checkout. Please keep an eye out for your delivery.`,
        shippedExcited: `We hope you’re just as excited to receive ${several ? 'them' : 'it'} as we were to prepare ${several ? 'them' : 'it'} for you.`,
        shippedThanks: `Thank you for shopping with ${SECTION_NAME}. We truly appreciate your order.`,
        deliveredHope: `We hope you love your new ${piece} and enjoy ${several ? 'them' : 'it'} for a long time to come.`,
        deliveredThanks: `Thank you for choosing ${SECTION_NAME} and for giving ${several ? 'one-of-a-kind pieces' : 'a one-of-a-kind piece'} a new home.`,
        deliveredClosing: `Enjoy your new ${piece}, and we look forward to welcoming you back soon.`,
    };
};

/** Plain text, not HTML: escape before putting it in an email. */
const orderWording = (cart) => {
    const kind = orderKind(cart);
    if (kind === 'fashion') return fashionWording(cart.length > 1);
    return { ...(kind === 'mixed' ? MIXED_WORDING : SCENTS_WORDING) };
};

module.exports = { orderKind, orderWording };
