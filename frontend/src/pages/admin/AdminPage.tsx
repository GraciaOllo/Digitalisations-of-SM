import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Building2, CalendarCheck2, Mail, MessageCircle, Phone, Search, ShieldCheck, Users, Pencil, Save, Ban, Check } from 'lucide-react';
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
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingCompanyId, setEditingCompanyId] = useState('');
  const [companyDraft, setCompanyDraft] = useState<Partial<Company>>({});
  const [savingCompany, setSavingCompany] = useState(false);
  const [expandedUsersId, setExpandedUsersId] = useState('');
  const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingUserId, setSavingUserId] = useState('');

  async function reloadCompanies() {
    setCompanies(await api<Company[]>('/companies/admin/directory'));
  }

  useEffect(() => {
    if (user?.role !== 'super_admin') {
      setLoading(false);
      return;
    }
    let active = true;
    api<Company[]>('/companies/admin/directory')
      .then((data) => {
        if (active) setCompanies(data);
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
  const visibleCompanies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return companies.filter((company) => {
      const matchesSearch = !query || [
        company.name, company.email, company.phone, company.whatsappPhone,
        company.rccmNumber, company.taxpayerId, company.legalForm,
      ].some((value) => value.toLocaleLowerCase().includes(query));
      const matchesFilter = filter === 'all'
        || (filter === 'active' && company.isActive)
        || (filter === 'inactive' && !company.isActive)
        || (filter === 'incomplete' && (!company.rccmNumber || !company.taxpayerId || !company.legalForm));
      return matchesSearch && matchesFilter;
    });
  }, [companies, filter, search]);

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
    try {
      await api(`/companies/admin/${company.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextIsActive }),
      });
      await reloadCompanies();
      setNotice(t(nextIsActive ? 'adminCompanyReactivated' : 'adminCompanySuspended'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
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
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-slate-950 via-slate-800 to-teal-800 p-6 text-white shadow-lg lg:flex-row lg:items-end lg:justify-between lg:p-8">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-200"><ShieldCheck size={17} />{t('adminPlatformLabel')}</div>
          <h1 className="mt-2 text-3xl font-black">{t('adminTitle')}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200">{t('adminIntro')}</p>
        </div>
        <Link to="/meetings" className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-teal-900 hover:bg-teal-50">
          <CalendarCheck2 size={17} />{t('adminScheduleSupport')}
        </Link>
      </header>

      {error && <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</div>}
      {notice && <div role="status" className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:bg-teal-950 dark:text-teal-200">{notice}</div>}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm text-slate-500"><Building2 size={17} />{t('adminTotalCompanies')}</div>
          <p className="mt-2 text-3xl font-black">{companies.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm text-slate-500"><Users size={17} />{t('adminActiveCompanies')}</div>
          <p className="mt-2 text-3xl font-black">{companies.filter((company) => company.isActive).length}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950">
          <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-200"><ShieldCheck size={17} />{t('adminNeedsFollowUp')}</div>
          <p className="mt-2 text-3xl font-black text-amber-900 dark:text-amber-100">{incompleteCount}</p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-black">{t('adminDirectoryTitle')}</h2>
            <p className="mt-1 text-sm text-slate-500">{t('adminDirectoryHelp')}</p>
          </div>
          <label className="relative block w-full lg:max-w-sm">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="field w-full pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('adminSearchCompanies')} />
          </label>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('adminFilterCompanies')}>
          {filters.map((item) => <button key={item.value} type="button" onClick={() => setFilter(item.value)} aria-pressed={filter === item.value} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${filter === item.value ? 'bg-teal-800 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}>{item.label}</button>)}
        </div>

        {loading ? <div className="rounded-2xl border border-slate-200 py-14 text-center text-sm text-slate-500 dark:border-slate-800">{t('loading')}</div>
          : visibleCompanies.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center text-sm text-slate-500 dark:border-slate-700">{t('adminNoCompanies')}</div>
            : <div className="grid gap-4 xl:grid-cols-2">
              {visibleCompanies.map((company) => {
                const missing = [
                  !company.rccmNumber && t('rccmNumber'),
                  !company.taxpayerId && t('taxpayerId'),
                  !company.legalForm && t('legalForm'),
                ].filter(Boolean);
                const whatsapp = whatsappLink(company.whatsappPhone || company.phone);
                return <article key={company.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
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
                    <button type="button" onClick={() => void toggleCompanyStatus(company)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold ${company.isActive ? 'border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950' : 'border-emerald-200 text-emerald-800 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950'}`}>{company.isActive ? <><Ban size={14} />{t('adminSuspend')}</> : <><Check size={14} />{t('adminReactivate')}</>}</button>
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
                          <div><p className="text-sm font-bold">{member.firstName} {member.lastName}</p><p className="text-xs text-slate-500">{member.email} · {member.isActive ? t('adminStatusActive') : t('adminStatusInactive')}</p></div>
                          <div className="flex flex-wrap gap-2">
                            <select aria-label={t('role')} className="field py-1.5 text-xs" value={member.role} disabled={savingUserId === member._id} onChange={(event) => void updateUser(member, { role: event.target.value })}>{companyRoles.map((role) => <option key={role} value={role}>{t(`userRole_${role}`)}</option>)}</select>
                            <button type="button" disabled={savingUserId === member._id} onClick={() => void updateUser(member, { isActive: !member.isActive })} className={`rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${member.isActive ? 'border border-red-200 text-red-700 dark:border-red-900 dark:text-red-300' : 'bg-emerald-700 text-white'}`}>{member.isActive ? t('adminDeactivateUser') : t('adminActivateUser')}</button>
                          </div>
                        </div>)}
                  </div>}
                </article>;
              })}
            </div>}
      </section>
    </div>
  );
}
