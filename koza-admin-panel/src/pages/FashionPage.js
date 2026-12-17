import React, { useMemo, useState } from 'react';
import { api } from '../api/client';
import { isFashion, loadProducts } from '../api/products';
import { useFeedback } from '../components/Feedback';
import Modal from '../components/Modal';
import { SearchIcon } from '../components/Icons';
import {
    canManage, FASHION_CONDITIONS, FASHION_DEPARTMENTS, FASHION_SECTION_NAME, measurementPreset, STOREFRONT_URL,
} from '../config';
import useCachedResource from '../hooks/useCachedResource';
import { getImageUrl } from '../utils/helpers';

const PER_PAGE = 20;
const MAX_PHOTOS = 8;
const DEPARTMENTS = Object.keys(FASHION_DEPARTMENTS);
const STATUS_FILTERS = ['All', 'Available', 'On hold', 'Sold', 'Hidden'];

const CONDITION_HINTS = {
    'New with tags': 'Never worn, original tags attached',
    'Like new': 'Worn once or twice, no signs of wear',
    'Very good': 'Lightly worn, no flaws worth noting',
    Good: 'Visible wear or small flaws, described below',
};

const EMPTY_FORM = {
    name: '', price: '', discountPercentage: '', description: '', isActive: true,
    department: '', category: '', size: '', condition: '', brand: '', colour: '', material: '', flaws: '',
    measurements: [],
};

const loadFashionOptions = async () => {
    const data = await api('/products/categories', { auth: false });
    return data.fashion || { departments: FASHION_DEPARTMENTS, conditions: FASHION_CONDITIONS };
};
const loadSiteSettings = () => api('/site-settings', { auth: false });

/** 'Sold' | 'On hold' | 'Hidden' | 'Available' */
export const fashionStatus = (item) => {
    if (!(item.stockAmount > 0)) return 'Sold';
    if (item.isActive === false) return 'Hidden';
    if (item.isOnHold) return 'On hold';
    return 'Available';
};
const STATUS_STYLE = {
    Available: 'bg-green-100 text-green-700',
    'On hold': 'bg-amber-100 text-amber-700',
    Sold: 'bg-slate-200 text-slate-700',
    Hidden: 'bg-gray-100 text-gray-500',
};

const Chip = ({ active, onClick, children }) => (
    <button type="button" onClick={onClick} aria-pressed={active}
        className={`px-3 py-1.5 rounded-full text-sm font-medium border transition ${active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
        {children}
    </button>
);

// --- Launch switch: "Coming soon" until the admin opens the section to customers ---
const LaunchCard = ({ adminRole, counts }) => {
    const { notify, confirm } = useFeedback();
    const { data, setData, loading } = useCachedResource('siteSettings', loadSiteSettings);
    const [saving, setSaving] = useState(false);
    const launched = Boolean(data && data.fashionLaunched);

    const toggle = async () => {
        const next = !launched;
        const ok = await confirm(next ? {
            title: `Launch ${FASHION_SECTION_NAME}?`,
            message: `The "Coming soon" page is replaced by the shop, and customers can buy the ${counts.available} available item${counts.available === 1 ? '' : 's'} straight away. The website's pre-built pages refresh within a few minutes.`,
            confirmLabel: 'Launch now',
            cancelLabel: 'Not yet',
        } : {
            title: 'Set the section back to "Coming soon"?',
            message: 'Customers will see the Coming Soon page again and can no longer buy fashion items. Orders already placed are not affected.',
            confirmLabel: 'Back to coming soon',
            cancelLabel: 'Keep it open',
            tone: 'danger',
        });
        if (!ok) return;
        setSaving(true);
        try {
            const saved = await api('/admin/site-settings', { method: 'PATCH', body: { fashionLaunched: next } });
            setData(saved);
            notify(next ? `${FASHION_SECTION_NAME} is now open to customers` : 'The section is back to "Coming soon"');
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <section aria-label="Launch status" className={`rounded-xl border p-5 sm:p-6 mb-6 ${launched ? 'bg-green-50 border-green-200' : 'bg-slate-900 border-slate-900 text-white'}`}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <p className={`text-xs font-bold uppercase tracking-widest mb-1 ${launched ? 'text-green-700' : 'text-amber-300'}`}>
                        {loading && !data ? 'Checking…' : launched ? '● Live on the website' : '● Coming soon'}
                    </p>
                    <h2 className="text-lg sm:text-xl font-bold">{FASHION_SECTION_NAME}</h2>
                    <p className={`text-sm mt-1 ${launched ? 'text-green-900' : 'text-slate-300'}`}>
                        {launched
                            ? 'Customers can browse and buy. Every piece is one of a kind: it shows as Sold the moment it is paid for.'
                            : 'Customers see a "Coming soon" page. Add your stock now; nothing can be bought until you launch.'}
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                    <a href={`${STOREFRONT_URL}/fashion${launched ? '' : '?preview=1'}`} target="_blank" rel="noreferrer"
                        className={`text-center px-4 py-2 rounded-md text-sm font-medium border ${launched ? 'bg-white border-green-300 text-green-800 hover:bg-green-100' : 'border-slate-600 text-white hover:bg-slate-800'}`}>
                        {launched ? 'View on website ↗' : 'Preview on website ↗'}
                    </a>
                    {canManage(adminRole) && (
                        <button type="button" onClick={toggle} disabled={saving || (loading && !data)}
                            className={`px-4 py-2 rounded-md text-sm font-bold disabled:opacity-50 ${launched ? 'bg-white border border-red-300 text-red-700 hover:bg-red-50' : 'bg-amber-400 text-slate-900 hover:bg-amber-300'}`}>
                            {saving ? 'Saving…' : launched ? 'Back to coming soon' : 'Launch section'}
                        </button>
                    )}
                </div>
            </div>
            {!launched && (
                <p className="text-xs text-slate-400 mt-3">The preview link shows the finished section with your items. Checkout stays closed until launch.</p>
            )}
        </section>
    );
};

// --- Add / edit form ---
const FashionForm = ({ initial, editing, options, onSaved, onCancel }) => {
    const { notify } = useFeedback();
    const [form, setForm] = useState(initial);
    const [photos, setPhotos] = useState([]);
    const [saving, setSaving] = useState(false);
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));
    const categories = (options.departments || FASHION_DEPARTMENTS)[form.department] || [];
    const conditions = options.conditions || FASHION_CONDITIONS;

    const chooseCategory = (category) => {
        // Suggest the usual measurements the first time a category is picked
        const empty = form.measurements.every((m) => !m.value);
        set({ category, ...(empty && { measurements: measurementPreset(form.department, category).map((label) => ({ label, value: '' })) }) });
    };
    const setMeasurement = (i, patch) => set({ measurements: form.measurements.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

    const submit = async (e) => {
        e.preventDefault();
        if (saving) return;
        if (photos.length > MAX_PHOTOS) {
            notify(`Choose up to ${MAX_PHOTOS} photos.`, 'error');
            return;
        }
        setSaving(true);
        try {
            const body = new FormData();
            body.append('store', 'fashion');
            Object.entries(form).forEach(([key, value]) => {
                if (key === 'measurements') body.append(key, JSON.stringify(value.filter((m) => m.label.trim() && m.value.trim())));
                else body.append(key, value);
            });
            photos.forEach((file) => body.append('images', file));
            const result = editing
                ? await api(`/products/${editing._id}`, { method: 'PUT', body })
                : await api('/products', { method: 'POST', body });
            onSaved(result.data.product, Boolean(editing));
        } catch (err) {
            notify(err.message, 'error'); // the form stays open so nothing typed is lost
        } finally {
            setSaving(false);
        }
    };

    const label = 'block text-sm font-medium text-gray-700 mb-1';
    const input = 'w-full p-2 border rounded-md';

    return (
        <form onSubmit={submit} className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">{editing ? 'Edit Fashion Item' : 'Add Fashion Item'}</h2>

            <div className="flex items-center justify-between p-3 border rounded-md bg-slate-50">
                <div>
                    <span className="block text-sm font-medium text-gray-900">Show on website</span>
                    <span className="block text-xs text-gray-500">Turn off to hide the item without deleting it</span>
                </div>
                <button type="button" role="switch" aria-checked={form.isActive} aria-label="Show on website" onClick={() => set({ isActive: !form.isActive })}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors ${form.isActive ? 'bg-blue-600' : 'bg-gray-200'}`}>
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${form.isActive ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
            </div>

            <div>
                <label htmlFor="f-name" className={label}>Item name</label>
                <input id="f-name" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Floral wrap midi dress" className={input} required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="f-dept" className={label}>Department</label>
                    <select id="f-dept" value={form.department} onChange={(e) => set({ department: e.target.value, category: '' })} className={`${input} bg-white`} required disabled={Boolean(editing)}>
                        <option value="" disabled>Choose…</option>
                        {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="f-cat" className={label}>Category</label>
                    <select id="f-cat" value={form.category} onChange={(e) => chooseCategory(e.target.value)} className={`${input} bg-white`} required disabled={!form.department}>
                        <option value="" disabled>{form.department ? 'Choose…' : 'Pick a department first'}</option>
                        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>

            <fieldset>
                <legend className={label}>Condition</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {conditions.map((c) => (
                        <label key={c} className={`flex gap-2 items-start p-2 border rounded-md cursor-pointer text-sm ${form.condition === c ? 'border-blue-600 bg-blue-50' : ''}`}>
                            <input type="radio" name="condition" value={c} checked={form.condition === c} onChange={() => set({ condition: c })} required className="mt-0.5" />
                            <span><strong className="block text-slate-800">{c}</strong><span className="text-xs text-gray-500">{CONDITION_HINTS[c]}</span></span>
                        </label>
                    ))}
                </div>
            </fieldset>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                    <label htmlFor="f-size" className={label}>Size</label>
                    <input id="f-size" value={form.size} onChange={(e) => set({ size: e.target.value })} placeholder={form.department === 'Jewellery' ? 'Optional' : 'e.g. UK 12, M, 42'} className={input} required={form.department !== 'Jewellery'} />
                </div>
                <div>
                    <label htmlFor="f-price" className={label}>Price (₦)</label>
                    <input id="f-price" type="number" min="0" value={form.price} onChange={(e) => set({ price: e.target.value })} className={input} required />
                </div>
                <div>
                    <label htmlFor="f-discount" className={label}>Discount (%)</label>
                    <input id="f-discount" type="number" min="0" max="100" value={form.discountPercentage} onChange={(e) => set({ discountPercentage: e.target.value })} placeholder="0" className={input} />
                </div>
                <div>
                    <label htmlFor="f-brand" className={label}>Brand</label>
                    <input id="f-brand" value={form.brand} onChange={(e) => set({ brand: e.target.value })} placeholder="If known" className={input} />
                </div>
                <div>
                    <label htmlFor="f-colour" className={label}>Colour</label>
                    <input id="f-colour" value={form.colour} onChange={(e) => set({ colour: e.target.value })} className={input} />
                </div>
                <div>
                    <label htmlFor="f-material" className={label}>Material</label>
                    <input id="f-material" value={form.material} onChange={(e) => set({ material: e.target.value })} placeholder={form.department === 'Jewellery' ? 'e.g. Gold-plated' : 'e.g. Cotton'} className={input} />
                </div>
            </div>

            <fieldset>
                <legend className={label}>Measurements</legend>
                <p className="text-xs text-gray-500 mb-2">Measured flat, in inches. Customers rely on these more than the size label.</p>
                <div className="space-y-2">
                    {form.measurements.map((m, i) => (
                        <div key={i} className="flex gap-2">
                            <input aria-label={`Measurement ${i + 1} name`} value={m.label} onChange={(e) => setMeasurement(i, { label: e.target.value })} placeholder="e.g. Chest" className={`${input} flex-1`} />
                            <input aria-label={`${m.label || `Measurement ${i + 1}`} value`} value={m.value} onChange={(e) => setMeasurement(i, { value: e.target.value })} placeholder="e.g. 40 in" className={`${input} flex-1`} />
                            <button type="button" onClick={() => set({ measurements: form.measurements.filter((_, j) => j !== i) })} className="px-3 text-red-600 hover:bg-red-50 rounded-md" aria-label={`Remove ${m.label || 'measurement'}`}>✕</button>
                        </div>
                    ))}
                </div>
                {form.measurements.length < 10 && (
                    <button type="button" onClick={() => set({ measurements: [...form.measurements, { label: '', value: '' }] })} className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-800">+ Add measurement</button>
                )}
            </fieldset>

            <div>
                <label htmlFor="f-flaws" className={label}>Flaws</label>
                <textarea id="f-flaws" rows="2" value={form.flaws} onChange={(e) => set({ flaws: e.target.value })} placeholder="e.g. Small mark on the left cuff (see photo 4). Leave empty if there are none." className={input} />
                <span className="block text-xs text-gray-500 mt-1">Being upfront about flaws prevents returns and builds trust.</span>
            </div>

            <div>
                <label htmlFor="f-desc" className={label}>Description</label>
                <textarea id="f-desc" rows="3" value={form.description} onChange={(e) => set({ description: e.target.value })} className={input} />
            </div>

            <div>
                <label htmlFor="f-photos" className={label}>Photos (up to {MAX_PHOTOS})</label>
                <input id="f-photos" type="file" accept="image/*" multiple onChange={(e) => setPhotos(Array.from(e.target.files))} required={!editing}
                    className="w-full p-2 border rounded-md text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:font-semibold file:bg-blue-50 file:text-blue-700" />
                <span className="block text-xs text-gray-500 mt-1">Front, back, label, and a close-up of any flaw. The first photo is the main one.</span>
                {photos.length > 0 && <p className={`mt-1 text-sm font-bold ${photos.length > MAX_PHOTOS ? 'text-red-600' : 'text-blue-600'}`}>{photos.length} photo{photos.length === 1 ? '' : 's'} selected{editing ? ' (these replace the current photos)' : ''}</p>}
                {editing && photos.length === 0 && (editing.images || []).length > 0 && (
                    <div className="flex gap-2 overflow-x-auto mt-2">
                        {editing.images.map((img, i) => <img key={i} src={getImageUrl(img)} alt={`Current ${i + 1}`} className="h-16 w-16 min-w-[4rem] object-cover rounded-md border" />)}
                    </div>
                )}
            </div>

            <div className="flex gap-3">
                <button type="button" onClick={onCancel} disabled={saving} className="flex-1 border py-2 sm:py-3 rounded-md font-medium hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-[2] bg-slate-900 text-white font-bold py-2 sm:py-3 rounded-md hover:bg-slate-800 disabled:opacity-60">
                    {saving ? (photos.length ? 'Uploading photos…' : 'Saving…') : editing ? 'Save Changes' : 'Add Item'}
                </button>
            </div>
        </form>
    );
};

const formFromItem = (item) => ({
    ...EMPTY_FORM,
    name: item.name || '',
    price: item.price ?? '',
    discountPercentage: item.discountPercentage || '',
    description: item.description || '',
    isActive: item.isActive !== false,
    department: item.department || '',
    category: item.category || '',
    size: item.size || '',
    condition: item.condition || '',
    brand: item.brand || '',
    colour: item.colour || '',
    material: item.material || '',
    flaws: item.flaws || '',
    measurements: (item.measurements || []).map((m) => ({ label: m.label, value: m.value })),
});

// --- Page ---
const FashionPage = ({ adminRole }) => {
    const { notify, confirm } = useFeedback();
    const { data, setData: setProducts, loading, refreshing, error } = useCachedResource('products', loadProducts);
    const { data: optionData } = useCachedResource('fashionOptions', loadFashionOptions);
    const options = optionData || { departments: FASHION_DEPARTMENTS, conditions: FASHION_CONDITIONS };
    const items = useMemo(() => (data || []).filter(isFashion).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [data]);

    const [department, setDepartment] = useState('All');
    const [status, setStatus] = useState('All');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [editor, setEditor] = useState(null); // { initial, editing }
    const [busyId, setBusyId] = useState(null);

    const counts = useMemo(() => items.reduce((acc, item) => {
        acc[fashionStatus(item)] += 1;
        return acc;
    }, { Available: 0, 'On hold': 0, Sold: 0, Hidden: 0 }), [items]);

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((item) =>
            (department === 'All' || item.department === department) &&
            (status === 'All' || fashionStatus(item) === status) &&
            (!q || [item.name, item.brand, item.category, item.size, item.colour].some((f) => String(f || '').toLowerCase().includes(q)))
        );
    }, [items, department, status, search]);
    const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
    const pageItems = visible.slice((Math.min(page, totalPages) - 1) * PER_PAGE, Math.min(page, totalPages) * PER_PAGE);
    const filterTo = (fn) => (value) => { fn(value); setPage(1); };

    const replace = (saved) => setProducts((list) => (list || []).map((p) => (p._id === saved._id ? saved : p)));

    const onSaved = (saved, wasEdit) => {
        setProducts((list) => (wasEdit ? (list || []).map((p) => (p._id === saved._id ? saved : p)) : [saved, ...(list || [])]));
        setEditor(null);
        notify(wasEdit ? `"${saved.name}" updated` : `"${saved.name}" added`);
    };

    const setSold = async (item, sold) => {
        if (sold) {
            const ok = await confirm({
                title: `Mark "${item.name}" as sold?`,
                message: 'Use this for pieces sold in person or on WhatsApp. It shows as Sold on the website and can no longer be bought.',
                confirmLabel: 'Mark as sold',
            });
            if (!ok) return;
        }
        setBusyId(item._id);
        try {
            const result = await api(`/products/${item._id}/availability`, { method: 'PATCH', body: { sold } });
            replace({ ...item, ...result.data.product });
            notify(sold ? `"${item.name}" marked as sold` : `"${item.name}" is back on sale`);
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    const remove = async (item) => {
        const ok = await confirm({
            title: 'Delete this item?',
            message: `"${item.name}" will be removed for good. To keep it in your records, mark it as sold or hide it instead.`,
            confirmLabel: 'Delete',
            tone: 'danger',
        });
        if (!ok) return;
        setBusyId(item._id);
        try {
            await api(`/products/${item._id}`, { method: 'DELETE' });
            setProducts((list) => (list || []).filter((p) => p._id !== item._id));
            notify(`"${item.name}" deleted`);
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    if (loading) return <div className="p-4 sm:p-8 text-center mt-10">Loading Fashion & Accessories…</div>;
    if (error && items.length === 0) return <div className="p-4 sm:p-8"><div className="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div></div>;

    const manage = canManage(adminRole);

    return (
        <div className="p-4 sm:p-8">
            <LaunchCard adminRole={adminRole} counts={{ available: counts.Available + counts['On hold'] }} />

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-3">
                    Fashion & Accessories
                    {refreshing && <span className="text-xs font-normal text-slate-400">Refreshing…</span>}
                </h1>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                    <div className="relative w-full sm:w-64">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><SearchIcon /></div>
                        <input type="search" aria-label="Search fashion items" placeholder="Search name, brand, size…" value={search} onChange={(e) => filterTo(setSearch)(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md bg-white sm:text-sm" />
                    </div>
                    {manage && (
                        <button onClick={() => setEditor({ initial: EMPTY_FORM, editing: null })} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 whitespace-nowrap">+ Add Item</button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                {Object.entries(counts).map(([label, n]) => (
                    <div key={label} className="bg-white border rounded-lg p-3">
                        <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
                        <p className="text-xl font-black text-slate-900">{n}</p>
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap gap-2 mb-2">
                {['All', ...DEPARTMENTS].map((d) => <Chip key={d} active={department === d} onClick={() => filterTo(setDepartment)(d)}>{d}</Chip>)}
            </div>
            <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter by status">
                {STATUS_FILTERS.map((s) => <Chip key={s} active={status === s} onClick={() => filterTo(setStatus)(s)}>{s}</Chip>)}
            </div>

            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[900px]">
                        <thead className="bg-slate-50 border-b text-sm">
                            <tr>
                                <th className="p-3">Photo</th>
                                <th className="p-3">Item</th>
                                <th className="p-3">Size</th>
                                <th className="p-3">Condition</th>
                                <th className="p-3">Price</th>
                                <th className="p-3">Status</th>
                                <th className="p-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {pageItems.length === 0 ? (
                                <tr><td colSpan="7" className="p-10 text-center text-gray-500">
                                    {items.length === 0 ? 'No fashion items yet. Add your first piece to get the section ready for launch.' : 'No items match these filters.'}
                                </td></tr>
                            ) : pageItems.map((item) => {
                                const itemStatus = fashionStatus(item);
                                const thumb = (item.images && item.images[0]) || item.image;
                                return (
                                    <tr key={item._id} className="hover:bg-slate-50">
                                        <td className="p-3"><img src={getImageUrl(thumb)} alt={item.name} className={`w-12 h-14 object-cover rounded-md border ${itemStatus === 'Sold' ? 'grayscale opacity-60' : ''}`} /></td>
                                        <td className="p-3">
                                            <p className="font-medium">{item.name}{item.discountPercentage > 0 && <span className="ml-2 text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded font-bold">-{item.discountPercentage}%</span>}</p>
                                            <p className="text-xs text-slate-500">{[item.department, item.category, item.brand].filter(Boolean).join(' · ')}</p>
                                        </td>
                                        <td className="p-3 text-sm">{item.size || '—'}</td>
                                        <td className="p-3 text-sm">{item.condition || '—'}</td>
                                        <td className="p-3 text-sm">₦{Number(item.price || 0).toLocaleString()}</td>
                                        <td className="p-3"><span className={`px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap ${STATUS_STYLE[itemStatus]}`}>{itemStatus}</span></td>
                                        <td className="p-3 text-right text-sm whitespace-nowrap space-x-2">
                                            {manage && <button onClick={() => setEditor({ initial: formFromItem(item), editing: item })} className="text-blue-600 hover:text-blue-800 font-medium">Edit</button>}
                                            {manage && <button onClick={() => setEditor({ initial: { ...formFromItem(item), flaws: '' }, editing: null })} className="text-slate-600 hover:text-slate-900 font-medium" title="New item with the same details (add new photos)">Duplicate</button>}
                                            {manage && (itemStatus === 'Sold'
                                                ? <button onClick={() => setSold(item, false)} disabled={busyId === item._id} className="text-green-700 hover:text-green-900 font-medium disabled:opacity-50">Relist</button>
                                                : <button onClick={() => setSold(item, true)} disabled={busyId === item._id} className="text-amber-700 hover:text-amber-900 font-medium disabled:opacity-50">Mark sold</button>)}
                                            {adminRole === 'superadmin' && <button onClick={() => remove(item)} disabled={busyId === item._id} className="text-red-600 hover:text-red-800 font-medium disabled:opacity-50">Delete</button>}
                                            {!manage && <span className="text-gray-400 italic text-xs">View only</span>}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t bg-slate-50 text-sm">
                        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="px-3 py-1 border rounded-md bg-white disabled:opacity-50">Previous</button>
                        <span>Page {Math.min(page, totalPages)} of {totalPages} · {visible.length} items</span>
                        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-3 py-1 border rounded-md bg-white disabled:opacity-50">Next</button>
                    </div>
                )}
            </div>

            <Modal isOpen={Boolean(editor)} onClose={() => setEditor(null)} wide>
                {editor && <FashionForm key={editor.editing?._id || 'new'} initial={editor.initial} editing={editor.editing} options={options} onSaved={onSaved} onCancel={() => setEditor(null)} />}
            </Modal>
        </div>
    );
};

export default FashionPage;
