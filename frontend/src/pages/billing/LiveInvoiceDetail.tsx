import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard, Download, RefreshCw } from "lucide-react";
import { api } from "../../lib/api";
import { useAuthStore } from "../../stores/auth.store";
import WhatsAppShareButton from "../../components/WhatsAppShareButton";

type Invoice = {
  number: string;
  type: string;
  status: string;
  issueDate: string;
  dueDate?: string;
  subtotal: number;
  taxTotal: number;
  total: number;
  amountDue?: number;
  notes?: string;
  terms?: string;
  customerId?: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
    total: number;
  }[];
};

const money = (n: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(n);

export default function LiveInvoiceDetail() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const user = useAuthStore((state) => state.user);
  const canCollectPayment = ["owner", "admin", "accountant", "seller"].includes(user?.role || "");
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState("");
  const [companyWhatsApp, setCompanyWhatsApp] = useState("");
  const [creatingPayment, setCreatingPayment] = useState(false);

  useEffect(() => {
    if (id) {
      api<Invoice>(`/invoicing/${id}`)
        .then(setInvoice)
        .catch((e) => setError(e.message));
    }
    api<{ whatsappPhone?: string }>("/companies/current")
      .then((company) => setCompanyWhatsApp(company.whatsappPhone || ""))
      .catch(() => setCompanyWhatsApp(""));
  }, [id]);

  if (error)
    return <div className="rounded-xl bg-red-50 p-4 text-red-700">{error}</div>;
  if (!invoice)
    return (
      <div className="py-20 text-center text-slate-400">{t("loading")}</div>
    );

  async function createPaymentCheckout() {
    if (!id) return;
    setError("");
    setCreatingPayment(true);
    try {
      const checkout = await api<{ paymentUrl: string }>(`/payments/checkout/invoice/${id}`, {
        method: "POST",
      });
      window.location.assign(checkout.paymentUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setCreatingPayment(false);
    }
  }

  const handleDownload = () => {
    document.title = `${invoice.number} - ${t("downloadReceipt")}`;
    window.print();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="no-print flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/billing"
            aria-label={t("backToBilling")}
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{t(invoice.type === "credit_note" ? "creditNotesTab" : invoice.type === "quote" ? "quotesTab" : "invoicesTab")}</p>
            <h1 className="text-xl font-black sm:text-2xl">{invoice.number}</h1>
          </div>
        </div>
      </div>

      <article className="receipt-print rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-2xl font-black">
            Kôdo<span className="text-emerald-500">.</span>
            </div>
            <p className="mt-2 text-sm text-slate-500">{t("document")}</p>
            <h2 className="mt-1 text-xl font-black sm:text-2xl">{invoice.number}</h2>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${invoice.status === "paid" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : invoice.status === "overdue" ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>
              {t(invoice.status === "paid" ? "paidStatus" : invoice.status)}
            </span>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <Download size={16} />
              {t("downloadReceipt")}
            </button>
            {invoice.customerId?.phone && (
              <WhatsAppShareButton
                phone={invoice.customerId.phone}
                documentNumber={invoice.number}
                clientName={invoice.customerId.name}
                total={invoice.total}
                type="invoice"
              />
            )}
            {canCollectPayment && invoice.type === "invoice" && invoice.status !== "paid" && invoice.status !== "cancelled" && (invoice.amountDue ?? invoice.total) > 0 && (
              <button
                type="button"
                disabled={creatingPayment}
                onClick={() => void createPaymentCheckout()}
                className="no-print inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creatingPayment ? <RefreshCw size={16} className="animate-spin" /> : <CreditCard size={16} />}
                {creatingPayment ? t("startingPayment") : t("payWithOrangeMoney")}
              </button>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-950/60">
            <p className="label">{t("client")}</p>
            <p className="mt-1 font-bold">{invoice.customerId?.name || t("clientDeleted")}</p>
            <p className="text-sm text-slate-500">
              {invoice.customerId?.email}
            </p>
            <p className="text-sm text-slate-500">
              {invoice.customerId?.phone}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-950/60 sm:text-right">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
              <p className="text-slate-500">{t("number")}</p>
              <p className="mt-1 text-base font-black text-slate-900 dark:text-slate-100">
                {invoice.number}
              </p>
            </div>
            <p className="mt-3">
              {t("issueDate")} : {new Date(invoice.issueDate).toLocaleDateString(i18n.language === "en" ? "en-CM" : "fr-FR")}
            </p>
            {invoice.dueDate && (
              <p>
                {t("dueDate")} :{" "}
                {new Date(invoice.dueDate).toLocaleDateString(i18n.language === "en" ? "en-CM" : "fr-FR")}
              </p>
            )}
          </div>
        </div>

        <div className="mt-7 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800">
              <tr>
                <th scope="col" className="py-3">{t("description")}</th>
                <th scope="col" className="py-3 text-right">{t("quantityShort")}</th>
                <th scope="col" className="py-3 text-right">{t("unitShort")}</th>
                <th scope="col" className="py-3 text-right">{t("taxRateLabel")}</th>
                <th scope="col" className="py-3 text-right">{t("total")}</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, i) => (
                <tr key={i} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-4 font-medium">{item.description}</td>
                  <td className="py-4 text-right">{item.quantity}</td>
                  <td className="py-4 text-right">{money(item.unitPrice, i18n.language.startsWith("en") ? "en-CM" : "fr-CM")}</td>
                  <td className="py-4 text-right">{item.taxRate}%</td>
                  <td className="py-4 text-right font-bold">{money(item.total, i18n.language.startsWith("en") ? "en-CM" : "fr-CM")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ml-auto mt-6 max-w-sm space-y-3 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-950/60 sm:p-5">
          <div className="flex justify-between gap-4">
            <span>{t("subtotal")}</span>
            <span className="font-semibold">{money(invoice.subtotal, i18n.language.startsWith("en") ? "en-CM" : "fr-CM")}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>{t("tax")}</span>
            <span className="font-semibold">{money(invoice.taxTotal, i18n.language.startsWith("en") ? "en-CM" : "fr-CM")}</span>
          </div>
          <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-base dark:border-slate-800">
            <span>Total</span>
            <span className="font-black text-emerald-700 dark:text-emerald-300">{money(invoice.total, i18n.language.startsWith("en") ? "en-CM" : "fr-CM")}</span>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <p className="font-bold">{t("notes")}</p>
            <p className="mt-2">{invoice.notes}</p>
          </div>
        )}
        {invoice.terms && (
          <div className="mt-4 rounded-xl border border-slate-200 p-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <p className="font-bold">{t("terms")}</p>
            <p className="mt-2 whitespace-pre-wrap">{invoice.terms}</p>
          </div>
        )}

        <div className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800">
          <p>{t("receiptGenerated")} • {t("registrationNumber")}: {invoice.number}</p>
        </div>
      </article>

    </div>
  );
}
