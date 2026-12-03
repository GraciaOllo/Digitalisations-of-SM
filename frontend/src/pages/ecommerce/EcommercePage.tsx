import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowDownToLine, ArrowUpRight, Box, Check, CircleDollarSign, Clock3, MessageCircle, Package, Plus, Search, ShoppingBag, Truck, Users } from 'lucide-react';
import { api } from '../../lib/api';

type Product = { _id: string; name: string; sku?: string; category?: string; quantity: number; lowStockThreshold: number; unitPrice: number; unit?: string };
type Customer = { _id: string; name: string };
type OrderStatus = 'draft' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
type Order = { _id: string; customerId: string; customerName: string; number: string; description: string; total: number; status: OrderStatus; expectedAt?: string };
type Company = { whatsappPhone?: string };

const statuses: OrderStatus[] = ['draft', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const statusKey: Record<OrderStatus, string> = {
  draft: 'orderDraft',
  confirmed: 'orderConfirmed',
  processing: 'orderProcessing',
  shipped: 'orderShipped',
  delivered: 'orderDelivered',
  cancelled: 'orderCancelled',
};

function formatMoney(value: number, locale: string) {
  return new Intl.NumberFormat(locale === 'en' ? 'en-CM' : 'fr-CM', {
    style: 'currency',
    currency: 'XAF',
    maximumFractionDigits: 0,
  }).format(value);
}

export default function EcommercePage() {
  const { t, i18n } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [productError, setProductError] = useState('');
  const [orderError, setOrderError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyOrder, setBusyOrder] = useState('');
  const orderFormRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState({ customerId: '', productId: '', quantity: '1', expectedAt: '' });
  const locale = i18n.language.startsWith('en') ? 'en' : 'fr';

  const loadData = useCallback(async () => {
    setLoading(true);
    setProductError('');
    setOrderError('');
    const [productResult, customerResult, orderResult, companyResult] = await Promise.allSettled([
      api<Product[]>('/stock'),
      api<Customer[]>('/invoicing/customers'),
      api<Order[]>('/crm/orders'),
      api<Company>('/companies/current'),
    ]);

    if (productResult.status === 'fulfilled') setProducts(productResult.value);
    else setProductError(productResult.reason instanceof Error ? productResult.reason.message : t('error'));

    if (customerResult.status === 'fulfilled') setCustomers(customerResult.value);
    else setOrderError(customerResult.reason instanceof Error ? customerResult.reason.message : t('error'));

    if (orderResult.status === 'fulfilled') setOrders(orderResult.value);
    else setOrderError(orderResult.reason instanceof Error ? orderResult.reason.message : t('error'));

    if (companyResult.status === 'fulfilled') setWhatsappPhone(companyResult.value.whatsappPhone || '');
    setLoading(false);
  }, [t]);

  useEffect(() => { void loadData(); }, [loadData]);
  useEffect(() => {
    if (showOrderForm) orderFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [showOrderForm]);

  const categories = useMemo(() => [...new Set(products.map((product) => product.category?.trim()).filter((value): value is string => Boolean(value)))].sort(), [products]);
  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesSearch = `${product.name} ${product.sku || ''} ${product.category || ''}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (!category || product.category === category);
  }), [category, products, search]);
  const selectedProduct = products.find((product) => product._id === form.productId);
  const orderQuantity = Math.max(1, Number(form.quantity) || 1);
  const orderTotal = selectedProduct ? selectedProduct.unitPrice * orderQuantity : 0;
  const openOrders = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status));
  const salesTotal = orders.filter((order) => order.status !== 'cancelled').reduce((sum, order) => sum + order.total, 0);
  const lowStockCount = products.filter((product) => product.quantity <= product.lowStockThreshold).length;

  async function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOrderError('');
    setNotice('');
    if (!selectedProduct || !form.customerId) return;
    if (orderQuantity > selectedProduct.quantity) {
      setOrderError(t('ecommerceStockLimit'));
      return;
    }

    setSaving(true);
    try {
      const description = `${orderQuantity} × ${selectedProduct.name}`;
      await api('/crm/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId: form.customerId,
          description,
          total: orderTotal,
          ...(form.expectedAt ? { expectedAt: new Date(`${form.expectedAt}T12:00:00`).toISOString() } : {}),
        }),
      });
      setForm({ customerId: '', productId: '', quantity: '1', expectedAt: '' });
      setShowOrderForm(false);
      setNotice(t('ecommerceOrderCreated'));
      await loadData();
    } catch (cause) {
      setOrderError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(order: Order, status: OrderStatus) {
    setBusyOrder(order._id);
    setOrderError('');
    setNotice('');
    try {
      const updated = await api<Order>(`/crm/orders/${order._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setOrders((current) => current.map((item) => item._id === order._id ? { ...item, ...updated } : item));
      setNotice(t('ecommerceOrderUpdated'));
    } catch (cause) {
      setOrderError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setBusyOrder('');
    }
  }

  function shareOrder(order: Order) {
    const phone = whatsappPhone.replace(/\D/g, '');
    if (!phone) return;
    const fullPhone = phone.startsWith('237') ? phone : `237${phone}`;
    const message = locale === 'en'
      ? `Hello ${order.customerName}, here is an update for order ${order.number}: ${order.description} — ${formatMoney(order.total, locale)}.`
      : `Bonjour ${order.customerName}, voici un point sur la commande ${order.number} : ${order.description} — ${formatMoney(order.total, locale)}.`;
    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="space-y-6">
      <header className="overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 p-6 text-white shadow-xl shadow-teal-950/10 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-100"><ShoppingBag size={13} />{t('ecommerceHighlight')}</span>
            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{t('ecommerceTitle')}</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">{t('ecommercePageIntro')}</p>
          </div>
          <button type="button" onClick={() => { setShowOrderForm((open) => !open); setNotice(''); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-teal-50"><Plus size={17} />{t('ecommerceNewOrder')}</button>
        </div>
        <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: t('ecommerceCatalogSize'), value: products.length, Icon: Package },
            { label: t('ecommerceActiveOrders'), value: openOrders.length, Icon: Truck },
            { label: t('ecommerceSalesTracked'), value: formatMoney(salesTotal, locale), Icon: CircleDollarSign },
            { label: t('ecommerceStockAlerts'), value: lowStockCount, Icon: Clock3 },
          ].map(({ label, value, Icon }) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur"><div className="flex items-center justify-between text-xs text-slate-300"><span>{label}</span><Icon size={16} className="text-teal-200" /></div><div className="mt-3 text-2xl font-black">{value}</div></div>)}
        </div>
      </header>

      {(productError || orderError || notice) && <div role={productError || orderError ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${productError || orderError ? 'bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200' : 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'}`}>{productError || orderError || notice}</div>}

      {showOrderForm && <form ref={orderFormRef} onSubmit={createOrder} id="ecommerce-order-form" className="grid gap-4 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm dark:border-teal-900 dark:bg-slate-900 sm:grid-cols-2">
        <div className="sm:col-span-2"><h2 className="text-lg font-bold">{t('ecommerceNewOrder')}</h2><p className="mt-1 text-sm text-slate-500">{t('ecommerceOrderHelp')}</p></div>
        {customers.length === 0
          ? <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100 sm:col-span-2">{t('ecommerceNoCustomers')} <Link to="/customers" className="ml-1 font-bold underline">{t('ecommerceAddCustomer')}</Link></div>
          : <label className="space-y-1.5 text-sm font-semibold">{t('client')}<select required className="field w-full" value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}><option value="">{t('selectCustomer')}</option>{customers.map((customer) => <option key={customer._id} value={customer._id}>{customer.name}</option>)}</select></label>}
        {products.filter((product) => product.quantity > 0).length === 0
          ? <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100 sm:col-span-2">{t('ecommerceNoAvailableProducts')} <Link to="/stock" className="ml-1 font-bold underline">{t('ecommerceManageStock')}</Link></div>
          : <label className="space-y-1.5 text-sm font-semibold">{t('ecommerceChooseProduct')}<select required className="field w-full" value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value })}><option value="">{t('ecommerceChooseProduct')}</option>{products.filter((product) => product.quantity > 0).map((product) => <option key={product._id} value={product._id}>{product.name} · {formatMoney(product.unitPrice, locale)} · {product.quantity} {t('ecommerceAvailable')}</option>)}</select></label>}
        <label className="space-y-1.5 text-sm font-semibold">{t('ecommerceQuantity')}<input required type="number" min="1" max={selectedProduct?.quantity || undefined} step="1" className="field w-full" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /><span className="block text-xs font-normal text-slate-500">{selectedProduct ? `${t('ecommerceAvailableStock')}: ${selectedProduct.quantity}` : t('ecommerceSelectProductHelp')}</span></label>
        <label className="space-y-1.5 text-sm font-semibold">{t('expectedDelivery')} ({t('optionalField')})<input type="date" className="field w-full" value={form.expectedAt} onChange={(event) => setForm({ ...form, expectedAt: event.target.value })} /></label>
        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800 sm:col-span-2"><span className="text-sm font-semibold">{t('ecommerceOrderTotal')}</span><span className="text-xl font-black">{formatMoney(orderTotal, locale)}</span></div>
        <p className="text-xs leading-5 text-slate-500 sm:col-span-2">{t('ecommerceStockNote')}</p>
        <div className="flex flex-wrap gap-2 sm:col-span-2"><button disabled={saving || customers.length === 0 || products.filter((product) => product.quantity > 0).length === 0} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"><Check size={16} />{saving ? t('loading') : t('ecommerceSaveOrder')}</button><button type="button" onClick={() => setShowOrderForm(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700">{t('cancel')}</button></div>
      </form>}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><h2 className="text-xl font-black">{t('ecommerceCatalog')}</h2><p className="mt-1 text-sm text-slate-500">{t('ecommerceCatalogIntro')}</p></div>
          <Link to="/stock" className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"><Package size={15} />{t('ecommerceManageStock')}<ArrowUpRight size={14} /></Link>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchProducts')} className="field w-full pl-10" /></div>
          <select aria-label={t('ecommerceFilterCategory')} value={category} onChange={(event) => setCategory(event.target.value)} className="field sm:w-56"><option value="">{t('ecommerceAllCategories')}</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        </div>
        {loading && products.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">{t('loading')}</div>
          : visibleProducts.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">{productError || t('ecommerceNoProducts')}</div>
            : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleProducts.map((product) => {
              const lowStock = product.quantity <= product.lowStockThreshold;
              return <article key={product._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                <div className="flex h-32 items-center justify-center bg-gradient-to-br from-teal-50 via-slate-50 to-indigo-50 dark:from-teal-950 dark:via-slate-800 dark:to-indigo-950"><span className="grid h-16 w-16 place-items-center rounded-2xl bg-white text-teal-800 shadow-sm dark:bg-slate-900 dark:text-teal-300"><Box size={28} /></span></div>
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2"><div><h3 className="font-bold">{product.name}</h3><p className="mt-1 text-xs text-slate-500">{product.category || t('general')}{product.sku ? ` · ${product.sku}` : ''}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${lowStock ? 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200' : 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'}`}>{lowStock ? t('lowStockLabel') : t('ecommerceInStock')}</span></div>
                  <div className="flex items-end justify-between border-t border-slate-100 pt-3 dark:border-slate-800"><div><div className="text-lg font-black">{formatMoney(product.unitPrice, locale)}</div><div className="text-xs text-slate-500">{product.quantity} {product.unit || t('ecommerceUnitsAvailable')}</div></div><button type="button" disabled={product.quantity < 1} onClick={() => { setForm((current) => ({ ...current, productId: product._id, quantity: '1' })); setShowOrderForm(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"><Plus size={14} />{t('ecommerceAddToOrder')}</button></div>
                </div>
              </article>;
            })}</div>}
      </section>

      <section className="space-y-4">
        <div><h2 className="text-xl font-black">{t('ecommerceOrdersTitle')}</h2><p className="mt-1 text-sm text-slate-500">{t('ecommerceOrdersIntro')}</p></div>
        {orders.length === 0 && !loading ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-slate-700 dark:bg-slate-900"><ShoppingBag className="mx-auto mb-3 text-teal-700" /><p className="font-semibold">{t('noOrders')}</p><button type="button" onClick={() => setShowOrderForm(true)} className="mt-3 text-sm font-bold text-teal-800 hover:underline dark:text-teal-300">{t('ecommerceNewOrder')}</button></div>
          : <div className="space-y-3">{orders.map((order) => <article key={order._id} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200"><ShoppingBag size={18} /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{order.number}</h3><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold dark:bg-slate-800">{t(statusKey[order.status])}</span></div><p className="mt-1 truncate text-sm text-slate-600 dark:text-slate-300">{order.description} · {order.customerName}</p>{order.expectedAt && <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><Clock3 size={12} />{t('expectedDelivery')}: {new Intl.DateTimeFormat(locale === 'en' ? 'en-CM' : 'fr-FR', { dateStyle: 'medium' }).format(new Date(order.expectedAt))}</p>}</div></div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end"><span className="mr-1 text-sm font-black">{formatMoney(order.total, locale)}</span><select aria-label={`${t('orderStatus')} ${order.number}`} disabled={busyOrder === order._id} className="field py-2 text-xs" value={order.status} onChange={(event) => void updateStatus(order, event.target.value as OrderStatus)}>{statuses.map((status) => <option key={status} value={status}>{t(statusKey[status])}</option>)}</select>{whatsappPhone && <button type="button" onClick={() => shareOrder(order)} title={t('ecommerceShareOrder')} aria-label={`${t('ecommerceShareOrder')} ${order.number}`} className="rounded-lg bg-[#25D366] p-2 text-white hover:bg-[#20bd5a]"><MessageCircle size={16} /></button>}</div>
          </article>)}</div>}
      </section>

      <footer className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between"><span className="inline-flex items-center gap-2"><Users size={15} />{t('ecommerceFooterHint')}</span><Link to="/stock" className="inline-flex items-center gap-2 font-bold text-teal-800 dark:text-teal-300"><ArrowDownToLine size={15} />{t('ecommerceManageStock')}</Link></footer>
    </div>
  );
}
