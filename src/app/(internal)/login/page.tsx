"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ApiConfigurationError } from "@/lib/api/client";
import { describeLoginFailure, formatWait } from "@/lib/api/login-failure";
import { useAuth, type SignInRequest } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { getAssetPath } from "@/lib/assets";
import { useTranslations } from "@/lib/i18n";
import { ArrowRightIcon, ShieldIcon, SwordsIcon } from "@/components/Icons";
import { ForgotPasswordForm } from "./forgot-password-form";
import { SocialSignIn } from "./social-sign-in";

type LoginStatus =
  | "idle"
  | "loading"
  | "success"
  | "invalidCredentials"
  | "rateLimited"
  | "unreachable"
  | "socialFailed"
  | "accountConflict"
  | "appleEmailRequired"
  | "needsPlayer"
  | "serverError"
  | "configError"
  | "passwordResetSuccess";

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { t } = useTranslations();
  const { lang } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [view, setView] = useState<"login" | "forgotPassword">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<LoginStatus>("idle");
  const [waitSeconds, setWaitSeconds] = useState<number | null>(null);

  const isLoading = status === "loading";
  const isSuccess = status === "success" || status === "needsPlayer" || status === "passwordResetSuccess";
  const statusMessage: Partial<Record<LoginStatus, string>> = {
    success: t("login.messages.success"),
    invalidCredentials: t("login.messages.invalidCredentials"),
    rateLimited:
      waitSeconds === null
        ? t("login.messages.rateLimited")
        : t<string>("login.messages.rateLimitedFor").replace("{wait}", formatWait(waitSeconds, lang)),
    unreachable: t("login.messages.unreachable"),
    socialFailed: t("login.messages.socialFailed"),
    accountConflict: t("login.messages.accountConflict"),
    appleEmailRequired: t("login.messages.appleEmailRequired"),
    needsPlayer: t("login.messages.needsPlayer"),
    serverError: t("login.messages.serverError"),
    configError: t("login.messages.configError"),
    passwordResetSuccess: t("login.messages.passwordResetSuccess"),
  };
  const message = statusMessage[status];

  const handleBackFromForgotPassword = (resetEmail?: string) => {
    setView("login");

    if (resetEmail) {
      setEmail(resetEmail);
      setPassword("");
      setStatus("passwordResetSuccess");
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void enter({ with: "email", credentials: { email: email.trim().toLowerCase(), password } });
  };

  const enter = async (request: SignInRequest) => {
    setStatus("loading");

    try {
      const { requiresPlayerCreation } = await signIn(request);
      // Only the app creates players: without one the dashboard has nothing to show.
      if (requiresPlayerCreation) {
        setStatus("needsPlayer");
        return;
      }
      setStatus("success");
      router.replace("/dashboard");
    } catch (error) {
      if (error instanceof ApiConfigurationError && process.env.NODE_ENV === "development") {
        setStatus("configError");
        return;
      }

      const failure = describeLoginFailure(error, request.with);
      setWaitSeconds(failure.kind === "rateLimited" ? failure.retryAfterSeconds : null);
      setStatus(failure.kind);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-void px-4 py-6 sm:px-6 sm:py-10">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30"
        style={{ backgroundImage: `url('${getAssetPath("/images/optimized/hero-desktop.webp")}')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-void/90 via-void/76 to-void" />
      <div className="absolute inset-0 bg-stone-texture opacity-25" />
      <div className="pointer-events-none absolute inset-4 border border-gold-dim/20 md:inset-8" />

      <motion.section
        className="relative z-10 mx-auto flex min-h-[calc(100vh-5rem)] w-full min-w-0 max-w-6xl items-center justify-center"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.5, ease: [0.25, 0.4, 0.2, 1] }}
      >
        <div className="app-panel app-panel-compact rpg-card grid w-full min-w-0 max-w-5xl overflow-hidden md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="relative min-h-64 min-w-0 overflow-hidden border-b border-gold-dim/20 p-6 sm:min-h-72 sm:p-8 md:border-b-0 md:border-r">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-45"
              style={{ backgroundImage: `url('${getAssetPath("/images/optimized/aethron-scroll-bg.webp")}')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-void/35 via-void/74 to-void" />
            <div className="relative">
              <Link href="/" className="inline-flex items-center gap-2">
                <Image
                  src={getAssetPath("/images/optimized/app-icon.webp")}
                  alt=""
                  width={36}
                  height={36}
                  className="h-9 w-9 rounded-full"
                />
                <span className="font-display text-lg tracking-wider text-gold">
                  Myth<span className="text-gold-bright">Stride</span>
                </span>
              </Link>
              <div className="mt-12 max-w-sm sm:mt-16">
                <p className="text-xs uppercase tracking-[0.26em] text-fiery-orange">{t("login.kicker")}</p>
                <h1 className="rpg-heading mt-4 font-display text-3xl leading-tight text-gold-bright sm:text-4xl md:text-5xl">
                  {t("login.title")}
                </h1>
                <p className="rpg-copy mt-4 leading-relaxed text-text-secondary">
                  {t("login.description")}
                </p>
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
          {view === "forgotPassword" ? (
            <motion.div
              key="forgotPassword"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: [0.25, 0.4, 0.2, 1] }}
            >
              <ForgotPasswordForm onBackToLogin={handleBackFromForgotPassword} />
            </motion.div>
          ) : (
            <motion.form
              key="login"
              className="relative grid min-w-0 gap-5 p-6 sm:p-8"
              onSubmit={handleSubmit}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: [0.25, 0.4, 0.2, 1] }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                <ShieldIcon className="h-6 w-6" />
              </div>

              <label className="grid gap-2">
                <span className="text-xs uppercase tracking-[0.22em] text-gold-muted">{t("login.fields.email")}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="myth-input min-w-0 w-full text-sm"
                  autoComplete="email"
                  required
                  disabled={isLoading}
                />
              </label>

              <label className="grid gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs uppercase tracking-[0.22em] text-gold-muted">
                    {t("login.fields.password")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setView("forgotPassword");
                      setStatus("idle");
                    }}
                    className="text-xs text-gold-muted transition-colors hover:text-gold"
                    disabled={isLoading}
                  >
                    {t("login.actions.forgotPassword")}
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="myth-input min-w-0 w-full text-sm"
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                />
              </label>

              <button
                type="submit"
                className="button button--primary w-full min-w-0"
                disabled={isLoading}
              >
                <SwordsIcon className="h-4 w-4" />
                {isLoading ? t("login.actions.loading") : t("login.actions.submit")}
              </button>

              {message && (
                <p
                  className={`border px-4 py-3 text-sm leading-relaxed ${
                    isSuccess
                      ? "border-emerald/35 bg-emerald/10 text-text-primary"
                      : "border-hp-red/35 bg-hp-red/10 text-text-secondary"
                  }`}
                  role={isSuccess ? "status" : "alert"}
                >
                  {message}
                </p>
              )}

              <SocialSignIn
                disabled={isLoading}
                onGoogle={(idToken) => void enter({ with: "google", idToken })}
                onApple={(credential) => void enter({ with: "apple", credential })}
                onUnavailable={() => setStatus("socialFailed")}
              />

              <Link href="/en/#join" className="button button--secondary w-full min-w-0">
                {t("login.actions.waitlist")}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </motion.form>
          )}
          </AnimatePresence>
        </div>
      </motion.section>
    </main>
  );
}
