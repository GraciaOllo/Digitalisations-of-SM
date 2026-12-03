import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, FileText, Plus, ReceiptText, Trash2 } from "lucide-react";
import { api } from "../../lib/api";

type Customer = { _id: string; name: string; email?: string; phone?: string };
type RelatedInvoice = { _id: string; number: string; customerId?: { name?: string } };
type InvoiceItemInput = {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
};

const money = (amount: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(amount);

export default function InvoiceCreate() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedType = searchParams.get("type");
  const type =
    requestedType === "quote" || requestedType === "credit_note"
      ? requestedType
      : "invoice";
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<RelatedInvoice[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [relatedInvoiceId, setRelatedInvoiceId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("");
  const [items, setItems] = useState<InvoiceItemInput[]>([
    { description: "", quantity: 1, unitPrice: 0, taxRate: 19.25 },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    const requests: [Promise<Customer[]>, Promise<{ data: RelatedInvoice[] }> | null] = [
      api<Customer[]>("/invoicing/customers"),
      type === "credit_note"
        ? api<{ data: RelatedInvoice[] }>("/invoicing?type=invoice&limit=100")
        : null,
    ];

    Promise.all([
      requests[0],
      requests[1] ?? Promise.resolve({ data: [] }),
    ])
      .then(([customerData, invoiceData]) => {
        if (!active) return;
        setCustomers(customerData);
        setInvoices(invoiceData.data);
      })
      .catch((cause) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : t("error"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type, t]);

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    const tax = items.reduce(
      (sum, item) =>
        sum + (item.quantity * item.unitPrice * item.taxRate) / 100,
      0,
    );
    return {
      subtotal: Math.round(subtotal),
      tax: Math.round(tax),
      total: Math.round(subtotal + tax),
    };
  }, [items]);

  const locale = i18n.language.startsWith("en") ? "en-CM" : "fr-CM";
  const titleKey =
    type === "quote"
      ? "createQuote"
      : type === "credit_note"
        ? "createCreditNote"
        : "createInvoice";

  function updateItem(index: number, patch: Partial<InvoiceItemInput>) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!customerId) {
      setError(t("selectCustomerError"));
      return;
    }

    setSaving(true);
    try {
      const invoice = await api<{ _id: string }>("/invoicing", {
        method: "POST",
        body: JSON.stringify({
          type,
          customerId,
          dueDate: dueDate || undefined,
          notes: notes.trim() || undefined,
          terms: terms.trim() || undefined,
          relatedInvoiceId: relatedInvoiceId || undefined,
          items: items.map((item) => ({
            ...item,
            description: item.description.trim(),
          })),
        }),
      });
      navigate(`/billing/invoices/${invoice._id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-6 text-white shadow-xl sm:p-8">
        <Link
          to="/billing"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          {t("backToBilling")}
        </Link>
        <div className="mt-7 flex items-start gap-4">
          <div className="rounded-2xl bg-white/10 p-3 text-emerald-300">
            {type === "quote" ? <FileText size={24} /> : <ReceiptText size={24} />}
          </div>
          <div>
            <p className="text-sm font-semibold text-emerald-300">{t("billing")}</p>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">{t(titleKey)}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              {t("invoiceCreateIntro")}
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {error && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="mb-5">
              <h2 className="text-lg font-black">{t("documentInformation")}</h2>
              <p className="mt-1 text-sm text-slate-500">{t("documentInformationHelp")}</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm font-semibold sm:col-span-2">
                {t("client")}
                <select
                  required
                  className="field w-full"
                  value={customerId}
                  onChange={(event) => setCustomerId(event.target.value)}
                  disabled={loading}
                >
                  <option value="">{loading ? t("loading") : t("selectCustomer")}</option>
                  {customers.map((customer) => (
                    <option key={customer._id} value={customer._id}>{customer.name}</option>
                  ))}
                </select>
                <span className="block text-xs font-normal text-slate-500">
                  {customers.length === 0 && !loading
                    ? (
                      <>
                        {t("noCustomersCreateInvoice")}{" "}
                        <Link to="/customers" className="font-bold text-emerald-700 underline dark:text-emerald-300">
                          {t("addFirstCustomer")}
                        </Link>
                      </>
                    )
                    : t("selectCustomerHelp")}
                </span>
              </label>

              <label className="block space-y-1.5 text-sm font-semibold">
                {type === "quote" ? t("validUntil") : t("dueDate")}
                <input
                  type="date"
                  className="field w-full"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
                <span className="block text-xs font-normal text-slate-500">{t("dueDateHelp")}</span>
              </label>

              {type === "credit_note" && (
                <label className="block space-y-1.5 text-sm font-semibold">
                  {t("relatedInvoice")}
                  <select
                    className="field w-full"
                    value={relatedInvoiceId}
                    onChange={(event) => setRelatedInvoiceId(event.target.value)}
                  >
                    <option value="">{t("selectRelatedInvoice")}</option>
                    {invoices.map((invoice) => (
                      <option key={invoice._id} value={invoice._id}>
                        {invoice.number}{invoice.customerId?.name ? ` — ${invoice.customerId.name}` : ""}
                      </option>
                    ))}
                  </select>
                  <span className="block text-xs font-normal text-slate-500">{t("relatedInvoiceHelp")}</span>
                </label>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black">{t("itemsAndServices")}</h2>
                <p className="mt-1 text-sm text-slate-500">{t("invoiceItemsHelp")}</p>
              </div>
              <button
                type="button"
                onClick={() => setItems((current) => [...current, { description: "", quantity: 1, unitPrice: 0, taxRate: 19.25 }])}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-3 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
              >
                <Plus size={16} />
                {t("addLine")}
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {items.map((item, index) => (
                <div key={index} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{t("lineItem")} {index + 1}</span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        aria-label={`${t("removeLine")} ${index + 1}`}
                        onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <label className="block space-y-1.5 text-sm font-semibold sm:col-span-2 xl:col-span-4">
                      {t("description")}
                      <input
                        required
                        className="field w-full"
                        value={item.description}
                        onChange={(event) => updateItem(index, { description: event.target.value })}
                        placeholder={t("invoiceItemExample")}
                      />
                      <span className="block text-xs font-normal text-slate-500">{t("invoiceDescriptionHelp")}</span>
                    </label>
                    <label className="block space-y-1.5 text-sm font-semibold">
                      {t("quantity")}
                      <input
                        required
                        type="number"
                        min="0.01"
                        step="0.01"
                        className="field w-full"
                        value={item.quantity}
                        onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })}
                      />
                    </label>
                    <label className="block space-y-1.5 text-sm font-semibold">
                      {t("unitPrice")}
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        className="field w-full"
                        value={item.unitPrice}
                        onChange={(event) => updateItem(index, { unitPrice: Number(event.target.value) })}
                      />
                    </label>
                    <label className="block space-y-1.5 text-sm font-semibold">
                      {t("taxRateLabel")}
                      <div className="relative">
                        <input
                          required
                          type="number"
                          min="0"
                          step="0.01"
                          className="field w-full pr-9"
                          value={item.taxRate}
                          onChange={(event) => updateItem(index, { taxRate: Number(event.target.value) })}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
                      </div>
                      <span className="block text-xs font-normal text-slate-500">{t("taxRateHelp")}</span>
                    </label>
                    <div className="flex items-end justify-between border-t border-slate-200 pt-3 text-sm dark:border-slate-800 sm:col-span-2 xl:col-span-1">
                      <span className="font-semibold text-slate-500">{t("lineTotal")}</span>
                      <strong>{money(Math.round(item.quantity * item.unitPrice * (1 + item.taxRate / 100)), locale)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <h2 className="text-lg font-black">{t("additionalInformation")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("invoiceAdditionalInfoHelp")}</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm font-semibold">
                {t("notes")}
                <textarea className="field min-h-28 w-full resize-y" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={t("invoiceNotesExample")} />
              </label>
              <label className="block space-y-1.5 text-sm font-semibold">
                {t("terms")}
                <textarea className="field min-h-28 w-full resize-y" value={terms} onChange={(event) => setTerms(event.target.value)} placeholder={t("invoiceTermsExample")} />
              </label>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-black">{t("documentSummary")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("liveCalculationHelp")}</p>
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate-500">{t("subtotal")}</dt><dd className="font-bold">{money(totals.subtotal, locale)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">{t("tax")}</dt><dd className="font-bold">{money(totals.tax, locale)}</dd></div>
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex justify-between gap-3 text-base"><dt className="font-black">{t("total")}</dt><dd className="font-black text-emerald-700 dark:text-emerald-300">{money(totals.total, locale)}</dd></div>
              </div>
            </dl>
            {!customerId && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{t("invoiceSummarySelectClient")}</p>}
            <button type="submit" disabled={saving || loading || customers.length === 0} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? t("saving") : t("saveDocument")}
            </button>
            <Link to="/billing" className="mt-3 block rounded-xl px-4 py-2.5 text-center text-sm font-bold text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800">
              {t("cancel")}
            </Link>
          </section>
          <div className="rounded-2xl bg-emerald-50 p-4 text-sm leading-6 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <strong>{t("clearInvoiceTipTitle")}</strong>
            <p className="mt-1">{t("clearInvoiceTip")}</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
