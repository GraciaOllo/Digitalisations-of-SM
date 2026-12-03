import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { api } from "../../lib/api";

type Customer = { _id: string; name: string };
type Item = {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
};
export default function InvoiceCreate() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const { t, i18n } = useTranslation();
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<Item[]>([
    { description: "", quantity: 1, unitPrice: 0, taxRate: 19.25 },
  ]);
  const [error, setError] = useState("");
  const type =
    params.get("type") === "quote"
      ? "quote"
      : params.get("type") === "credit_note"
        ? "credit_note"
        : "invoice";
  useEffect(() => {
    api<Customer[]>("/invoicing/customers")
      .then(setCustomers)
      .catch((e) => setError(e.message));
  }, []);
  function update(index: number, key: keyof Item, value: string) {
    setItems(
      items.map((item, i) =>
        i === index
          ? { ...item, [key]: key === "description" ? value : Number(value) }
          : item,
      ),
    );
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const result = await api<{ _id: string }>("/invoicing", {
        method: "POST",
        body: JSON.stringify({ type, customerId, items }),
      });
      nav(`/billing/invoices/${result._id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    }
  }
  const total = items.reduce(
    (sum, item) =>
      sum + item.quantity * item.unitPrice * (1 + item.taxRate / 100),
    0,
  );
  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/billing" className="rounded-lg p-2 hover:bg-slate-100">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
            {t("newDocument")}
          </p>
          <h1 className="text-3xl font-black">
            {type === "quote"
              ? t("createQuote")
              : type === "credit_note"
                ? t("createCreditNote")
                : t("createInvoice")}
          </h1>
        </div>
      </div>
      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <label className="label">{t("client")}</label>
        <p className="mt-1 text-xs text-slate-500">{t("invoiceCustomerHelp")}</p>
        <select
          required
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="field mt-2 w-full"
        >
          <option value="">{t("selectCustomer")}</option>
          {customers.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">{t("lines")}</h2>
          <button
            type="button"
            onClick={() =>
              setItems([
                ...items,
                { description: "", quantity: 1, unitPrice: 0, taxRate: 19.25 },
              ])
            }
            className="inline-flex items-center gap-1 text-sm font-bold text-emerald-600"
          >
            <Plus size={16} /> {t("addLine")}
          </button>
        </div>
        <p className="mb-4 text-sm leading-6 text-slate-500">{t("invoiceLineHelp")}</p>
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="grid items-start gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800 sm:grid-cols-[minmax(0,1fr)_110px_minmax(130px,0.8fr)_100px_32px]">
              <label className="space-y-1.5 text-xs font-semibold">{t("description")}
                <input required placeholder={t("lineDescriptionExample")} value={item.description} onChange={(e) => update(index, "description", e.target.value)} className="field w-full" />
                <span className="block font-normal text-slate-500">{t("lineDescriptionHelp")}</span>
              </label>
              <label className="space-y-1.5 text-xs font-semibold">{t("lineQuantity")}
                <input required type="number" min="1" step="1" value={item.quantity} onChange={(e) => update(index, "quantity", e.target.value)} className="field w-full" />
              </label>
              <label className="space-y-1.5 text-xs font-semibold">{t("lineUnitPrice")}
                <input required type="number" min="0" step="1" value={item.unitPrice} onChange={(e) => update(index, "unitPrice", e.target.value)} className="field w-full" />
              </label>
              <label className="space-y-1.5 text-xs font-semibold">{t("lineTax")}
                <input type="number" min="0" step="0.01" value={item.taxRate} onChange={(e) => update(index, "taxRate", e.target.value)} className="field w-full" />
                <span className="block font-normal text-slate-500">{t("lineTaxHelp")}</span>
              </label>
              <button
                type="button"
                title={t("delete")}
                aria-label={`${t("delete")} ${t("lines")} ${index + 1}`}
                disabled={items.length === 1}
                onClick={() => setItems(items.filter((_, i) => i !== index))}
                className="mt-6 flex h-10 items-center justify-center text-slate-400 disabled:opacity-30"
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end border-t border-slate-200 pt-4 text-lg font-black dark:border-slate-800">
          {t("estimatedTotal")}:{" "}
          {new Intl.NumberFormat(i18n.language === "en" ? "en-CM" : "fr-CM", {
            style: "currency",
            currency: "XAF",
            maximumFractionDigits: 0,
          }).format(total)}
        </div>
      </section>
      <div className="flex justify-end">
        <button className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white">
          {t("createDocument")}
        </button>
      </div>
    </form>
  );
}
