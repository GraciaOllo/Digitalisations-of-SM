import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Search,
  WalletCards,
} from "lucide-react";
import { api } from "../../lib/api";

type Document = {
  _id: string;
  number: string;
  type: string;
  status: string;
  issueDate: string;
  dueDate?: string;
  total: number;
  customerId?: { name: string };
};
type DocumentResponse = {
  data: Document[];
  meta: { total: number; page: number; totalPages: number };
};

const money = (amount: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(amount);

const statusClass: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  sent: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
  draft: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  overdue: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300",
  partially_paid: "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  cancelled: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

export default function LiveBillingList() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [docs, setDocs] = useState<Document[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [refreshCount, setRefreshCount] = useState(0);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const selectedType = params.get("type") || "all";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const typeParam =
      selectedType === "quotes"
        ? "quote"
        : selectedType === "credit-notes"
          ? "credit_note"
          : selectedType === "invoices"
            ? "invoice"
            : "";
    const query = new URLSearchParams({ page: String(page), limit: "20" });
    if (typeParam) query.set("type", typeParam);

    api<DocumentResponse>(`/invoicing?${query.toString()}`)
      .then((response) => {
        if (!active) return;
        setDocs(response.data);
        setMeta(response.meta);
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
  }, [selectedType, page, refreshCount, t]);

  useEffect(() => {
    setPage(1);
    setStatusFilter("all");
  }, [selectedType]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return docs.filter((document) => {
      const matchesSearch = `${document.number} ${document.customerId?.name || ""}`
        .toLocaleLowerCase()
        .includes(query);
      return matchesSearch && (statusFilter === "all" || document.status === statusFilter);
    });
  }, [docs, search, statusFilter]);

  const statusOptions = [
    "all",
    "draft",
    "sent",
    "partially_paid",
    "paid",
    "overdue",
    "cancelled",
  ];
  const tabs = [
    ["all", t("all")],
    ["invoices", t("invoicesTab")],
    ["quotes", t("quotesTab")],
    ["credit-notes", t("creditNotesTab")],
  ];
  const locale = i18n.language.startsWith("en") ? "en-CM" : "fr-CM";
  const formattedDate = (date: string) =>
    new Date(date).toLocaleDateString(i18n.language.startsWith("en") ? "en-CM" : "fr-FR");
  const totalOnPage = docs.reduce((sum, document) => sum + document.total, 0);
  const paidOnPage = docs
    .filter((document) => document.status === "paid")
    .reduce((sum, document) => sum + document.total, 0);

  function changeType(type: string) {
    setParams(type === "all" ? {} : { type });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-300">{t("finance")}</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">{t("billing")}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">{t("billingIntro")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/billing/invoices/new?type=quote" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15">
              <FileText size={16} /> {t("createQuote")}
            </Link>
            <Link to="/billing/invoices/new?type=credit_note" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15">
              {t("createCreditNote")}
            </Link>
            <Link to="/billing/invoices/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400">
              <Plus size={17} /> {t("createInvoiceAction")}
            </Link>
          </div>
        </div>
      </header>

      <section aria-label={t("billingSummary")} className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-500">{t("totalDocuments")}</p>
            <span className="rounded-xl bg-blue-50 p-2 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"><FileText size={18} /></span>
          </div>
          <p className="mt-4 text-2xl font-black">{meta.total}</p>
          <p className="mt-1 text-xs text-slate-500">{t("documentsCountHelp")}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-500">{t("amountOnPage")}</p>
            <span className="rounded-xl bg-violet-50 p-2 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"><WalletCards size={18} /></span>
          </div>
          <p className="mt-4 text-2xl font-black">{money(totalOnPage, locale)}</p>
          <p className="mt-1 text-xs text-slate-500">{t("currentPageOnly")}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-500">{t("paidOnPage")}</p>
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><WalletCards size={18} /></span>
          </div>
          <p className="mt-4 text-2xl font-black">{money(paidOnPage, locale)}</p>
          <p className="mt-1 text-xs text-slate-500">{t("currentPageOnly")}</p>
        </article>
      </section>

      <nav aria-label={t("documentTypes")} className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([key, label]) => (
          <button
            type="button"
            key={key}
            onClick={() => changeType(key)}
            aria-pressed={selectedType === key}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
              selectedType === key
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t("searchDocuments")}</span>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("searchDocuments")}
              className="field w-full pl-10"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <span className="whitespace-nowrap">{t("filterByStatus")}</span>
            <select className="field min-w-40" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{status === "all" ? t("allStatuses") : t(status === "paid" ? "paidStatus" : status)}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => { setPage(1); setSearch(""); setStatusFilter("all"); }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw size={15} /> {t("clearFilters")}
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => setRefreshCount((count) => count + 1)} className="inline-flex items-center gap-2 font-bold">{t("retry")} <RefreshCw size={14} /></button>
          </div>
        )}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800">
              <tr>
                <th scope="col" className="px-4 py-4">{t("number")}</th>
                <th scope="col" className="px-4 py-4">{t("client")}</th>
                <th scope="col" className="px-4 py-4">{t("date")}</th>
                <th scope="col" className="px-4 py-4">{t("dueDate")}</th>
                <th scope="col" className="px-4 py-4">{t("amount")}</th>
                <th scope="col" className="px-4 py-4">{t("status")}</th>
                <th scope="col" className="px-4 py-4 text-right">{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }, (_, index) => (
                  <tr key={index} className="animate-pulse border-b border-slate-100 dark:border-slate-800">
                    <td colSpan={7} className="px-4 py-5"><div className="h-4 rounded bg-slate-100 dark:bg-slate-800" /></td>
                  </tr>
                ))
              ) : filtered.map((document) => (
                <tr key={document._id} className="border-b border-slate-100 transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-4 font-bold text-slate-900 dark:text-slate-100">{document.number}</td>
                  <td className="px-4 py-4">{document.customerId?.name || t("clientDeleted")}</td>
                  <td className="px-4 py-4 text-slate-500">{formattedDate(document.issueDate)}</td>
                  <td className="px-4 py-4 text-slate-500">{document.dueDate ? formattedDate(document.dueDate) : "—"}</td>
                  <td className="px-4 py-4 font-bold">{money(document.total, locale)}</td>
                  <td className="px-4 py-4">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${statusClass[document.status] || statusClass.draft}`}>
                      {t(document.status === "paid" ? "paidStatus" : document.status)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Link
                      to={`/billing/invoices/${document._id}`}
                      aria-label={`${t("view")} ${document.number}`}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 font-bold text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                    >
                      <Eye size={16} /> {t("view")}
                    </Link>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800"><FileText size={22} /></span>
                    <p className="mt-3 font-bold">{search || statusFilter !== "all" ? t("noMatchingDocuments") : t("noDocumentsFound")}</p>
                    <p className="mt-1 text-sm text-slate-500">{search || statusFilter !== "all" ? t("tryClearFilters") : t("createFirstDocument")}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">{t("pageOf", { page: meta.page, totalPages: Math.max(meta.totalPages, 1), total: meta.total })}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
            >
              <ArrowLeft size={15} /> {t("previous")}
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={loading || page >= meta.totalPages}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
            >
              {t("next")} <ArrowRight size={15} />
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
