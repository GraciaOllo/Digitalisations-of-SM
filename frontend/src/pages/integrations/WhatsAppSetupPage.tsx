import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Check, CircleHelp, LockKeyhole, MessageCircle, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuthStore } from "../../stores/auth.store";

type WhatsAppSetup = {
  status: "awaiting_platform_setup" | "connection_flow_pending";
  platformConfigured: boolean;
  metaAppConfigured: boolean;
  encryptionKeyConfigured: boolean;
  connected: boolean;
  canConnect: boolean;
  missingSettings: string[];
  invalidSettings: string[];
};

export default function WhatsAppSetupPage() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const [setup, setSetup] = useState<WhatsAppSetup | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api<WhatsAppSetup>("/companies/current/whatsapp/setup")
      .then((response) => {
        if (active) setSetup(response);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : t("error"));
      });
    return () => {
      active = false;
    };
  }, [t]);

  if (user?.role !== "owner" && user?.role !== "admin") {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        {t("whatsappSettingsDenied")}
      </div>
    );
  }

  const steps = [
    { title: t("whatsappStepMetaApp"), done: setup?.metaAppConfigured ?? false },
    { title: t("whatsappStepSecureStorage"), done: setup?.encryptionKeyConfigured ?? false },
    { title: t("whatsappStepConnectNumber"), done: setup?.connected ?? false },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-slate-900 dark:hover:text-white">
        <ArrowLeft size={16} />{t("backToDashboard")}
      </Link>

      <header className="relative isolate overflow-hidden rounded-[30px] bg-[#101923] p-6 text-white shadow-[0_24px_70px_rgba(15,23,42,0.2)] sm:p-9">
        <div aria-hidden="true" className="absolute -right-10 -top-20 -z-10 h-72 w-72 rounded-full border border-emerald-300/10" />
        <div aria-hidden="true" className="absolute bottom-0 right-0 -z-10 h-40 w-40 bg-gradient-to-tl from-emerald-400/20 to-transparent blur-3xl" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-300 text-slate-950">
            <MessageCircle size={27} />
          </div>
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-200">
              <ShieldCheck size={14} />{t("integrations")}
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{t("whatsappBusinessTitle")}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">{t("whatsappBusinessIntro")}</p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-xs font-bold text-amber-100">
              <span className="h-2 w-2 rounded-full bg-amber-300" />{t(setup?.connected ? "whatsappConnected" : "whatsappNotConnected")}
            </div>
          </div>
        </div>
      </header>

      {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</div>}

      {!setup && !error ? (
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="h-5 w-48 rounded bg-slate-100 dark:bg-slate-800" />
          <div className="mt-4 h-20 rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
      ) : setup && (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <article key={step.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className={`grid h-9 w-9 place-items-center rounded-xl text-sm font-black ${step.done ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800"}`}>
                  {step.done ? <Check size={17} /> : `0${index + 1}`}
                </div>
                <h2 className="mt-4 font-black">{step.title}</h2>
                <p className="mt-1 text-sm text-slate-500">{t(step.done ? "whatsappStepReady" : "whatsappStepWaiting")}</p>
              </article>
            ))}
          </section>

          <section className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-slate-100 p-2.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><LockKeyhole size={19} /></span>
                <div>
                  <h2 className="text-lg font-black">{t("whatsappPlatformSetupTitle")}</h2>
                  <p className="mt-1 text-sm leading-5 text-slate-500">{t("whatsappPlatformSetupHelp")}</p>
                </div>
              </div>

              {setup.missingSettings.length > 0 && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-100">{t("whatsappMissingSettings")}</p>
                  <ul className="mt-2 space-y-1.5">
                    {setup.missingSettings.map((setting) => <li key={setting} className="font-mono text-xs text-amber-800 dark:text-amber-200">{setting}</li>)}
                  </ul>
                </div>
              )}
              {setup.invalidSettings.length > 0 && (
                <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                  <p className="text-sm font-bold text-red-800 dark:text-red-200">{t("whatsappInvalidSettings")}</p>
                  {setup.invalidSettings.map((setting) => <p key={setting} className="mt-2 font-mono text-xs text-red-700 dark:text-red-300">{setting}</p>)}
                </div>
              )}
              {setup.platformConfigured && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                  {t("whatsappPlatformReady")}
                </div>
              )}

              <button type="button" disabled={!setup.canConnect} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-lg shadow-emerald-600/15 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none dark:disabled:bg-slate-700 dark:disabled:text-slate-400 sm:w-auto">
                <MessageCircle size={17} />{t(setup.canConnect ? "whatsappConnect" : "whatsappConnectNotReady")}
              </button>
              <p className="mt-3 text-xs leading-5 text-slate-500">{t("whatsappNoSecretsInBrowser")}</p>
            </article>

            <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/50 sm:p-6">
              <div className="flex items-center gap-2 text-sm font-black"><CircleHelp size={17} className="text-emerald-700 dark:text-emerald-300" />{t("whatsappWhatWillWorkTitle")}</div>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{t("whatsappWhatWillWorkHelp")}</p>
              <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                {t("whatsappLinkOnlyNotice")}
              </div>
            </aside>
          </section>
        </>
      )}
    </div>
  );
}
