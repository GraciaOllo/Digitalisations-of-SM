import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard, Download } from "lucide-react";
import { api } from "../../lib/api";
import WhatsAppShareButton from "../../components/WhatsAppShareButton";

type Invoice = {
  number: string;
  status: string;
  issueDate: string;
  dueDate?: string;
  subtotal: number;
  taxTotal: number;
  total: number;
  notes?: string;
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
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState("");
  const [companyWhatsApp, setCompanyWhatsApp] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [provider, setProvider] = useState<"orange" | "mtn">("orange");
  const [paymentPhone, setPaymentPhone] = useState("");
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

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

  async function simulatePayment() {
    if (!id || !paymentPhone.trim()) {
      setError(i18n.language.startsWith("en") ? "Enter a mobile money phone number." : "Saisissez un numéro mobile money.");
      return;
    }
    setError("");
    setProcessingPayment(true);
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    try {
      const updated = await api<Invoice>(`/invoicing/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "paid" }),
      });
      setInvoice(updated);
      setPaymentSuccess(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setProcessingPayment(false);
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
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <p className="text-sm text-slate-500">{t("document")}</p>
            <h1 className="text-2xl font-black">{invoice.number}</h1>
          </div>
        </div>
      </div>

      <div className="receipt-print rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-2xl font-black">
            Kôdo<span className="text-emerald-500">.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              {t(invoice.status === "paid" ? "paidStatus" : invoice.status)}
            </span>
            <button
              onClick={handleDownload}
              className="no-print inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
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
            {invoice.status !== "paid" && (
              <button
                type="button"
                onClick={() => { setPaymentSuccess(false); setPaymentOpen(true); }}
                className="no-print inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <CreditCard size={16} /> {t("pay")}
              </button>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="label">{t("client")}</p>
            <p className="font-bold">{invoice.customerId?.name}</p>
            <p className="text-sm text-slate-500">
              {invoice.customerId?.email}
            </p>
            <p className="text-sm text-slate-500">
              {invoice.customerId?.phone}
            </p>
          </div>
          <div className="text-sm sm:text-right">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
              <p className="text-slate-500">{t("registrationNumber")}</p>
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

        <table className="mt-8 w-full text-sm">
          <thead className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-800">
            <tr>
              <th className="py-3">{t("description")}</th>
              <th className="py-3 text-right">{t("quantityShort")}</th>
              <th className="py-3 text-right">{t("unitShort")}</th>
              <th className="py-3 text-right">{t("total")}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, i) => (
              <tr
                key={i}
                className="border-b border-slate-100 dark:border-slate-800"
              >
                <td className="py-3">{item.description}</td>
                <td className="py-3 text-right">{item.quantity}</td>
                <td className="py-3 text-right">{money(item.unitPrice, i18n.language === "en" ? "en-CM" : "fr-CM")}</td>
                <td className="py-3 text-right">{money(item.total, i18n.language === "en" ? "en-CM" : "fr-CM")}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <span>{t("subtotal")}</span>
            <span>{money(invoice.subtotal, i18n.language === "en" ? "en-CM" : "fr-CM")}</span>
          </div>
          <div className="flex justify-between">
            <span>TVA</span>
            <span>{money(invoice.taxTotal, i18n.language === "en" ? "en-CM" : "fr-CM")}</span>
          </div>
          <div className="flex justify-between text-base font-black">
            <span>Total</span>
            <span>{money(invoice.total, i18n.language === "en" ? "en-CM" : "fr-CM")}</span>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <p className="font-bold">{t("notes")}</p>
            <p className="mt-2">{invoice.notes}</p>
          </div>
        )}

        <div className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800">
          <p>{t("receiptGenerated")} • {t("registrationNumber")}: {invoice.number}</p>
        </div>
      </div>

      {paymentOpen && (
        <div className="no-print fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setPaymentOpen(false); }}>
          <section role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            {paymentSuccess ? (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">✓</div>
                <h2 className="mt-4 text-xl font-black">{i18n.language.startsWith("en") ? "Simulated payment successful" : "Paiement simulé réussi"}</h2>
                <p className="mt-2 text-sm text-slate-500">{i18n.language.startsWith("en") ? "The invoice has been marked as paid." : "La facture a été marquée comme payée."}</p>
                <button type="button" onClick={() => setPaymentOpen(false)} className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white">OK</button>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-black">{i18n.language.startsWith("en") ? "Simulate a mobile payment" : "Simuler un paiement mobile"}</h2>
                <p className="mt-1 text-sm text-slate-500">{i18n.language.startsWith("en") ? "No real money will be transferred. This demo updates the invoice status only." : "Aucun argent réel ne sera transféré. Cette démonstration met uniquement à jour le statut de la facture."}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button type="button" aria-pressed={provider === "orange"} onClick={() => setProvider("orange")} className={`rounded-xl border p-3 text-sm font-bold ${provider === "orange" ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950" : "border-slate-200 dark:border-slate-700"}`}>Orange Money</button>
                  <button type="button" aria-pressed={provider === "mtn"} onClick={() => setProvider("mtn")} className={`rounded-xl border p-3 text-sm font-bold ${provider === "mtn" ? "border-yellow-500 bg-yellow-50 text-yellow-700 dark:bg-yellow-950" : "border-slate-200 dark:border-slate-700"}`}>MTN MoMo</button>
                </div>
                <label className="mt-4 block space-y-1.5 text-sm font-semibold">{i18n.language.startsWith("en") ? "Mobile money number" : "Numéro Mobile Money"}<input type="tel" inputMode="tel" className="field w-full" value={paymentPhone} onChange={(event) => setPaymentPhone(event.target.value)} placeholder="+237 6XX XX XX XX" /></label>
                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-950"><div className="flex justify-between"><span>{i18n.language.startsWith("en") ? "Provider" : "Opérateur"}</span><strong>{provider === "orange" ? "Orange Money" : "MTN MoMo"}</strong></div><div className="mt-2 flex justify-between"><span>{i18n.language.startsWith("en") ? "Amount" : "Montant"}</span><strong>{money(invoice.total, i18n.language === "en" ? "en-CM" : "fr-CM")}</strong></div></div>
                {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
                <div className="mt-5 flex gap-3"><button type="button" onClick={() => setPaymentOpen(false)} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold dark:border-slate-700">{i18n.language.startsWith("en") ? "Cancel" : "Annuler"}</button><button type="button" disabled={processingPayment} onClick={() => void simulatePayment()} className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{processingPayment ? (i18n.language.startsWith("en") ? "Processing…" : "Traitement…") : (i18n.language.startsWith("en") ? "Confirm simulation" : "Confirmer la simulation")}</button></div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
