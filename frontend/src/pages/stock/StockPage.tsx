import { FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../../lib/api";
import {
  AlertTriangle,
  Package,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Product = {
  _id: string;
  name: string;
  sku?: string;
  category?: string;
  quantity: number;
  lowStockThreshold: number;
  unitPrice: number;
  unit: string;
};
type Stats = {
  productsCount: number;
  unitsCount: number;
  lowStockCount: number;
  inventoryValue: number;
};
const money = (n: number) =>
  new Intl.NumberFormat("fr-CM", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(n);

export default function StockPage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<Stats>({
    productsCount: 0,
    unitsCount: 0,
    lowStockCount: 0,
    inventoryValue: 0,
  });
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "",
    quantity: 0,
    lowStockThreshold: 5,
    unitPrice: 0,
  });
  const [error, setError] = useState("");
  const load = () => {
    api<Product[]>("/stock")
      .then(setProducts)
      .catch((e) => setError(e.message));
    api<Stats>("/stock/stats")
      .then(setStats)
      .catch((e) => setError(e.message));
  };
  useEffect(load, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/stock", { method: "POST", body: JSON.stringify(form) });
      setOpen(false);
      setForm({
        name: "",
        sku: "",
        category: "",
        quantity: 0,
        lowStockThreshold: 5,
        unitPrice: 0,
      });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"));
    }
  }
  async function adjust(id: string, direction: 1 | -1) {
    const promptText = direction === 1 ? t("addStockPrompt") : t("removeStockPrompt");
    const input = window.prompt(promptText, "1");
    if (input === null) return;
    const value = Number(input);
    if (!Number.isInteger(value) || value <= 0) {
      setError(t("stockQuantityError"));
      return;
    }
    try {
      setError("");
      await api(`/stock/${id}/adjust`, {
        method: "POST",
        body: JSON.stringify({ quantity: value * direction }),
      });
      load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("error"));
    }
  }
  const visible = products.filter((p) =>
    `${p.name} ${p.sku || ""} ${p.category || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const statCards: {
    label: string;
    value: string | number;
    Icon: LucideIcon;
  }[] = [
    [t("products"), stats.productsCount, Package],
    [t("unitsInStock"), stats.unitsCount, SlidersHorizontal],
    [t("lowStockLabel"), stats.lowStockCount, AlertTriangle],
    [t("inventoryValue"), money(stats.inventoryValue), Package],
  ].map(([label, value, Icon]) => ({
    label: label as string,
    value: value as string | number,
    Icon: Icon as LucideIcon,
  }));
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
            {t("operations")}
          </p>
          <h1 className="text-3xl font-black">{t("stock")}</h1>
          <p className="mt-1 text-slate-500">{t("stockIntro")}</p>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white"
        >
          <Plus size={17} /> {t("newProduct")}
        </button>
      </div>
      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <Icon className="mb-3 text-emerald-600" size={19} />
            <div className="text-2xl font-black">{value}</div>
            <div className="text-sm text-slate-500">{label}</div>
          </div>
        ))}
      </div>
      {open && (
        <form
          onSubmit={submit}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="sm:col-span-2">
            <h2 className="text-lg font-bold">{t("newProduct")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("stockFormIntro")}</p>
          </div>
          <label className="space-y-1.5 text-sm font-semibold">{t("productName")}
            <input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field w-full" placeholder={t("productNameExample")} />
          </label>
          <label className="space-y-1.5 text-sm font-semibold">{t("skuLabel")}
            <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="field w-full" placeholder="RIZ-25KG" />
            <span className="block text-xs font-normal leading-5 text-slate-500">{t("skuHelp")}</span>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">{t("category")} <span className="font-normal text-slate-400">({t("optionalField")})</span>
            <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="field w-full" placeholder={t("categoryExample")} />
            <span className="block text-xs font-normal text-slate-500">{t("categoryHelp")}</span>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">{t("initialQuantity")}
            <input type="number" min="0" step="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="field w-full" />
            <span className="block text-xs font-normal text-slate-500">{t("initialQuantityHelp")}</span>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">{t("alertThreshold")}
            <input type="number" min="0" step="1" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })} className="field w-full" />
            <span className="block text-xs font-normal text-slate-500">{t("alertThresholdHelp")}</span>
          </label>
          <label className="space-y-1.5 text-sm font-semibold">{t("unitPrice")}
            <input type="number" min="0" step="1" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} className="field w-full" />
            <span className="block text-xs font-normal text-slate-500">{t("unitPriceHelp")}</span>
          </label>
          <button type="submit" className="self-end rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white sm:col-span-2">
            {t("createProduct")}
          </button>
        </form>
      )}
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("searchProducts")}
          className="field w-full pl-10"
        />
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr>
              <th className="px-5 py-4">{t("product")}</th>
              <th className="px-5 py-4">{t("category")}</th>
              <th className="px-5 py-4">{t("quantity")}</th>
              <th className="px-5 py-4">{t("price")}</th>
              <th className="px-5 py-4 text-right">{t("movement")}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr
                key={p._id}
                className="border-b border-slate-100 dark:border-slate-800"
              >
                <td className="px-5 py-4">
                  <div className="font-bold">{p.name}</div>
                  <div className="text-xs text-slate-500">
                    {p.sku || t("noSku")}
                  </div>
                </td>
                <td className="px-5 py-4 text-slate-500">
                  {p.category || t("general")}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={
                      p.quantity <= p.lowStockThreshold
                        ? "font-bold text-amber-600"
                        : "font-semibold"
                    }
                  >
                    {p.quantity} {p.unit}
                  </span>
                </td>
                <td className="px-5 py-4 font-semibold">
                  {money(p.unitPrice)}
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    title={t("addStock")}
                    aria-label={`${t("addStock")} ${p.name}`}
                    onClick={() => adjust(p._id, 1)}
                    className="mr-2 rounded-lg bg-emerald-50 px-2 py-1 font-bold text-emerald-700"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    title={t("removeStock")}
                    aria-label={`${t("removeStock")} ${p.name}`}
                    onClick={() => adjust(p._id, -1)}
                    className="rounded-lg bg-red-50 px-2 py-1 font-bold text-red-700"
                  >
                    -
                  </button>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-16 text-center text-slate-400"
                >
                  {t("noProducts")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
