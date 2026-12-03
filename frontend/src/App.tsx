import { ChangeEvent, FormEvent, Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, FileText, Users, Package, BriefcaseBusiness,
  Globe, ShoppingBag, Menu, X, Bell, Moon, Sun,
  ArrowUpRight, WalletCards, Sparkles, Rocket, MonitorSmartphone,
  BadgeCheck, TrendingUp, Languages, Check, ClipboardList, UserRound, Save, MessageCircle, CalendarCheck2, ShieldCheck, PlugZap,
  ImagePlus, Monitor, Smartphone, Palette, Globe2, ExternalLink, Eye
} from 'lucide-react';

import BillingList from './pages/billing/BillingList';
import InvoiceDetail from './pages/billing/InvoiceDetail';
import PaymentNotFound from './pages/payment/PaymentNotFound';
import CRMPage from './pages/customers/CRMPage';
import StockPage from './pages/stock/StockPage';
import EmployeesPage from './pages/employees/EmployeesPage';
import LiveBillingList from './pages/billing/LiveBillingList';
import InvoiceCreate from './pages/billing/InvoiceCreate';
import LiveInvoiceDetail from './pages/billing/LiveInvoiceDetail';
import AuthPage from './pages/auth/AuthPage';
import LandingPage from './pages/landing/LandingPage';
import OperationsPage from './pages/operations/OperationsPage';
import MeetingsPage from './pages/meetings/MeetingsPage';
import { useAuthStore } from './stores/auth.store';
import { api } from './lib/api';

const BusinessSupportPage = lazy(() => import('./pages/support/BusinessSupportPage'));
const EcommercePage = lazy(() => import('./pages/ecommerce/EcommercePage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const WhatsAppSetupPage = lazy(() => import('./pages/integrations/WhatsAppSetupPage'));
const PaymentsPage = lazy(() => import('./pages/payments/PaymentsPage'));
const PaymentReturnPage = lazy(() => import('./pages/payments/PaymentReturnPage'));

const nav = [
  { key: 'kodoAdmin', path: '/admin', icon: ShieldCheck, adminOnly: true },
  { key: 'dashboard', path: '/', icon: LayoutDashboard },
  { key: 'invoices', path: '/billing', icon: FileText },
  { key: 'customers', path: '/customers', icon: Users },
  { key: 'stock', path: '/stock', icon: Package },
  { key: 'employees', path: '/employees', icon: BriefcaseBusiness },
  { key: 'operations', path: '/operations', icon: ClipboardList },
  { key: 'meetings', path: '/meetings', icon: CalendarCheck2 },
  { key: 'support', path: '/support', icon: Sparkles },
  { key: 'websites', path: '/websites', icon: Globe },
  { key: 'ecommerce', path: '/ecommerce', icon: ShoppingBag },
  { key: 'paymentCenter', path: '/payments', icon: WalletCards, paymentCenterOnly: true },
  { key: 'whatsappIntegration', path: '/settings/whatsapp', icon: PlugZap, companyAdminOnly: true },
] as const;

function LanguageToggle({ className = '' }: { className?: string }) {
  const { i18n } = useTranslation();
  const isFrench = i18n.language.startsWith('fr');

  return (
    <button
      onClick={() => i18n.changeLanguage(isFrench ? 'en' : 'fr')}
      title={isFrench ? 'Switch to English' : 'Passer en français'}
      aria-label={isFrench ? 'Switch to English' : 'Passer en français'}
      className={`inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-700 transition hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${className}`}
    >
      <Languages size={15} />
      {isFrench ? 'EN' : 'FR'}
    </button>
  );
}

function DashboardHome() {
  const { t } = useTranslation();

  const stats = [
    { label: t('revenue'), value: '4 850 000 FCFA', delta: '+12.8%', icon: WalletCards },
    { label: t('invoices'), value: '128', delta: '+8.4%', icon: FileText },
    { label: t('customers'), value: '342', delta: '+18.2%', icon: Users },
    { label: t('stock'), value: '1 284', delta: `23 ${t('lowStock')}`, icon: Package },
  ];

  const websiteHighlights = [
    { title: t('showcaseWebsite'), detail: t('showcaseWebsiteText') },
    { title: t('showcaseStore'), detail: t('showcaseStoreText') },
    { title: t('showcasePortal'), detail: t('showcasePortalText') },
  ];

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-[28px] border border-teal-200 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-700 p-6 text-white shadow-[0_20px_60px_rgba(15,118,110,0.18)] lg:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-teal-50">
              <Sparkles size={12} />
              Kôdo Growth OS
            </div>
            <h1 className="text-3xl font-black tracking-tight md:text-4xl">{t('dashboardHeadline')}</h1>
            <p className="mt-3 max-w-xl text-sm text-teal-50/90 md:text-base">
              {t('dashboardDescription')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <NavLink to="/billing/invoices/new" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-teal-700 shadow-sm transition hover:translate-y-[-1px]">
                {t('newInvoice')}
              </NavLink>
              <NavLink to="/websites" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10">
                {t('createWebsite')}
              </NavLink>
              <NavLink to="/support" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10">
                <ClipboardList size={16} />
                {t('support')}
              </NavLink>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 xl:w-[420px]">
            {[
              ['+24.6%', t('growth')],
              ['4.89M XAF', t('receipts')],
              ['99.2%', t('satisfaction')],
            ].map(([value, label]) => (
              <div key={label} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                <div className="text-xl font-black">{value}</div>
                <div className="mt-1 text-xs text-teal-50/80">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100/70 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500 dark:text-slate-400">{s.label}</span>
              <s.icon size={18} className="text-teal-600" />
            </div>
            <div className="mt-3 text-2xl font-black tracking-tight">{s.value}</div>
            <div className="mt-1 text-xs font-medium text-teal-700">{s.delta}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{t('transactions')}</p>
              <h2 className="mt-1 text-xl font-black">{t('recentInvoices')}</h2>
            </div>
            <NavLink to="/billing" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-600">
              {t('view')} <ArrowUpRight size={16} />
            </NavLink>
          </div>

          <div className="space-y-3">
            {[
              ['INV-2026-000001', 'Entreprise ABC', '250 000 FCFA', 'paid'],
              ['QUO-2026-000003', 'Boutique Soleil', '180 000 FCFA', 'sent'],
              ['INV-2026-000002', 'Restaurant Le Bistrot', '95 000 FCFA', 'overdue'],
            ].map(([num, client, amount, status]) => (
              <div key={num} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <div className="font-semibold text-sm">{num}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{client}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-sm">{amount}</div>
                  <div className="text-[11px] uppercase tracking-wide text-slate-400">{t(status === 'paid' ? 'paidStatus' : status)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{t('actions')}</p>
              <h2 className="mt-1 text-xl font-black">{t('quickActions')}</h2>
            </div>
            <ArrowUpRight size={18} className="text-slate-400" />
          </div>
          <div className="mt-5 grid gap-3">
            {[
              [FileText, t('newInvoice'), '/billing/invoices/new'],
              [Users, t('addCustomer'), '/customers'],
              [Package, t('addProduct'), '/stock'],
              [Globe, t('createWebsite'), '/websites'],
            ].map(([Icon, label, path]) => (
              <NavLink
                key={label as string}
                to={path as string}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm font-semibold transition hover:border-teal-200 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-teal-800 dark:hover:bg-slate-800"
              >
                <Icon size={18} className="text-teal-600" />
                {label as string}
              </NavLink>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{t('service')}</p>
              <h2 className="mt-1 text-xl font-black">{t('websiteMarketing')}</h2>
            </div>
            <Rocket size={18} className="text-teal-600" />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {websiteHighlights.map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-3 inline-flex rounded-xl bg-teal-100 p-2 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                  <MonitorSmartphone size={18} />
                </div>
                <div className="font-bold">{item.title}</div>
                <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">{item.detail}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white p-6 shadow-sm dark:border-teal-900 dark:from-teal-950/40 dark:to-slate-900">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-teal-700 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-white">
            <TrendingUp size={12} />
            {t('growth')}
          </div>
          <h3 className="text-xl font-black">{t('webPresenceTitle')}</h3>
          <ul className="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-2"><BadgeCheck size={16} className="text-teal-700" /> {t('premiumDesign')}</li>
            <li className="flex items-center gap-2"><BadgeCheck size={16} className="text-teal-700" /> {t('fastLaunch')}</li>
            <li className="flex items-center gap-2"><BadgeCheck size={16} className="text-teal-700" /> {t('leadManagement')}</li>
          </ul>
          <NavLink to="/websites" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-teal-700 dark:text-teal-300">
            {t('viewOffer')} <ArrowUpRight size={16} />
          </NavLink>
        </div>
      </div>
    </div>
  );
}

function WebsiteCreationPage() {
  const { i18n, t } = useTranslation();
  const isEnglish = i18n.language.startsWith('en');
  const defaultProject: WebsiteProject = {
    businessName: '', industry: '', siteType: 'showcase', objective: '', description: '',
    email: '', phone: '', domain: '', tagline: '', primaryColor: '#0f766e',
    heroImage: '', showServices: true, showContact: true,
  };
  const [project, setProject] = useState(() => {
    try {
      const stored = localStorage.getItem('kodo-website-project');
      return stored ? { ...defaultProject, ...JSON.parse(stored) } as WebsiteProject : null;
    } catch {
      return null;
    }
  });
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [form, setForm] = useState<WebsiteProject>(project || defaultProject);
  const completedFields = [form.businessName, form.industry, form.description, form.objective, form.email || form.phone].filter(Boolean).length;
  const completion = Math.round(completedFields / 5 * 100);
  const hasPreview = Boolean(form.businessName || form.industry || form.description || form.domain || form.email || form.phone || form.tagline || form.heroImage);
  const siteTypeLabels: Record<string, string> = {
    showcase: isEnglish ? 'Business website' : 'Site vitrine',
    landing: isEnglish ? 'Landing page' : 'Page de vente',
    store: isEnglish ? 'Online store' : 'Boutique en ligne',
    portfolio: 'Portfolio',
  };
  const objectiveLabels: Record<string, string> = {
    leads: isEnglish ? 'Get more enquiries' : 'Recevoir plus de demandes',
    sales: isEnglish ? 'Sell online' : 'Vendre en ligne',
    presence: isEnglish ? 'Build an online presence' : 'Développer ma présence en ligne',
    booking: isEnglish ? 'Get bookings' : 'Obtenir des réservations',
  };

  function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError('');
    try {
      localStorage.setItem('kodo-website-project', JSON.stringify(form));
      setProject(form);
      setSaved(true);
    } catch {
      setSaveError(isEnglish
        ? 'Unable to save this project on this device. Try removing the cover image or using a smaller file.'
        : 'Impossible d’enregistrer ce projet sur cet appareil. Supprimez l’image de couverture ou choisissez un fichier plus léger.');
    }
  }

  function updateForm(field: keyof WebsiteProject, value: string | boolean) {
    setForm(current => ({ ...current, [field]: value }));
    setSaved(false);
    setSaveError('');
  }

  function handleImageSelect(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = event.target.files?.[0];
    if (!file) return;
    input.value = '';
    if (file.size > 2 * 1024 * 1024) {
      setSaveError(isEnglish ? 'Choose an image smaller than 2 MB.' : 'Choisissez une image de moins de 2 Mo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateForm('heroImage', String(reader.result));
    reader.onerror = () => setSaveError(isEnglish ? 'The image could not be read.' : 'Impossible de lire cette image.');
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-teal-300"><Sparkles size={14} />{isEnglish ? 'Kôdo digital studio' : 'Studio digital Kôdo'}</div>
            <h1 className="text-3xl font-black tracking-tight">{isEnglish ? 'Build your business website' : 'Créez le site de votre entreprise'}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{isEnglish ? 'Shape your content and visual identity, then review the result instantly on desktop and mobile.' : 'Composez votre contenu et votre identité visuelle, puis visualisez le résultat sur ordinateur et mobile.'}</p>
          </div>
          <div className="flex min-w-[220px] items-center gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
            <div className="grid h-12 w-12 place-items-center rounded-full text-sm font-black text-white" style={{ background: `conic-gradient(${form.primaryColor} ${completion}%, #e2e8f0 ${completion}%)` }}><span className="grid h-9 w-9 place-items-center rounded-full bg-white text-slate-800 dark:bg-slate-900 dark:text-white">{completion}%</span></div>
            <div><p className="text-sm font-bold">{isEnglish ? 'Project progress' : 'Avancement du projet'}</p><p className="mt-1 text-xs text-slate-500">{isEnglish ? 'Complete the essentials' : 'Complétez les informations clés'}</p></div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-3 dark:border-slate-800 dark:bg-slate-950/40 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500"><Globe2 size={15} />{form.domain || (isEnglish ? 'Your domain will appear here' : 'Votre domaine apparaîtra ici')}<span className="rounded-full bg-amber-100 px-2 py-1 font-semibold text-amber-800">{isEnglish ? 'Draft' : 'Brouillon'}</span></div>
          <button type="submit" form="website-project-form" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110" style={{ backgroundColor: form.primaryColor }}><Check size={16} />{isEnglish ? 'Save project' : 'Enregistrer le projet'}</button>
        </div>
      </section>

      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(360px,0.82fr)_minmax(0,1.18fr)]">
        <form id="website-project-form" onSubmit={saveProject} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-semibold">{isEnglish ? 'Business name' : 'Nom de l’entreprise'}
              <input required className="field w-full" value={form.businessName} onChange={event => updateForm('businessName', event.target.value)} placeholder={isEnglish ? 'e.g. Kôdo Studio' : 'Ex. Kôdo Studio'} />
            </label>
            <label className="space-y-1.5 text-sm font-semibold">{isEnglish ? 'Industry' : 'Secteur d’activité'}
              <input required className="field w-full" value={form.industry} onChange={event => updateForm('industry', event.target.value)} placeholder={isEnglish ? 'e.g. Consulting' : 'Ex. Conseil'} />
            </label>
            <label className="space-y-1.5 text-sm font-semibold">{isEnglish ? 'Website type' : 'Type de site'}
              <select className="field w-full" value={form.siteType} onChange={event => updateForm('siteType', event.target.value)}>
                <option value="showcase">{isEnglish ? 'Business website' : 'Site vitrine'}</option>
                <option value="landing">{isEnglish ? 'Landing page' : 'Page de vente'}</option>
                <option value="store">{isEnglish ? 'Online store' : 'Boutique en ligne'}</option>
                <option value="portfolio">{isEnglish ? 'Portfolio' : 'Portfolio'}</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-semibold">{isEnglish ? 'Main objective' : 'Objectif principal'}
              <select required className="field w-full" value={form.objective} onChange={event => updateForm('objective', event.target.value)}>
                <option value="">{isEnglish ? 'Choose an objective' : 'Choisir un objectif'}</option>
                <option value="leads">{isEnglish ? 'Get more enquiries' : 'Recevoir plus de demandes'}</option>
                <option value="sales">{isEnglish ? 'Sell online' : 'Vendre en ligne'}</option>
                <option value="presence">{isEnglish ? 'Build an online presence' : 'Développer ma présence en ligne'}</option>
                <option value="booking">{isEnglish ? 'Get bookings' : 'Obtenir des réservations'}</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-semibold">{isEnglish ? 'Contact email' : 'E-mail de contact'}
              <input type="email" className="field w-full" value={form.email} onChange={event => updateForm('email', event.target.value)} placeholder="contact@example.com" />
            </label>
            <label className="space-y-1.5 text-sm font-semibold">{isEnglish ? 'Phone number' : 'Téléphone'}
              <input type="tel" className="field w-full" value={form.phone} onChange={event => updateForm('phone', event.target.value)} placeholder="+237 6XX XX XX XX" />
            </label>
            <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">{isEnglish ? 'Preferred domain (optional)' : 'Nom de domaine souhaité (facultatif)'}
              <input className="field w-full" value={form.domain} onChange={event => updateForm('domain', event.target.value)} placeholder="www.example.com" />
            </label>
            <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">{isEnglish ? 'Main headline' : 'Accroche principale'}
              <input className="field w-full" value={form.tagline} onChange={event => updateForm('tagline', event.target.value)} placeholder={isEnglish ? 'A short promise that makes you stand out' : 'Une promesse courte qui vous démarque'} />
            </label>
            <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">{isEnglish ? 'Describe your business and the content you need' : 'Décrivez votre activité et les contenus souhaités'}
              <textarea required rows={5} className="field w-full resize-y" value={form.description} onChange={event => updateForm('description', event.target.value)} placeholder={isEnglish ? 'Your services, audience, pages, style...' : 'Vos services, votre clientèle, les pages et le style souhaités...'} />
            </label>
          </div>
          <section className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300"><Palette size={17} /></span>
              <div><h2 className="text-sm font-bold">{isEnglish ? 'Visual identity' : 'Identité visuelle'}</h2><p className="mt-1 text-xs text-slate-500">{isEnglish ? 'Choose a color and select the sections to show.' : 'Choisissez une couleur et les sections à afficher.'}</p></div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {['#0f766e', '#2563eb', '#7c3aed', '#c2410c', '#be123c'].map(color => <button key={color} type="button" onClick={() => updateForm('primaryColor', color)} aria-label={`${isEnglish ? 'Choose color' : 'Choisir la couleur'} ${color}`} aria-pressed={form.primaryColor === color} className={`h-9 w-9 rounded-full border-2 ${form.primaryColor === color ? 'border-slate-900 ring-2 ring-slate-300 ring-offset-2 dark:border-white' : 'border-white shadow-sm'}`} style={{ backgroundColor: color }} />)}
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-500"><input type="color" value={form.primaryColor} onChange={event => updateForm('primaryColor', event.target.value)} className="h-9 w-9 cursor-pointer rounded-lg border-0 bg-transparent p-0" />{isEnglish ? 'Custom' : 'Personnaliser'}</label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><input type="checkbox" checked={form.showServices} onChange={event => updateForm('showServices', event.target.checked)} className="accent-teal-700" /><span><span className="block text-sm font-semibold">{isEnglish ? 'Services section' : 'Section services'}</span><span className="text-xs text-slate-500">{isEnglish ? 'Show your offers' : 'Présenter vos offres'}</span></span></label>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><input type="checkbox" checked={form.showContact} onChange={event => updateForm('showContact', event.target.checked)} className="accent-teal-700" /><span><span className="block text-sm font-semibold">{isEnglish ? 'Contact section' : 'Section contact'}</span><span className="text-xs text-slate-500">{isEnglish ? 'Make it easy to reach you' : 'Faciliter la prise de contact'}</span></span></label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><ImagePlus size={16} />{form.heroImage ? (isEnglish ? 'Change cover image' : 'Changer la couverture') : (isEnglish ? 'Add cover image' : 'Ajouter une couverture')}<input type="file" accept="image/*" className="sr-only" onChange={handleImageSelect} /></label>
              {form.heroImage && <button type="button" onClick={() => updateForm('heroImage', '')} className="text-sm font-semibold text-rose-600 hover:text-rose-700">{isEnglish ? 'Remove image' : 'Retirer l’image'}</button>}
              <span className="text-xs text-slate-500">{isEnglish ? 'JPG, PNG or WebP · 2 MB max' : 'JPG, PNG ou WebP · 2 Mo maximum'}</span>
            </div>
          </section>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"><Check size={16} />{isEnglish ? 'Save website brief' : 'Enregistrer le brief'}</button>
            {saved && <span role="status" className="text-sm font-medium text-teal-800 dark:text-teal-300">{isEnglish ? 'Project saved on this device.' : 'Projet enregistré sur cet appareil.'}</span>}
          </div>
          {saveError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">{saveError}</p>}
          <p className="text-xs leading-5 text-slate-500">{isEnglish ? 'Saving keeps this project brief in this browser. Publishing and connecting a custom domain are not available yet.' : 'L’enregistrement conserve ce brief dans ce navigateur. La publication et la connexion d’un domaine personnalisé ne sont pas encore disponibles.'}</p>
        </form>

        <aside className="h-fit space-y-4 2xl:sticky 2xl:top-24">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2"><Eye size={17} className="text-teal-700 dark:text-teal-300" /><div><h2 className="text-sm font-bold">{isEnglish ? 'Live website preview' : 'Aperçu du site en direct'}</h2><p className="text-[11px] text-slate-500">{isEnglish ? 'Updates as you edit' : 'Mis à jour pendant vos modifications'}</p></div></div>
              <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                <button type="button" onClick={() => setPreviewMode('desktop')} aria-label={isEnglish ? 'Desktop preview' : 'Aperçu ordinateur'} aria-pressed={previewMode === 'desktop'} className={`rounded-md p-2 ${previewMode === 'desktop' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}><Monitor size={16} /></button>
                <button type="button" onClick={() => setPreviewMode('mobile')} aria-label={isEnglish ? 'Mobile preview' : 'Aperçu mobile'} aria-pressed={previewMode === 'mobile'} className={`rounded-md p-2 ${previewMode === 'mobile' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}><Smartphone size={16} /></button>
              </div>
            </div>
            <div className="overflow-x-auto bg-slate-100 p-3 dark:bg-slate-950 sm:p-5">
              <div className={`mx-auto overflow-hidden border border-slate-200 bg-white shadow-xl transition-all dark:border-slate-700 ${previewMode === 'mobile' ? 'max-w-[390px] rounded-[30px]' : 'w-full rounded-xl'}`}>
                <div className="flex h-8 items-center gap-1.5 border-b border-slate-200 bg-white px-3">
                  <span className="h-2 w-2 rounded-full bg-rose-400" /><span className="h-2 w-2 rounded-full bg-amber-400" /><span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <div className="mx-auto flex max-w-[70%] items-center gap-1 truncate rounded-md bg-slate-100 px-3 py-1 text-[9px] text-slate-500"><Globe2 size={10} />{form.domain || 'votre-entreprise.kodo.cm'}</div>
                  {previewMode === 'mobile' && <Smartphone size={12} className="text-slate-400" />}
                </div>
                <div className="min-h-[550px] overflow-hidden font-sans text-slate-900">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="truncate text-sm font-black" style={{ color: form.primaryColor }}>{form.businessName || (isEnglish ? 'Your brand' : 'Votre marque')}<span className="text-slate-400">.</span></div>
                    {previewMode === 'desktop' && <nav className="flex items-center gap-4 text-[10px] font-semibold text-slate-500"><span>{isEnglish ? 'About' : 'À propos'}</span>{form.showServices && <span>Services</span>}{form.showContact && <span>Contact</span>}</nav>}
                    <button type="button" className="shrink-0 rounded-lg px-3 py-2 text-[10px] font-bold text-white" style={{ backgroundColor: form.primaryColor }}>{isEnglish ? 'Contact us' : 'Nous contacter'}</button>
                  </div>
                  <section className={`grid items-center gap-5 p-5 ${previewMode === 'desktop' ? 'sm:grid-cols-[1.05fr_0.95fr]' : ''}`}>
                    <div>
                      <span className="inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em]" style={{ backgroundColor: `${form.primaryColor}16`, color: form.primaryColor }}>{form.industry || (isEnglish ? 'Your industry' : 'Votre secteur')}</span>
                      <h3 className="mt-4 text-2xl font-black leading-tight">{form.tagline || form.businessName || (isEnglish ? 'Your next big idea starts here.' : 'Votre prochaine réussite commence ici.')}</h3>
                      <p className="mt-3 line-clamp-4 text-xs leading-5 text-slate-500">{form.description || (isEnglish ? 'Tell your story, highlight what makes you different and invite customers to get in touch.' : 'Racontez votre histoire, présentez vos atouts et invitez vos clients à vous contacter.')}</p>
                      <button type="button" className="mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-[10px] font-bold text-white" style={{ backgroundColor: form.primaryColor }}>{isEnglish ? 'Discover our offer' : 'Découvrir nos offres'}<ArrowUpRight size={13} /></button>
                      <div className="mt-4 flex flex-wrap gap-3 text-[9px] text-slate-500"><span className="inline-flex items-center gap-1"><BadgeCheck size={12} style={{ color: form.primaryColor }} />{isEnglish ? 'Trusted expertise' : 'Expertise de confiance'}</span><span className="inline-flex items-center gap-1"><BadgeCheck size={12} style={{ color: form.primaryColor }} />{isEnglish ? 'Made for you' : 'Pensé pour vous'}</span></div>
                    </div>
                    <div className="relative min-h-[185px] overflow-hidden rounded-xl" style={form.heroImage ? { backgroundImage: `url("${form.heroImage}")`, backgroundPosition: 'center', backgroundSize: 'cover' } : { background: `linear-gradient(135deg, ${form.primaryColor}, #0f172a)` }}>
                      {!form.heroImage && <div className="absolute inset-0 flex flex-col justify-end p-5 text-white"><span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/70">{form.businessName || 'Kôdo'}</span><span className="mt-2 text-xl font-black">{form.industry || (isEnglish ? 'Your business, beautifully presented.' : 'Votre activité, mise en valeur.')}</span><span className="mt-2 text-[10px] text-white/75">{isEnglish ? 'Add a cover image to personalize this space.' : 'Ajoutez une image pour personnaliser cet espace.'}</span></div>}
                    </div>
                  </section>
                  {form.showServices && <section className="bg-slate-50 px-5 py-6"><div className="text-center"><p className="text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: form.primaryColor }}>{isEnglish ? 'What we do' : 'Notre savoir-faire'}</p><h4 className="mt-2 text-lg font-black">{isEnglish ? 'Solutions made for you' : 'Des solutions faites pour vous'}</h4></div><div className={`mt-4 grid gap-2 ${previewMode === 'desktop' ? 'grid-cols-3' : ''}`}>{[0, 1, 2].slice(0, previewMode === 'mobile' ? 2 : 3).map((item) => <div key={item} className="rounded-lg border border-slate-100 bg-white p-3"><span className="grid h-7 w-7 place-items-center rounded-lg text-white" style={{ backgroundColor: form.primaryColor }}><Sparkles size={13} /></span><p className="mt-2 text-[10px] font-bold">{[isEnglish ? 'Expert guidance' : 'Conseil expert', isEnglish ? 'Quality service' : 'Service de qualité', isEnglish ? 'Lasting results' : 'Résultats durables'][item]}</p><p className="mt-1 text-[9px] leading-4 text-slate-500">{isEnglish ? 'A tailored solution for your needs.' : 'Une solution adaptée à vos besoins.'}</p></div>)}</div></section>}
                  {form.showContact && <section className="m-5 rounded-xl p-4 text-center text-white" style={{ backgroundColor: form.primaryColor }}><p className="text-sm font-black">{isEnglish ? 'Ready to get started?' : 'Prêt à vous lancer ?'}</p><p className="mt-1 text-[10px] text-white/80">{form.email || form.phone || (isEnglish ? 'Your contact details go here' : 'Vos coordonnées apparaîtront ici')}</p><span className="mt-3 inline-flex rounded-md bg-white px-3 py-2 text-[9px] font-bold" style={{ color: form.primaryColor }}>{isEnglish ? 'Let’s talk' : 'Parlons de votre projet'}</span></section>}
                  <div className="border-t border-slate-100 px-5 py-3 text-center text-[9px] text-slate-400">© {new Date().getFullYear()} {form.businessName || (isEnglish ? 'Your business' : 'Votre entreprise')} · {siteTypeLabels[form.siteType]}</div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800"><span className="text-slate-500">{isEnglish ? 'Preview only · not published' : 'Aperçu uniquement · non publié'}</span><span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300"><ExternalLink size={13} />{siteTypeLabels[form.siteType]}</span></div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold"><MonitorSmartphone size={17} className="text-teal-700" />{isEnglish ? 'Project summary' : 'Résumé du projet'}</div>
          {hasPreview ? <div className="space-y-4">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate-500">{t('websiteType')}</dt><dd className="font-semibold">{siteTypeLabels[form.siteType]}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">{isEnglish ? 'Objective' : 'Objectif'}</dt><dd className="font-semibold">{objectiveLabels[form.objective] || '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">{isEnglish ? 'Domain' : 'Domaine'}</dt><dd className="font-semibold">{form.domain || '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">{t('contact')}</dt><dd className="font-semibold">{form.email || form.phone || '—'}</dd></div>
            </dl>
            <p className="border-t border-slate-200 pt-3 text-xs leading-5 text-slate-500 dark:border-slate-700">{isEnglish ? 'This live preview is a saved project brief, not a published website.' : 'Cet aperçu en direct constitue un brief enregistré, pas un site publié.'}</p>
          </div> : <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">{isEnglish ? 'Complete the form to see your project preview here.' : 'Remplissez le formulaire pour afficher l’aperçu de votre projet.'}</div>}
          </section>
        </aside>
      </div>
    </div>
  );
}

type WebsiteProject = {
  businessName: string;
  industry: string;
  siteType: string;
  objective: string;
  description: string;
  email: string;
  phone: string;
  domain: string;
  tagline: string;
  primaryColor: string;
  heroImage: string;
  showServices: boolean;
  showContact: boolean;
};

type ProfileForm = { firstName: string; lastName: string; email: string; phone: string };

function ProfileModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [form, setForm] = useState<ProfileForm>({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<ProfileForm>('/employees/me')
      .then((profile) => {
        setForm({ ...profile, phone: profile.phone || '' });
        updateUser(profile);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : t('error')));
  }, [t, updateUser]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const profile = await api<ProfileForm>('/employees/me', {
        method: 'PATCH',
        body: JSON.stringify({ ...form, email: form.email.trim() }),
      });
      updateUser(profile);
      setForm({ ...profile, phone: profile.phone || '' });
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="profile-title" className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">{t('profile')}</p>
            <h2 id="profile-title" className="mt-1 text-2xl font-black">{t('editProfile')}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t('close')} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button>
        </div>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-semibold">{t('firstName')}<input required className="field w-full" value={form.firstName} onChange={(event) => { setForm({ ...form, firstName: event.target.value }); setSaved(false); }} /></label>
            <label className="space-y-1.5 text-sm font-semibold">{t('lastName')}<input required className="field w-full" value={form.lastName} onChange={(event) => { setForm({ ...form, lastName: event.target.value }); setSaved(false); }} /></label>
          </div>
          <label className="block space-y-1.5 text-sm font-semibold">{t('email')}<input required type="email" className="field w-full" value={form.email} onChange={(event) => { setForm({ ...form, email: event.target.value }); setSaved(false); }} /></label>
          <label className="block space-y-1.5 text-sm font-semibold">{t('phone')}<input type="tel" className="field w-full" value={form.phone} onChange={(event) => { setForm({ ...form, phone: event.target.value }); setSaved(false); }} /></label>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {saved && <p role="status" className="text-sm font-semibold text-teal-800 dark:text-teal-300">{t('profileSaved')}</p>}
          <div className="flex justify-end">
            <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60"><Save size={16} />{saving ? t('loading') : t('saveProfile')}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function AppLayout() {
  const { t } = useTranslation();
  const { accessToken, user, logout } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [companyCurrency, setCompanyCurrency] = useState('XAF');
  const location = useLocation();

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    api<{ name: string; currency: string }>('/companies/current')
      .then((company) => {
        if (!active) return;
        setCompanyName(company.name);
        setCompanyCurrency(company.currency);
      })
      .catch(() => {
        if (active) setCompanyName(t('companyUnavailable'));
      });
    return () => { active = false; };
  }, [accessToken, t]);

  if (location.pathname === '/payments/return') {
    return <PaymentReturnPage />;
  }

  if (!accessToken || !user) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="*" element={<LandingPage />} />
      </Routes>
    );
  }

  if (location.pathname.startsWith('/payment/')) {
    return (
      <Routes>
        <Route path="/payment/not-found" element={<PaymentNotFound />} />
        <Route path="/payments/return" element={<PaymentReturnPage />} />
      </Routes>
    );
  }

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="flex min-h-screen">
          <aside className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-slate-200 bg-white transition-transform dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="flex h-20 items-center justify-between px-6">
              <div>
                <div className="text-2xl font-black tracking-tight">Kôdo<span className="text-emerald-500">.</span></div>
                <div className="text-[11px] font-medium text-slate-400">{user.role === 'super_admin' ? t('adminPlatformLabel') : t('tagline')}</div>
              </div>
              <button className="lg:hidden" onClick={() => setOpen(false)}><X size={22} /></button>
            </div>

            <div className="px-4">
              <div className="mb-6 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
                <div className="text-xs text-slate-400">{user.role === 'super_admin' ? t('adminPlatformLabel') : t('companyLabel')}</div>
                <div className="mt-1 break-words font-semibold">{user.role === 'super_admin' ? 'Kôdo' : companyName || t('loadingCompany')}</div>
                <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-700">
                  <div className="font-semibold">{user?.firstName} {user?.lastName}</div>
                  <div className="mt-0.5 break-all text-xs text-slate-500">{user?.email}</div>
                  {user.role !== 'super_admin' && <div className="mt-1 text-xs text-slate-500">{companyCurrency}</div>}
                </div>
              </div>

              <nav className="space-y-1">
                {nav.filter((item) =>
                  (!('adminOnly' in item) || user.role === 'super_admin')
                  && (!('companyAdminOnly' in item) || user.role === 'owner' || user.role === 'admin')
                  && (!('paymentCenterOnly' in item) || ['owner', 'admin', 'accountant', 'seller'].includes(user.role)),
                ).map(({ key, path, icon: Icon }) => (
                  <NavLink
                    key={key}
                    to={path}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon size={18} />
                    {key === 'invoices' ? t('billing') : key === 'websites' ? t('websites') : t(key)}
                  </NavLink>
                ))}
              </nav>
            </div>
          </aside>

          <div className="flex flex-1 flex-col min-w-0">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 lg:px-8">
              <button className="lg:hidden" onClick={() => setOpen(true)}>
                <Menu size={22} />
              </button>

              <div className="flex items-center gap-3 ml-auto">
                <LanguageToggle />
                <button
                  onClick={() => setProfileOpen(true)}
                  title={t('editProfile')}
                  aria-label={t('editProfile')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700"
                >
                  <UserRound size={16} />
                  <span className="hidden sm:inline">{user.firstName}</span>
                </button>
                <button
                  onClick={() => setDark(!dark)}
                  className="rounded-lg border border-slate-200 p-2 dark:border-slate-700"
                >
                  {dark ? <Sun size={16} /> : <Moon size={16} />}
                </button>
                <button className="rounded-lg border border-slate-200 p-2 dark:border-slate-700">
                  <Bell size={16} />
                </button>
                <button onClick={logout} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">
                  {t('logout')}
                </button>
              </div>
            </header>

            <main className="flex-1 p-4 lg:p-8">
              <Routes>
                <Route path="/" element={user.role === 'super_admin' ? <Suspense fallback={<div className="p-6 text-sm text-slate-500">{t('loading')}</div>}><AdminPage /></Suspense> : <DashboardHome />} />
                <Route path="/admin" element={<Suspense fallback={<div className="p-6 text-sm text-slate-500">{t('loading')}</div>}><AdminPage /></Suspense>} />
                <Route path="/billing" element={<LiveBillingList />} />
                <Route path="/billing/quotes" element={<LiveBillingList />} />
                <Route path="/billing/invoices" element={<LiveBillingList />} />
                <Route path="/billing/credit-notes" element={<LiveBillingList />} />
                <Route path="/billing/invoices/new" element={<InvoiceCreate />} />
                <Route path="/billing/invoices/:id" element={<LiveInvoiceDetail />} />
                <Route path="/customers" element={<CRMPage />} />
                <Route path="/stock" element={<StockPage />} />
                <Route path="/employees" element={<EmployeesPage />} />
                <Route path="/operations" element={<OperationsPage />} />
                <Route path="/meetings" element={<MeetingsPage />} />
                <Route path="/support" element={<Suspense fallback={<div className="p-6 text-sm text-slate-500">{t('loading')}</div>}><BusinessSupportPage /></Suspense>} />
                <Route path="/websites" element={<WebsiteCreationPage />} />
                <Route path="/ecommerce" element={<Suspense fallback={<div className="p-6 text-sm text-slate-500">{t('loading')}</div>}><EcommercePage /></Suspense>} />
                <Route path="/settings/whatsapp" element={<Suspense fallback={<div className="p-6 text-sm text-slate-500">{t('loading')}</div>}><WhatsAppSetupPage /></Suspense>} />
                <Route path="/payments" element={<Suspense fallback={<div className="p-6 text-sm text-slate-500">{t('loading')}</div>}><PaymentsPage /></Suspense>} />
                <Route path="/payment/not-found" element={<PaymentNotFound />} />
              </Routes>
              {profileOpen && <ProfileModal onClose={() => setProfileOpen(false)} />}
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
