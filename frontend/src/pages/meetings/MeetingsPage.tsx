import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, CalendarClock, Check, ExternalLink, Link2, Plus, Video } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { useAuthStore } from '../../stores/auth.store';

type MeetingType = 'company' | 'platform';
type MeetingStatus = 'scheduled' | 'completed' | 'cancelled';
type Company = { id: string; name: string };
type Meeting = {
  _id: string;
  companyId: string | Company;
  type: MeetingType;
  title: string;
  description: string;
  startsAt: string;
  endsAt?: string;
  meetingUrl?: string;
  status: MeetingStatus;
};

const initialForm = {
  type: 'company' as MeetingType,
  companyId: '',
  title: '',
  description: '',
  startsAt: '',
  endsAt: '',
  meetingUrl: '',
};

export default function MeetingsPage() {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const isPlatformAdmin = user?.role === 'super_admin';
  const canManage = ['super_admin', 'owner', 'admin', 'manager'].includes(user?.role || '');
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [form, setForm] = useState(initialForm);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState('');
  const [linkDraft, setLinkDraft] = useState('');
  const [savingLink, setSavingLink] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadMeetings() {
    try {
      setMeetings(await api<Meeting[]>('/meetings'));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMeetings();
  }, []);

  useEffect(() => {
    if (!isPlatformAdmin) return;
    api<Company[]>('/companies/directory')
      .then(setCompanies)
      .catch((cause) => setError(cause instanceof Error ? cause.message : t('error')));
  }, [isPlatformAdmin]);

  const sortedMeetings = useMemo(
    () => [...meetings].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [meetings],
  );
  const dateLocale = i18n.language.startsWith('en') ? 'en-CM' : 'fr-FR';

  function companyName(meeting: Meeting) {
    if (typeof meeting.companyId === 'string') return '';
    return meeting.companyId?.name || '';
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  }

  async function createMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api('/meetings', {
        method: 'POST',
        body: JSON.stringify({
          type: form.type,
          ...(form.type === 'platform' ? { companyId: form.companyId } : {}),
          title: form.title.trim(),
          description: form.description.trim(),
          startsAt: new Date(form.startsAt).toISOString(),
          ...(form.endsAt ? { endsAt: new Date(form.endsAt).toISOString() } : {}),
          ...(form.meetingUrl.trim() ? { meetingUrl: form.meetingUrl.trim() } : {}),
        }),
      });
      setForm(initialForm);
      setFormOpen(false);
      setNotice(t('meetingCreated'));
      await loadMeetings();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(meeting: Meeting, status: MeetingStatus) {
    setError('');
    setNotice('');
    try {
      await api(`/meetings/${meeting._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(t(status === 'cancelled' ? 'meetingCancelled' : 'meetingCompleted'));
      await loadMeetings();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    }
  }

  function editMeetingLink(meeting: Meeting) {
    setEditingLinkId(meeting._id);
    setLinkDraft(meeting.meetingUrl || '');
    setError('');
    setNotice('');
  }

  async function saveMeetingLink(event: FormEvent<HTMLFormElement>, meeting: Meeting) {
    event.preventDefault();
    setSavingLink(true);
    setError('');
    setNotice('');
    try {
      await api(`/meetings/${meeting._id}/link`, {
        method: 'PATCH',
        body: JSON.stringify({ meetingUrl: linkDraft.trim() }),
      });
      setEditingLinkId('');
      setLinkDraft('');
      setNotice(t('meetingLinkSaved'));
      await loadMeetings();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('error'));
    } finally {
      setSavingLink(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">{t('meetings')}</p>
          <h1 className="mt-1 text-3xl font-black">{t('meetingsTitle')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">{t('meetingsIntro')}</p>
        </div>
        {canManage && <button type="button" onClick={() => setFormOpen((open) => !open)} className="inline-flex items-center gap-2 self-start rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"><Plus size={16} />{t('scheduleMeeting')}</button>}
      </header>

      {(error || notice) && <div role={error ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${error ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'}`}>{error || notice}</div>}

      <section className="rounded-2xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-900 dark:bg-teal-950">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-black text-white">?</span>
          <div className="min-w-0 flex-1">
            <h2 className="font-bold">{t('meetingGuideTitle')}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('meetingGuideIntro')}</p>
            <ol className="mt-4 grid gap-3 md:grid-cols-3">
              <li className="rounded-xl bg-white p-3 dark:bg-slate-900"><span className="text-xs font-bold uppercase text-teal-700">{t('meetingGuideStep1Label')}</span><p className="mt-1 text-sm">{t('meetingGuideStep1')}</p></li>
              <li className="rounded-xl bg-white p-3 dark:bg-slate-900"><span className="text-xs font-bold uppercase text-teal-700">{t('meetingGuideStep2Label')}</span><p className="mt-1 text-sm">{t('meetingGuideStep2')}</p></li>
              <li className="rounded-xl bg-white p-3 dark:bg-slate-900"><span className="text-xs font-bold uppercase text-teal-700">{t('meetingGuideStep3Label')}</span><p className="mt-1 text-sm">{t('meetingGuideStep3')}</p></li>
            </ol>
            <p className="mt-3 text-xs leading-5 text-slate-500">{t('meetingGuideProviders')}</p>
          </div>
        </div>
      </section>

      {formOpen && canManage && <form onSubmit={createMeeting} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
        <div className="sm:col-span-2"><h2 className="text-lg font-bold">{t('scheduleMeeting')}</h2><p className="mt-1 text-sm text-slate-500">{t('meetingFormIntro')}</p></div>
        {isPlatformAdmin && <label className="space-y-1.5 text-sm font-semibold">{t('meetingAudience')}<select className="field w-full" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as MeetingType, companyId: '' })}><option value="platform">{t('platformMeeting')}</option><option value="company">{t('internalMeeting')}</option></select></label>}
        {isPlatformAdmin && form.type === 'platform' && <label className="space-y-1.5 text-sm font-semibold">{t('meetingCompany')}<select required className="field w-full" value={form.companyId} onChange={(event) => setForm({ ...form, companyId: event.target.value })}><option value="">{t('selectCompany')}</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label>}
        <label className={`space-y-1.5 text-sm font-semibold ${!isPlatformAdmin || form.type === 'company' ? 'sm:col-span-2' : ''}`}>{t('meetingTitle')}<input required minLength={2} maxLength={160} className="field w-full" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
        <label className="space-y-1.5 text-sm font-semibold">{t('meetingStartsAt')}<input required type="datetime-local" className="field w-full" value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} /></label>
        <label className="space-y-1.5 text-sm font-semibold">{t('meetingEndsAt')}<input type="datetime-local" min={form.startsAt || undefined} className="field w-full" value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} /></label>
        <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">{t('meetingUrl')}<input type="url" pattern="https://.*" className="field w-full" value={form.meetingUrl} onChange={(event) => setForm({ ...form, meetingUrl: event.target.value })} placeholder="https://meet.google.com/..." /><span className="block text-xs font-normal text-slate-500">{t('meetingUrlHelp')}</span></label>
        <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">{t('description')}<textarea rows={3} maxLength={2000} className="field w-full resize-y" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <div className="flex flex-wrap gap-2 sm:col-span-2"><button disabled={saving} className="rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? t('loading') : t('saveMeeting')}</button><button type="button" onClick={() => { setFormOpen(false); setForm(initialForm); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold dark:border-slate-700">{t('cancel')}</button></div>
      </form>}

      {loading ? <div className="py-16 text-center text-sm text-slate-500">{t('loading')}</div> : sortedMeetings.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-slate-500 dark:border-slate-700"><CalendarCheck2 className="mx-auto mb-3 text-teal-700" /><p className="font-semibold">{t('noMeetings')}</p></div> : <div className="grid gap-4 lg:grid-cols-2">
        {sortedMeetings.map((meeting) => <article key={meeting._id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-start gap-3"><span className={`mt-0.5 rounded-xl p-2 ${meeting.type === 'platform' ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300' : 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300'}`}><Video size={18} /></span><div><span className="text-xs font-bold uppercase tracking-wide text-slate-500">{t(meeting.type === 'platform' ? 'platformMeeting' : 'internalMeeting')}{companyName(meeting) && ` • ${companyName(meeting)}`}</span><h2 className="mt-1 text-lg font-black">{meeting.title}</h2></div></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${meeting.status === 'scheduled' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : meeting.status === 'completed' ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>{t(`meetingStatus_${meeting.status}`)}</span></div>
          <p className="mt-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><CalendarClock size={16} className="shrink-0 text-teal-700" />{formatDate(meeting.startsAt)}{meeting.endsAt && ` – ${formatDate(meeting.endsAt)}`}</p>
          {meeting.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-500">{meeting.description}</p>}
          {editingLinkId === meeting._id && <form onSubmit={(event) => void saveMeetingLink(event, meeting)} className="mt-4 space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-4 dark:border-teal-900 dark:bg-teal-950">
            <label className="block space-y-1.5 text-sm font-semibold">{t('meetingUrl')}<input required type="url" pattern="https://.*" maxLength={500} autoFocus className="field w-full" value={linkDraft} onChange={(event) => setLinkDraft(event.target.value)} placeholder="https://meet.google.com/..." /><span className="block text-xs font-normal text-slate-500">{t('meetingLinkHelpQuick')}</span></label>
            <div className="flex flex-wrap gap-2"><button disabled={savingLink || !linkDraft.trim()} className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"><Check size={15} />{savingLink ? t('loading') : t('saveMeetingLink')}</button><button type="button" onClick={() => { setEditingLinkId(''); setLinkDraft(''); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold dark:border-slate-700">{t('cancel')}</button></div>
          </form>}
          <div className="mt-4 flex flex-wrap gap-2">
            {meeting.meetingUrl && <a href={meeting.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-3 py-2 text-sm font-bold text-white hover:bg-teal-700"><ExternalLink size={15} />{t('joinMeeting')}</a>}
            {meeting.status === 'scheduled' && editingLinkId !== meeting._id && <button type="button" onClick={() => editMeetingLink(meeting)} className="inline-flex items-center gap-2 rounded-xl border border-teal-200 px-3 py-2 text-sm font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-900 dark:text-teal-300 dark:hover:bg-teal-950"><Link2 size={15} />{meeting.meetingUrl ? t('changeMeetingLink') : t('addMeetingLink')}</button>}
            {canManage && meeting.status === 'scheduled' && <><button type="button" onClick={() => void updateStatus(meeting, 'completed')} className="rounded-xl border border-teal-200 px-3 py-2 text-sm font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-900 dark:text-teal-300 dark:hover:bg-teal-950">{t('markMeetingCompleted')}</button><button type="button" onClick={() => void updateStatus(meeting, 'cancelled')} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">{t('cancelMeeting')}</button></>}
            {!meeting.meetingUrl && meeting.status === 'scheduled' && <span className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-950"><Link2 size={14} />{t('meetingLinkMissing')}</span>}
          </div>
        </article>)}
      </div>}
    </div>
  );
}
