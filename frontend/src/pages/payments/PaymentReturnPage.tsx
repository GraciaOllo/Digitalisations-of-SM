import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, LoaderCircle, RefreshCw, WalletCards } from "lucide-react";
import { useTranslation } from "react-i18next";
import { api } from "../../lib/api";

type PublicPayment = {
  reference: string;
  orderId: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled";
};

const money = (amount: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

export default function PaymentReturnPage() {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const reference = params.get("reference") || "";
  const [payment, setPayment] = useState<PublicPayment | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    if (!reference) {
      setError(t("paymentReferenceMissing"));
      return;
    }
    setRefreshing(true);
    setError("");
    try {
      setPayment(await api<PublicPayment>(`/payments/public/${encodeURIComponent(reference)}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setRefreshing(false);
    }
  }, [reference, t]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!payment || payment.status !== "pending") return;
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(timer);
  }, [payment, refresh]);

  const paid = payment?.status === "paid";
  const failed = payment?.status === "failed" || payment?.status === "cancelled";
  const locale = i18n.language.startsWith("en") ? "en-CM" : "fr-CM";

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-9">
        <div className={`mx-auto grid h-16 w-16 place-items-center rounded-2xl ${paid ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : failed ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"}`}>
          {paid ? <CheckCircle2 size={30} /> : failed ? <CircleAlert size={30} /> : refreshing ? <LoaderCircle size={30} className="animate-spin" /> : <WalletCards size={30} />}
        </div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.18em] text-slate-400">Kôdo · Orange Money</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">{t(paid ? "paymentReturnPaid" : failed ? "paymentReturnFailed" : "paymentReturnPending")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">{t(paid ? "paymentReturnPaidHelp" : failed ? "paymentReturnFailedHelp" : "paymentReturnPendingHelp")}</p>

        {payment && (
          <dl className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4 text-left text-sm dark:bg-slate-950/60">
            <div className="flex justify-between gap-4"><dt className="text-slate-500">{t("amount")}</dt><dd className="font-black">{money(payment.amount, payment.currency, locale)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">{t("paymentReference")}</dt><dd className="font-mono text-xs font-bold">{payment.orderId}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">{t("status")}</dt><dd className="font-bold">{t(`paymentStatus_${payment.status}`)}</dd></div>
          </dl>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-left text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">{error}</p>}

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {!paid && (
            <button type="button" onClick={() => void refresh()} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 dark:bg-emerald-600">
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />{t("checkPaymentStatus")}
            </button>
          )}
          <Link to="/" className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">{t("closePaymentPage")}</Link>
        </div>
      </section>
    </main>
  );
}
