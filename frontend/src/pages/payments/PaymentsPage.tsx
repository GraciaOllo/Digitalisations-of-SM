import { FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, CircleAlert, Copy, ExternalLink, LockKeyhole, MessageCircle, RefreshCw, ShieldCheck, WalletCards } from "lucide-react";
import { api } from "../../lib/api";
import { useAuthStore } from "../../stores/auth.store";

type PaymentSetup = {
  provider: "orange_money";
  configured: boolean;
  encryptionReady: boolean;
  apiBaseUrl: string;
  publicApiReady: boolean;
  frontendUrlReady: boolean;
};
type Receivable = {
  id: string;
  type: "invoice" | "order";
  number: string;
  customerName: string;
  total: number;
  amountDue: number;
  currency: string;
  createdAt: string;
};
type PaymentRecord = {
  id: string;
  targetType: "invoice" | "order";
  targetId: string;
  reference: string;
  orderId: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled";
  createdAt: string;
  transactionId?: string;
};
type PaymentData = {
  invoices: Receivable[];
  orders: Receivable[];
  payments: PaymentRecord[];
};
type Checkout = {
  reference: string;
  orderId: string;
  amount: number;
  currency: string;
  paymentUrl: string;
  status: string;
};

const money = (amount: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

export default function PaymentsPage() {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const canConfigure = user?.role === "owner" || user?.role === "admin";
  const [setup, setSetup] = useState<PaymentSetup | null>(null);
  const [data, setData] = useState<PaymentData>({ invoices: [], orders: [], payments: [] });
  const [credentials, setCredentials] = useState({ clientId: "", clientSecret: "", merchantKey: "" });
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);
  const [creatingCheckout, setCreatingCheckout] = useState("");
  const [checkingPaymentId, setCheckingPaymentId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const locale = i18n.language.startsWith("en") ? "en-CM" : "fr-CM";

  async function loadPage(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [setupData, receivableData] = await Promise.all([
        api<PaymentSetup>("/payments/configuration"),
        api<PaymentData>("/payments/receivables"),
      ]);
      setSetup(setupData);
      setData(receivableData);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      api<PaymentSetup>("/payments/configuration"),
      api<PaymentData>("/payments/receivables"),
    ])
      .then(([setupData, receivableData]) => {
        if (active) {
          setSetup(setupData);
          setData(receivableData);
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : t("error"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  async function saveCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSavingCredentials(true);
    try {
      await api("/payments/orange-money/configuration", {
        method: "PUT",
        body: JSON.stringify(credentials),
      });
      setCredentials({ clientId: "", clientSecret: "", merchantKey: "" });
      setNotice(t("paymentCredentialsSaved"));
      await loadPage(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setSavingCredentials(false);
    }
  }

  async function createCheckout(item: Receivable) {
    const key = `${item.type}:${item.id}`;
    setCreatingCheckout(key);
    setError("");
    setNotice("");
    setCheckout(null);
    try {
      const result = await api<Checkout>(`/payments/checkout/${item.type}/${item.id}`, {
        method: "POST",
      });
      setCheckout(result);
      await loadPage(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setCreatingCheckout("");
    }
  }

  async function copyCheckoutLink() {
    if (!checkout) return;
    try {
      await navigator.clipboard.writeText(checkout.paymentUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("paymentCopyFailed"));
    }
  }

  async function checkPayment(payment: PaymentRecord) {
    setCheckingPaymentId(payment.id);
    setError("");
    try {
      const result = await api<{ status: PaymentRecord["status"] }>(
        `/payments/public/${encodeURIComponent(payment.reference)}`,
      );
      setNotice(t(`paymentStatus_${result.status}`));
      await loadPage(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setCheckingPaymentId("");
    }
  }

  const receivables = [...data.invoices, ...data.orders];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="relative isolate overflow-hidden rounded-[30px] bg-[#101923] p-6 text-white shadow-[0_24px_70px_rgba(15,23,42,0.2)] sm:p-9">
        <div aria-hidden="true" className="absolute -right-10 -top-20 -z-10 h-72 w-72 rounded-full border border-orange-300/10" />
        <div aria-hidden="true" className="absolute bottom-0 right-0 -z-10 h-40 w-40 bg-gradient-to-tl from-orange-400/20 to-transparent blur-3xl" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-300/20 bg-orange-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-orange-100"><WalletCards size={15} />{t("paymentCenter")}</div>
            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{t("paymentCenterTitle")}</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300">{t("paymentCenterIntro")}</p>
          </div>
          <button type="button" onClick={() => void loadPage(true)} disabled={refreshing} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold transition hover:bg-white/10 disabled:opacity-50">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />{t("refresh")}
          </button>
        </div>
      </header>

      {error && <div role="alert" className="flex gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"><CircleAlert size={18} className="shrink-0" />{error}</div>}
      {notice && <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</div>}

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-orange-50 p-2.5 text-orange-600 dark:bg-orange-950/40 dark:text-orange-300"><MessageCircle size={20} /></span>
              <div><h2 className="text-lg font-black">{t("orangeMoneyBusiness")}</h2><p className="mt-1 text-sm text-slate-500">{t("orangeMoneyBusinessHelp")}</p></div>
            </div>
            <span className={`rounded-full px-3 py-1.5 text-xs font-black ${setup?.configured ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"}`}>
              {setup?.configured ? t("paymentProviderReady") : t("paymentProviderNotConnected")}
            </span>
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {[
              [t("paymentEncryption"), setup?.encryptionReady],
              [t("paymentPublicApi"), setup?.publicApiReady],
              [t("paymentReturnAddress"), setup?.frontendUrlReady],
            ].map(([label, ready]) => (
              <div key={String(label)} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold dark:bg-slate-950/60">
                {ready ? <CheckCircle2 size={15} className="text-emerald-600" /> : <CircleAlert size={15} className="text-amber-600" />}
                <span>{label}</span>
                <span className="ml-auto text-slate-500">{ready ? t("ready") : t("missing")}</span>
              </div>
            ))}
          </div>

          {canConfigure ? (
            <form onSubmit={(event) => void saveCredentials(event)} className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div className="mb-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
                <LockKeyhole size={15} className="mt-0.5 shrink-0" />{t("paymentCredentialsSecurity")}
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="space-y-1.5 text-sm font-semibold">{t("orangeClientId")}<input autoComplete="off" required className="field w-full" value={credentials.clientId} onChange={(event) => setCredentials((current) => ({ ...current, clientId: event.target.value }))} /></label>
                <label className="space-y-1.5 text-sm font-semibold">{t("orangeClientSecret")}<input autoComplete="new-password" type="password" required className="field w-full" value={credentials.clientSecret} onChange={(event) => setCredentials((current) => ({ ...current, clientSecret: event.target.value }))} /></label>
                <label className="space-y-1.5 text-sm font-semibold">{t("orangeMerchantKey")}<input autoComplete="off" type="password" required className="field w-full" value={credentials.merchantKey} onChange={(event) => setCredentials((current) => ({ ...current, merchantKey: event.target.value }))} /></label>
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-slate-500">{setup?.configured ? t("paymentCredentialsReplace") : t("paymentCredentialsNotSaved")}</p>
                <button type="submit" disabled={savingCredentials || !setup?.encryptionReady} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500">
                  <ShieldCheck size={16} />{savingCredentials ? t("validatingCredentials") : t("validateAndSave")}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:bg-slate-950/60 dark:text-slate-300">{t("paymentAskCompanyAdmin")}</p>
          )}
        </article>

        <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60 sm:p-6">
          <div className="flex items-center gap-2 font-black"><ShieldCheck size={18} className="text-emerald-700 dark:text-emerald-300" />{t("paymentFlowTitle")}</div>
          <ol className="mt-4 space-y-4 text-sm">
            {[t("paymentFlowOne"), t("paymentFlowTwo"), t("paymentFlowThree")].map((step, index) => (
              <li key={step} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-xs font-black text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-200">{index + 1}</span><span className="leading-5 text-slate-600 dark:text-slate-300">{step}</span></li>
            ))}
          </ol>
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{t("paymentProviderVerificationNote")}</p>
        </aside>
      </section>

      {checkout && (
        <section role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-black text-emerald-900 dark:text-emerald-100">{t("checkoutLinkReady")}</p><p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">{t("checkoutLinkAmount", { amount: money(checkout.amount, checkout.currency, locale), reference: checkout.orderId })}</p></div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyCheckoutLink()} className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm font-bold text-emerald-900 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"><Copy size={15} />{copied ? t("copied") : t("copyPaymentLink")}</button>
              <a href={checkout.paymentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"><ExternalLink size={15} />{t("openOrangeCheckout")}</a>
            </div>
          </div>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
          <div><h2 className="text-xl font-black">{t("amountsToCollect")}</h2><p className="mt-1 text-sm text-slate-500">{t("paymentReceivablesHelp")}</p></div>
          <span className="text-sm font-bold text-slate-500">{receivables.length} {t("documents")}</span>
        </div>
        {loading ? <div className="animate-pulse space-y-3 p-5"><div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" /><div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" /></div> : receivables.length === 0 ? (
          <div className="p-12 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800"><WalletCards size={22} /></div><p className="mt-3 font-bold">{t("noReceivables")}</p><p className="mt-1 text-sm text-slate-500">{t("noReceivablesHelp")}</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800"><tr><th className="px-5 py-3">{t("document")}</th><th className="px-5 py-3">{t("client")}</th><th className="px-5 py-3">{t("amountDue")}</th><th className="px-5 py-3">{t("date")}</th><th className="px-5 py-3 text-right">{t("actions")}</th></tr></thead>
              <tbody>{receivables.map((item) => {
                const key = `${item.type}:${item.id}`;
                return <tr key={key} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-5 py-4"><span className="font-bold">{item.number}</span><span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-500 dark:bg-slate-800">{t(item.type === "invoice" ? "invoiceTypeLabel" : "orderTypeLabel")}</span></td>
                  <td className="px-5 py-4">{item.customerName || "—"}</td>
                  <td className="px-5 py-4 font-black">{money(item.amountDue, item.currency, locale)}</td>
                  <td className="px-5 py-4 text-slate-500">{new Date(item.createdAt).toLocaleDateString(locale)}</td>
                  <td className="px-5 py-4 text-right"><button type="button" onClick={() => void createCheckout(item)} disabled={!setup?.configured || !setup.publicApiReady || !setup.frontendUrlReady || creatingCheckout === key} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-3 py-2 text-xs font-black text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-40">{creatingCheckout === key ? <RefreshCw size={14} className="animate-spin" /> : <WalletCards size={14} />}{t("createPaymentLink")}</button></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 p-5 dark:border-slate-800"><h2 className="text-xl font-black">{t("recentPayments")}</h2><p className="mt-1 text-sm text-slate-500">{t("recentPaymentsHelp")}</p></div>
        {data.payments.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">{t("noPaymentsYet")}</p> : <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.payments.map((payment) => <div key={payment.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-bold">{payment.orderId}</p><p className="mt-1 text-xs text-slate-500">{t(payment.targetType === "invoice" ? "invoiceTypeLabel" : "orderTypeLabel")} · {new Date(payment.createdAt).toLocaleString(locale)}</p></div>
            <div className="flex flex-wrap items-center gap-3"><span className="font-black">{money(payment.amount, payment.currency, locale)}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${payment.status === "paid" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : payment.status === "pending" ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{t(`paymentStatus_${payment.status}`)}</span>{payment.status === "pending" && <button type="button" onClick={() => void checkPayment(payment)} disabled={checkingPaymentId === payment.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold disabled:opacity-50 dark:border-slate-700">{checkingPaymentId === payment.id ? <RefreshCw size={13} className="animate-spin" /> : <RefreshCw size={13} />}{t("checkPaymentStatus")}</button>}</div>
          </div>)}
        </div>}
      </section>
    </div>
  );
}
