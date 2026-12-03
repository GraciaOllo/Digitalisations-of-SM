import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowUp, Building2, CalendarCheck2, ChevronLeft, ChevronRight, Download, Instagram, Mail, MessageCircle, Phone, RefreshCw, Search, ShieldCheck, Users, Pencil, Save, Ban, Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { useAuthStore } from '../../stores/auth.store';

type Company = {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsappPhone: string;
  address: string;
  rccmNumber: string;
  taxpayerId: string;
  legalForm: string;
  country: string;
  currency: string;
  isActive: boolean;
  createdAt: string;
};

type CompanyFilter = 'all' | 'active' | 'inactive' | 'incomplete';
type CompanyUser = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt?: string;
};

const editableCompanyFields = [
  ['name', 'company'],
  ['email', 'email'],
  ['phone', 'phone'],
  ['whatsappPhone', 'whatsappPhone'],
  ['address', 'address'],
  ['rccmNumber', 'rccmNumber'],
  ['taxpayerId', 'taxpayerId'],
  ['legalForm', 'legalForm'],
] as const;
const companyRoles = ['owner', 'admin', 'manager', 'staff', 'accountant', 'seller', 'hr', 'stock_manager', 'project_manager', 'employee'];

function whatsappLink(value: string) {
  const phone = value.replace(/\D/g, '');
  return phone ? `https://wa.me/${phone}` : undefined;
}

export default function AdminPage() {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CompanyFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [page, setPage] = useState(1);
  const [editingCompanyId, setEditingCompanyId] = useState('');
  const [companyDraft, setCompanyDraft] = useState<Partial<Company>>({});
  const [savingCompany, setSavingCompany] = useState(false);
  const [expandedUsersId, setExpandedUsersId] = useState('');
  const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingUserId, setSavingUserId] = useState('');
  const [changingStatusId, setChangingStatusId] = useState('');

  async function reloadCompanies() {
    setRefreshing(true);
    setError('');
    try {
      setCompanies(await api<Company[]>('/companies/admin/directory'));
      setLastUpdated(new Date());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (user?.role !== 'super_admin') {
      setLoading(false);
      return;
    }
    let active = true;
    api<Company[]>('/companies/admin/directory')
      .then((data) => {
        if (active) {
          setCompanies(data);
          setLastUpdated(new Date());
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : t('error'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [t, user?.role]);

  const incompleteCount = useMemo(
    () => companies.filter((company) => !company.rccmNumber || !company.taxpayerId || !company.legalForm).length,
    [companies],
  );
  const recentCompanyCount = useMemo(() => {
    const recentCutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return companies.filter((company) => new Date(company.createdAt).getTime() >= recentCutoff).length;
  }, [companies]);
  const whatsAppReadyCount = useMemo(
    () => companies.filter((company) => Boolean(company.whatsappPhone?.trim())).length,
    [companies],
  );
  const visibleCompanies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return companies.filter((company) => {
      const matchesSearch = !query || [
        company.name, company.email, company.phone, company.whatsappPhone, company.address,
        company.country, company.rccmNumber, company.taxpayerId, company.legalForm,
      ].some((value) => value?.toLocaleLowerCase().includes(query));
      const matchesFilter = filter === 'all'
        || (filter === 'active' && company.isActive)
        || (filter === 'inactive' && !company.isActive)
        || (filter === 'incomplete' && (!company.rccmNumber || !company.taxpayerId || !company.legalForm));
      return matchesSearch && matchesFilter;
    });
  }, [companies, filter, search]).sort((a, b) => {
    if (sortOrder === 'name') return a.name.localeCompare(b.name);
    const direction = sortOrder === 'newest' ? -1 : 1;
    return direction * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  });
  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(visibleCompanies.length / pageSize));
  const pagedCompanies = visibleCompanies.slice((page - 1) * pageSize, page * pageSize);

  if (user?.role !== 'super_admin') {
    return <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{t('adminAccessDenied')}</div>;
  }

  const dateLocale = i18n.language.startsWith('en') ? 'en-CM' : 'fr-FR';
  const filters: { value: CompanyFilter; label: string }[] = [
    { value: 'all', label: t('adminAllCompanies') },
    { value: 'active', label: t('adminActiveCompanies') },
    { value: 'inactive', label: t('adminInactiveCompanies') },
    { value: 'incomplete', label: t('adminNeedsFollowUp') },
  ];

  useEffect(() => {
    setPage(1);
  }, [search, filter, sortOrder]);
  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  function exportCompanies() {
    const headers = [
      t('company'),
      t('email'),
      t('phone'),
      t('whatsappPhone'),
      t('address'),
      t('country'),
      t('rccmNumber'),
      t('taxpayerId'),
      t('legalForm'),
      t('adminStatus'),
      t('adminRegisteredOn'),
    ];
    const escapeCsv = (value: string | boolean) => {
      const text = String(value);
      const spreadsheetSafe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${spreadsheetSafe.replace(/"/g, '""')}"`;
    };
    const rows = visibleCompanies.map((company) => [
      company.name,
      company.email,
      company.phone,
      company.whatsappPhone,
      company.address,
      company.country,
      company.rccmNumber,
      company.taxpayerId,
      company.legalForm,
      company.isActive ? t('adminStatusActive') : t('adminStatusInactive'),
      new Date(company.createdAt).toISOString().slice(0, 10),
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `kodo-companies-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function editCompany(company: Company) {
    setEditingCompanyId(company.id);
    setCompanyDraft({ ...company });
    setError('');
    setNotice('');
  }

  async function saveCompany(event: FormEvent<HTMLFormElement>, companyId: string) {
    event.preventDefault();
    setSavingCompany(true);
    setError('');
    setNotice('');
    try {
      const { name, email, phone, whatsappPhone, address, rccmNumber, taxpayerId, legalForm } = companyDraft;
      await api(`/companies/admin/${companyId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name, email, phone, whatsappPhone, address, rccmNumber, taxpayerId, legalForm }),
      });
      await reloadCompanies();
      setEditingCompanyId('');
      setNotice(t('adminCompanySaved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setSavingCompany(false);
    }
  }

  async function toggleCompanyStatus(company: Company) {
    const nextIsActive = !company.isActive;
    if (!window.confirm(t(nextIsActive ? 'adminReactivateConfirm' : 'adminSuspendConfirm', { name: company.name }))) return;
    setError('');
    setNotice('');
    setChangingStatusId(company.id);
    try {
      await api(`/companies/admin/${company.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextIsActive }),
      });
      await reloadCompanies();
      setNotice(t(nextIsActive ? 'adminCompanyReactivated' : 'adminCompanySuspended'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setChangingStatusId('');
    }
  }

  async function toggleCompanyUsers(companyId: string) {
    if (expandedUsersId === companyId) {
      setExpandedUsersId('');
      setCompanyUsers([]);
      return;
    }
    setExpandedUsersId(companyId);
    setLoadingUsers(true);
    setError('');
    try {
      setCompanyUsers(await api<CompanyUser[]>(`/companies/admin/${companyId}/users`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setLoadingUsers(false);
    }
  }

  async function updateUser(user: CompanyUser, patch: { isActive?: boolean; role?: string }) {
    setSavingUserId(user._id);
    setError('');
    setNotice('');
    try {
      const updated = await api<CompanyUser>(`/companies/admin/${expandedUsersId}/users/${user._id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setCompanyUsers((current) => current.map((item) => item._id === user._id ? updated : item));
      setNotice(t('adminUserSaved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setSavingUserId('');
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="relative isolate overflow-hidden rounded-[30px] border border-slate-800 bg-[#101923] p-6 text-white shadow-[0_24px_70px_rgba(15,23,42,0.2)] sm:p-8 lg:p-10">
        <div aria-hidden="true" className="absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full border border-emerald-300/10" />
        <div aria-hidden="true" className="absolute -right-5 -top-16 -z-10 h-64 w-64 rounded-full border border-emerald-300/10" />
        <div aria-hidden="true" className="absolute bottom-0 right-0 -z-10 h-40 w-40 bg-gradient-to-tl from-emerald-400/20 to-transparent blur-3xl" />
        <div className="flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-200"><ShieldCheck size={15} />{t('adminPlatformLabel')}</div>
            <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">{t('adminTitle')}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">{t('adminIntro')}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5"><span className={`h-2 w-2 rounded-full ${error ? 'bg-rose-400' : 'bg-emerald-400'}`} />{error ? t('adminNeedsAttention') : t('adminDirectoryLive')}</span>
              {lastUpdated && <span>{t('adminLastSynced', { time: new Intl.DateTimeFormat(dateLocale, { hour: '2-digit', minute: '2-digit' }).format(lastUpdated) })}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void reloadCompanies()} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 disabled:opacity-50">
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />{t('adminRefresh')}
            </button>
            <Link to="/meetings" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 py-2.5 text-sm font-black text-slate-950 transition hover:bg-emerald-200">
              <CalendarCheck2 size={17} />{t('adminScheduleSupport')}
            </Link>
          </div>
        </div>
      </header>

      {error && <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</div>}
      {notice && <div role="status" className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:bg-teal-950 dark:text-teal-200">{notice}</div>}

      <section aria-label={t('adminOverview')} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: t('adminTotalCompanies'), value: companies.length, detail: t('adminAllRegistered'), icon: Building2, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-300' },
          { label: t('adminActiveCompanies'), value: companies.filter((company) => company.isActive).length, detail: t('adminCurrentlyActive'), icon: Users, color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300' },
          { label: t('adminNeedsFollowUp'), value: incompleteCount, detail: t('adminMissingLegalInfo'), icon: ShieldCheck, color: 'text-amber-700 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300' },
          { label: t('adminNewLast30Days'), value: recentCompanyCount, detail: t('adminRegistrationTrend'), icon: ArrowUp, color: 'text-sky-700 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-300' },
        ].map((stat) => <article key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-sm font-semibold text-slate-500">{stat.label}</p><p className="mt-3 text-3xl font-black tracking-tight">{loading ? '—' : stat.value}</p></div>
            <span className={`rounded-xl p-2.5 ${stat.color}`}><stat.icon size={18} /></span>
          </div>
          <p className="mt-2 text-xs text-slate-500">{stat.detail}</p>
        </article>)}
      </section>

      <section aria-label={t('adminSocialConnections')} className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <article className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <span className="rounded-2xl bg-emerald-50 p-3 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><MessageCircle size={21} /></span>
            <div>
              <h2 className="font-black">{t('adminWhatsAppContact')}</h2>
              <p className="mt-1 max-w-xl text-sm leading-5 text-slate-500">{t('adminWhatsAppContactHelp')}</p>
              <p className="mt-3 text-xs font-bold text-slate-700 dark:text-slate-300">{t('adminWhatsAppConfigured', { count: whatsAppReadyCount, total: companies.length })}</p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <span className="h-2 w-2 rounded-full bg-amber-500" />{t('adminLinkOnly')}
          </span>
        </article>
        <article className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-5 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-white p-2.5 text-slate-500 shadow-sm dark:bg-slate-800"><Instagram size={19} /></span>
            <div><h2 className="font-black">{t('adminSocialPublishing')}</h2><p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-400">{t('adminNotConnected')}</p></div>
          </div>
          <p className="mt-3 text-sm leading-5 text-slate-500">{t('adminSocialPublishingHelp')}</p>
        </article>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-xl font-black">{t('adminDirectoryTitle')}</h2>
            <p className="mt-1 text-sm text-slate-500">{t('adminDirectoryHelp')}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(220px,1fr)_auto_auto] xl:w-[760px]">
            <label className="relative block min-w-0">
              <span className="sr-only">{t('adminSearchCompanies')}</span>
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="field w-full pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('adminSearchCompanies')} />
              {search && <button type="button" aria-label={t('clearFilters')} onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={15} /></button>}
            </label>
            <label className="sr-only" htmlFor="admin-company-sort">{t('adminSortCompanies')}</label>
            <select id="admin-company-sort" className="field" value={sortOrder} onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}>
              <option value="newest">{t('adminSortNewest')}</option>
              <option value="oldest">{t('adminSortOldest')}</option>
              <option value="name">{t('adminSortName')}</option>
            </select>
            <button type="button" onClick={exportCompanies} disabled={visibleCompanies.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
              <Download size={16} />{t('adminExportCsv')}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('adminFilterCompanies')}>
          {filters.map((item) => <button key={item.value} type="button" onClick={() => setFilter(item.value)} aria-pressed={filter === item.value} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${filter === item.value ? 'bg-teal-800 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}>{item.label}</button>)}
        </div>

        {loading ? <div className="grid gap-4 xl:grid-cols-2">{Array.from({ length: 4 }, (_, index) => <div key={index} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"><div className="h-5 w-2/5 rounded bg-slate-100 dark:bg-slate-800" /><div className="mt-5 h-20 rounded-xl bg-slate-100 dark:bg-slate-800" /><div className="mt-5 h-9 rounded-lg bg-slate-100 dark:bg-slate-800" /></div>)}</div>
          : error && companies.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center dark:border-slate-700"><p className="text-sm text-slate-500">{t('adminDirectoryUnavailable')}</p><button type="button" onClick={() => void reloadCompanies()} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white dark:bg-emerald-600"><RefreshCw size={15} />{t('retry')}</button></div>
          : visibleCompanies.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center dark:border-slate-700"><p className="text-sm text-slate-500">{t('adminNoCompanies')}</p>{(search || filter !== 'all') && <button type="button" onClick={() => { setSearch(''); setFilter('all'); }} className="mt-3 text-sm font-bold text-emerald-700 dark:text-emerald-300">{t('clearFilters')}</button>}</div>
            : <div className="grid gap-4 xl:grid-cols-2">
              {pagedCompanies.map((company) => {
                const missing = [
                  !company.rccmNumber && t('rccmNumber'),
                  !company.taxpayerId && t('taxpayerId'),
                  !company.legalForm && t('legalForm'),
                ].filter(Boolean);
                const whatsapp = whatsappLink(company.whatsappPhone || '');
                return <article key={company.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="rounded-xl bg-teal-50 p-2.5 text-teal-800 dark:bg-teal-950 dark:text-teal-300"><Building2 size={19} /></span>
                      <div className="min-w-0">
                        <h3 className="break-words text-lg font-black">{company.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">{company.country}{company.address ? ` · ${company.address}` : ''}</p>
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${company.isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{company.isActive ? t('adminStatusActive') : t('adminStatusInactive')}</span>
                  </div>
                  <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                    <p><span className="text-slate-500">{t('email')}: </span>{company.email || t('adminNotProvided')}</p>
                    <p><span className="text-slate-500">{t('phone')}: </span>{company.phone || t('adminNotProvided')}</p>
                    <p><span className="text-slate-500">{t('rccmNumber')}: </span>{company.rccmNumber || t('adminNotProvided')}</p>
                    <p><span className="text-slate-500">{t('taxpayerId')}: </span>{company.taxpayerId || t('adminNotProvided')}</p>
                    <p><span className="text-slate-500">{t('legalForm')}: </span>{company.legalForm || t('adminNotProvided')}</p>
                    <p><span className="text-slate-500">{t('adminRegisteredOn')}: </span>{new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium' }).format(new Date(company.createdAt))}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    {company.email && <a className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" href={`mailto:${company.email}`}><Mail size={14} />{t('email')}</a>}
                    {company.phone && <a className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" href={`tel:${company.phone}`}><Phone size={14} />{t('phone')}</a>}
                    {whatsapp && <a className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={14} />WhatsApp</a>}
                    {missing.length > 0 && <span className="ml-auto text-xs font-semibold text-amber-700 dark:text-amber-300">{t('adminMissingRecords')}: {missing.join(', ')}</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => editingCompanyId === company.id ? setEditingCompanyId('') : editCompany(company)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><Pencil size={14} />{t('adminEditCompany')}</button>
                    <button type="button" disabled={changingStatusId === company.id} onClick={() => void toggleCompanyStatus(company)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50 ${company.isActive ? 'border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950' : 'border-emerald-200 text-emerald-800 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950'}`}>{changingStatusId === company.id ? <RefreshCw size={14} className="animate-spin" /> : company.isActive ? <><Ban size={14} />{t('adminSuspend')}</> : <><Check size={14} />{t('adminReactivate')}</>}</button>
                    <button type="button" onClick={() => void toggleCompanyUsers(company.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><Users size={14} />{expandedUsersId === company.id ? t('adminHideUsers') : t('adminManageUsers')}</button>
                  </div>
                  {editingCompanyId === company.id && <form onSubmit={(event) => void saveCompany(event, company.id)} className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-950 sm:grid-cols-2">
                    <h4 className="font-bold sm:col-span-2">{t('adminEditCompany')}</h4>
                    {editableCompanyFields.map(([field, labelKey]) => <label key={field} className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">{t(labelKey)}<input required={field === 'name'} type={field === 'email' ? 'email' : 'text'} maxLength={field === 'name' ? 160 : 300} className="field w-full" value={companyDraft[field] || ''} onChange={(event) => setCompanyDraft((draft) => ({ ...draft, [field]: event.target.value }))} /></label>)}
                    <div className="flex gap-2 sm:col-span-2"><button disabled={savingCompany} className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-3 py-2 text-xs font-bold text-white disabled:opacity-60"><Save size={14} />{savingCompany ? t('loading') : t('save')}</button><button type="button" onClick={() => setEditingCompanyId('')} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700">{t('cancel')}</button></div>
                  </form>}
                  {expandedUsersId === company.id && <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                    <h4 className="font-bold">{t('adminCompanyUsers')}</h4>
                    {loadingUsers ? <p className="text-sm text-slate-500">{t('loading')}</p>
                      : companyUsers.length === 0 ? <p className="text-sm text-slate-500">{t('adminNoUsers')}</p>
                        : companyUsers.map((member) => <div key={member._id} className="flex flex-col gap-2 border-t border-slate-200 pt-3 first:border-0 first:pt-0 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                          <div><p className="text-sm font-bold">{member.firstName} {member.lastName}</p><p className="text-xs text-slate-500">{member.email} · {member.isActive ? t('adminStatusActive') : t('adminStatusInactive')}</p><p className="mt-1 text-[11px] text-slate-400">{t('adminLastLogin')}: {member.lastLoginAt ? new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium' }).format(new Date(member.lastLoginAt)) : t('adminNeverLoggedIn')}</p></div>
                          <div className="flex flex-wrap gap-2">
                            <select aria-label={t('role')} className="field py-1.5 text-xs" value={member.role} disabled={savingUserId === member._id} onChange={(event) => void updateUser(member, { role: event.target.value })}>{companyRoles.map((role) => <option key={role} value={role}>{t(`userRole_${role}`)}</option>)}</select>
                            <button type="button" disabled={savingUserId === member._id} onClick={() => void updateUser(member, { isActive: !member.isActive })} className={`rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${member.isActive ? 'border border-red-200 text-red-700 dark:border-red-900 dark:text-red-300' : 'bg-emerald-700 text-white'}`}>{member.isActive ? t('adminDeactivateUser') : t('adminActivateUser')}</button>
                          </div>
                        </div>)}
                  </div>}
                </article>;
              })}
            </div>}
        {!loading && visibleCompanies.length > 0 && <footer className="flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">{t('adminShowingCompanies', { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, visibleCompanies.length), total: visibleCompanies.length })}</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold disabled:opacity-40 dark:border-slate-700"><ChevronLeft size={16} />{t('previous')}</button>
            <span className="px-2 text-sm font-semibold text-slate-500">{page} / {pageCount}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold disabled:opacity-40 dark:border-slate-700">{t('next')}<ChevronRight size={16} /></button>
          </div>
        </footer>}
      </section>
    </div>
  );
}
