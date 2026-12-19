import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';

import { ThemeProvider } from './context/ThemeContext';
import SeasonalAnnouncement from './components/seasonal/SeasonalAnnouncement';
import SnowLayer from './components/seasonal/SnowLayer';
import InstallPrompt from './components/common/InstallPrompt';
import Notification from './components/common/Notification';
import Header from './components/layout/Header';
import MobileMenu from './components/layout/MobileMenu';
import Footer from './components/layout/Footer';
import {
    AboutPage, AuthPage, CartPage, CheckoutPage, ContactPage, FashionPage, HomePage, LearnPage, OrderConfirmationPage, PolicyPage,
    OrdersPage, ProductDetailPage, SearchPage, ShopPage, SizeGuidePage, TrackOrderPage, WishlistPage,
} from './pages';
import { isFashion, isFashionPage, isFashionPreview, startFashionPreviewFromUrl } from './config/fashion';
import { resolveSeason } from './config/season';

import useAuth from './hooks/useAuth';
import useCart from './hooks/useCart';
import useNotification from './hooks/useNotification';
import useRouter from './hooks/useRouter';
import * as api from './services/api';
import { searchProducts } from './utils/search';
import { applyPageMeta } from './utils/seo';

// Lets a search results page survive a reload or be shared (e.g. /search?q=oud)
const initialSearchQuery = () =>
    window.location.pathname === '/search' ? new URLSearchParams(window.location.search).get('q') || '' : '';

export default function App() {
    // /fashion?preview=1 (the admin panel's preview link): read once, before any data loads
    const [fashionPreview] = useState(() => {
        startFashionPreviewFromUrl();
        return isFashionPreview();
    });

    // Festive season (null outside it): worked out once so the look does not change mid-visit
    const [season] = useState(() => resolveSeason());

    // --- Data ---
    const [allProducts, setAllProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [productsAreLive, setProductsAreLive] = useState(false);
    const [liveFetchDone, setLiveFetchDone] = useState(false);
    const [orders, setOrders] = useState([]);
    const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
    const [lastOrder, setLastOrder] = useState(null);
    const [pendingPayment, setPendingPayment] = useState(null); // paid, but the order could not be confirmed
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    // Opevicky Fashion & Accessories: null while checking, then true (open) or false ("coming soon")
    const [fashionLaunched, setFashionLaunched] = useState(null);

    // --- App state hooks ---
    const { currentPage, selectedProduct, setSelectedProduct, navigate } = useRouter(allProducts, liveFetchDone);
    const { currentUser, login, logout, updateUser } = useAuth();
    const { cart, cartCount, addToCart, updateQuantity, removeFromCart, clearCart, syncWithProducts } = useCart();
    const { notification, showNotification } = useNotification();

    // Show the build-time snapshot immediately, then swap in live data from the API.
    // If the API is unreachable, visitors keep browsing the snapshot instead of seeing an error.
    useEffect(() => {
        let cancelled = false;
        let haveSnapshot = false;

        api.fetchProductSnapshot().then((snapshot) => {
            if (cancelled || snapshot.length === 0) return;
            haveSnapshot = true;
            setAllProducts((current) => (current.length ? current : snapshot));
            setLoading(false);
        });

        api.fetchProducts()
            .then((live) => { if (!cancelled) { setAllProducts(live); setProductsAreLive(true); setError(null); } })
            .catch((e) => {
                console.error('Live product feed failed:', e);
                if (!cancelled && !haveSnapshot) setError('We could not load the collection right now. Please refresh in a moment.');
            })
            .finally(() => { if (!cancelled) { setLoading(false); setLiveFetchDone(true); } });

        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        let cancelled = false;
        api.fetchSiteSettings().then((settings) => { if (!cancelled) setFashionLaunched(settings.fashionLaunched); });
        return () => { cancelled = true; };
    }, []);

    // Perfume pages (home, shop) never show fashion pieces; those live under /fashion
    const scentProducts = useMemo(() => allProducts.filter((p) => !isFashion(p)), [allProducts]);

    // Keep saved bag prices/stock in line with the live catalogue (never the snapshot,
    // which may be out of date)
    useEffect(() => {
        if (!productsAreLive) return;
        const removed = syncWithProducts(allProducts);
        if (removed > 0) showNotification(`${removed} unavailable item${removed > 1 ? 's' : ''} removed from your bag`);
    }, [allProducts, productsAreLive, syncWithProducts, showNotification]);

    // When live data replaces the snapshot, refresh the product being viewed
    useEffect(() => {
        if (!productsAreLive) return;
        setSelectedProduct((current) => {
            if (!current) return current;
            return allProducts.find((p) => p.id === current.id) || current;
        });
    }, [allProducts, productsAreLive, setSelectedProduct]);

    // Page title, description, canonical link and share tags
    useEffect(() => {
        applyPageMeta({ page: currentPage, product: selectedProduct, searchQuery, fashionComingSoon: fashionLaunched === false && !fashionPreview });
    }, [currentPage, selectedProduct, searchQuery, fashionLaunched, fashionPreview]);

    useEffect(() => {
        if (!currentUser) {
            setOrders([]);
            return;
        }
        api.fetchMyOrders()
            .then(setOrders)
            .catch((e) => console.error('Error fetching orders:', e));
    }, [currentUser]);

    const searchResults = useMemo(() => searchProducts(allProducts, searchQuery), [allProducts, searchQuery]);

    // --- Handlers ---
    const handleSearch = (query) => {
        setSearchQuery(query);
        if (currentPage === 'search') {
            window.history.replaceState({}, '', `/search?q=${encodeURIComponent(query)}`);
        } else {
            navigate('search');
            window.history.replaceState({}, '', `/search?q=${encodeURIComponent(query)}`);
        }
    };

    const handleProductClick = (product) => navigate('product', product);

    // Order History: cancel before dispatch; the server returns the updated order
    const handleCancelOrder = async (order, reason) => {
        const data = await api.cancelMyOrder(order._id || order.id, reason);
        if (data.order) setOrders((prev) => prev.map((o) => ((o._id || o.id) === (data.order._id || data.order.id) ? { ...o, ...data.order } : o)));
        showNotification('Order cancelled. Your refund is on its way.');
    };

    const handleAddToCart = (product, quantity) => {
        addToCart(product, isFashion(product) ? 1 : quantity);
        showNotification(isFashion(product) ? 'Added to your bag' : 'Item Reserved');
    };

    const handleToggleWishlist = async (id) => {
        if (!currentUser) {
            navigate('auth');
            return;
        }
        const currentWishlist = currentUser.wishlist || [];
        const isWishlisted = currentWishlist.includes(id);
        const newWishlist = isWishlisted ? currentWishlist.filter((wId) => wId !== id) : [...currentWishlist, id];

        updateUser({ ...currentUser, wishlist: newWishlist });
        showNotification(isWishlisted ? 'Removed from collection' : 'Saved to collection');

        try {
            await api.updateWishlist(newWishlist);
        } catch (e) {
            console.error('Wishlist sync failed:', e);
        }
    };

    const handleSubmitReview = async (productId, review) => {
        try {
            const data = await api.submitReview(productId, review);
            setAllProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, reviews: data.reviews } : p)));
            setSelectedProduct((prev) => (prev ? { ...prev, reviews: data.reviews } : prev));
            showNotification('Feedback Recorded');
        } catch (e) {
            alert(e.message);
        }
    };

    const handlePaymentSuccess = async (reference, customerDetails) => {
        try {
            // The server re-prices every item from the database; only ids and quantities matter.
            const orderLines = cart.map((item) => ({ id: item.id, quantity: item.quantity }));
            const data = await api.verifyPayment(reference, orderLines, customerDetails);
            if (data.order) setOrders((prev) => [data.order, ...prev.filter((o) => o._id !== data.order._id)]);
            setLastOrder(data.order || null);
            setPendingPayment(null);
            clearCart();
            navigate('orderConfirmation');
        } catch (e) {
            // Paystack has already taken the money (this only runs after a successful payment),
            // so never suggest paying again. The backend has alerted the admin, and Paystack's
            // webhook will create the order once the payment is confirmed.
            console.error('Payment verification failed:', e);
            setPendingPayment({
                reference,
                message: (e.data && e.data.paymentReceived && e.data.message)
                    || `Your payment was received (reference ${reference}). We could not confirm your order automatically, but our team has been notified and will email you shortly. Please do not pay again.`,
            });
            setLastOrder(null);
            clearCart();
            navigate('orderConfirmation');
        }
    };

    const handleLogout = () => {
        logout();
        setOrders([]);
        navigate('home');
    };

    // --- Routing ---
    const renderPage = () => {
        const productListProps = {
            allProducts: scentProducts, loading, error, currentUser,
            onProductClick: handleProductClick,
            onNavigate: navigate,
            onToggleWishlist: handleToggleWishlist,
        };

        if (currentPage === 'product' && selectedProduct) {
            const fashionItem = isFashion(selectedProduct);
            if (fashionItem && fashionLaunched === false && !fashionPreview) {
                return <FashionPage page="fashion" isOpen={false} allProducts={[]} onNavigate={navigate} />;
            }
            const backTo = fashionItem
                ? (selectedProduct.department ? `fashion/${String(selectedProduct.department).toLowerCase()}` : 'fashion')
                : 'shop';
            return (
                <ProductDetailPage
                    product={selectedProduct}
                    onAddToCart={handleAddToCart}
                    onNavigate={navigate}
                    inCart={cart.some((item) => item.id === selectedProduct.id)}
                    canBuy={!fashionItem || fashionLaunched === true}
                    onBack={() => navigate(backTo)}
                    onToggleWishlist={handleToggleWishlist}
                    isWishlisted={currentUser?.wishlist?.includes(selectedProduct.id)}
                    orders={orders}
                    onSubmitReview={handleSubmitReview}
                />
            );
        }

        if (isFashionPage(currentPage)) {
            return (
                <FashionPage
                    page={currentPage}
                    isOpen={fashionPreview || fashionLaunched !== false}
                    isPreview={fashionPreview && fashionLaunched !== true}
                    allProducts={allProducts}
                    loading={loading || (fashionLaunched === null && !fashionPreview)}
                    currentUser={currentUser}
                    onNavigate={navigate}
                    onProductClick={handleProductClick}
                    onToggleWishlist={handleToggleWishlist}
                />
            );
        }

        switch (currentPage) {
            case 'learn': return <LearnPage currentUser={currentUser} />;
            case 'about': return <AboutPage />;
            case 'policies':
            case 'delivery':
            case 'fashion-policy': return <PolicyPage page={currentPage} onNavigate={navigate} />;
            case 'size-guide': return <SizeGuidePage onNavigate={navigate} />;
            case 'shop': return <ShopPage {...productListProps} />;
            case 'search':
                return <SearchPage searchResults={searchResults} query={searchQuery} onSearch={handleSearch} loading={loading} currentUser={currentUser} onProductClick={handleProductClick} onToggleWishlist={handleToggleWishlist} />;
            case 'cart':
                return <CartPage cart={cart} onUpdateCart={updateQuantity} onRemoveFromCart={removeFromCart} onNavigate={navigate} />;
            case 'checkout':
                return <CheckoutPage cart={cart} onPaymentSuccess={handlePaymentSuccess} currentUser={currentUser} onNavigate={navigate} />;
            case 'orderConfirmation': return <OrderConfirmationPage onNavigate={navigate} order={lastOrder} pending={pendingPayment} isSignedIn={!!currentUser} />;
            case 'contact': return <ContactPage onNavigate={navigate} />;
            case 'track':
                return <TrackOrderPage onNavigate={navigate} initialEmail={lastOrder?.customer?.email || currentUser?.email || ''} initialOrderNumber={lastOrder ? String(lastOrder._id || '').slice(-6).toUpperCase() : ''} />;
            case 'orders': return <OrdersPage orders={orders} onNavigate={navigate} onCancelOrder={handleCancelOrder} />;
            case 'wishlist':
                return <WishlistPage allProducts={allProducts} currentUser={currentUser} onNavigate={navigate} onProductClick={handleProductClick} onToggleWishlist={handleToggleWishlist} />;
            case 'auth': return <AuthPage onLogin={login} onNavigate={navigate} />;
            case 'home':
            default:
                return <HomePage {...productListProps} fashionLaunched={fashionLaunched === true} season={season} />;
        }
    };

    return (
        <ThemeProvider>
            <div className="bg-[#FAFAFA] dark:bg-[#0A0A0A] font-sans text-[#111] dark:text-white min-h-screen flex flex-col selection:bg-[#111] selection:text-white dark:selection:bg-white dark:selection:text-[#111]">
                <Notification message={notification.message} show={notification.show} />
                <Header
                    announcement={(fashionLaunched !== null || season) && <SeasonalAnnouncement season={season} launched={fashionLaunched} onNavigate={navigate} currentPage={currentPage} />}
                    season={season}
                    fashionLaunched={fashionLaunched === true}
                    setMobileMenuOpen={setMobileMenuOpen} onNavigate={navigate} cartCount={cartCount} onSearch={handleSearch} products={allProducts} onProductClick={handleProductClick} currentUser={currentUser} onLogout={handleLogout} />
                <MobileMenu mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} onNavigate={navigate} fashionLaunched={fashionLaunched === true} />
                <main className="flex-grow">
                    <AnimatePresence mode="wait">
                        <React.Fragment key={currentPage + (selectedProduct ? selectedProduct.id : '')}>
                            {renderPage()}
                        </React.Fragment>
                    </AnimatePresence>
                </main>
                <Footer onNavigate={navigate} season={season} />
                <SnowLayer season={season} page={currentPage} />
                <InstallPrompt currentPage={currentPage} />
            </div>
        </ThemeProvider>
    );
}
