"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { getLanguageLocale, useLanguage } from "@/contexts/LanguageContext";
import {
  APPLE_CLIENT_ID,
  GOOGLE_CLIENT_ID,
  isAppleCancel,
  prepareAppleSignIn,
  renderGoogleButton,
  type AppleCredential,
} from "@/lib/api/social-sign-in";
import { useTranslations } from "@/lib/i18n";

type SocialSignInProps = {
  disabled: boolean;
  onGoogle: (idToken: string) => void;
  onApple: (credential: AppleCredential) => void;
  onUnavailable: () => void;
};

export function SocialSignIn({ disabled, onGoogle, onApple, onUnavailable }: SocialSignInProps) {
  const { t } = useTranslations();

  if (!GOOGLE_CLIENT_ID && !APPLE_CLIENT_ID) return null;

  return (
    <div
      className={`grid gap-3 ${disabled ? "pointer-events-none opacity-50" : ""}`}
      inert={disabled}
    >
      <div className="flex items-center gap-3 text-xs uppercase tracking-[0.22em] text-gold-muted">
        <span className="h-px flex-1 bg-gold-dim/30" />
        {t("login.social.or")}
        <span className="h-px flex-1 bg-gold-dim/30" />
      </div>
      {GOOGLE_CLIENT_ID && <GoogleButton onToken={onGoogle} />}
      {APPLE_CLIENT_ID && <AppleButton onCredential={onApple} onUnavailable={onUnavailable} />}
    </div>
  );
}

function GoogleButton({ onToken }: { onToken: (idToken: string) => void }) {
  const { lang } = useLanguage();
  const parent = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const receive = useEffectEvent(onToken);

  useEffect(() => {
    // The page starts in English and turns to the saved language right after:
    // wait for that, so each script loads once, in the right one.
    const timer = window.setTimeout(() => {
      if (!parent.current) return;
      renderGoogleButton(parent.current, getLanguageLocale(lang), (token) => receive(token)).catch(() =>
        setFailed(true),
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [lang]);

  // Blocked or offline: the e-mail form above still works.
  return failed ? null : (
    <div ref={parent} className="mx-auto flex min-h-10 w-full max-w-[400px] justify-center [color-scheme:light]" />
  );
}

function AppleButton({
  onCredential,
  onUnavailable,
}: {
  onCredential: (credential: AppleCredential) => void;
  onUnavailable: () => void;
}) {
  const { lang } = useLanguage();
  const { t } = useTranslations();
  const [attempt, setAttempt] = useState(0);
  const signIn = useRef<(() => Promise<AppleCredential>) | null>(null);

  // A fresh nonce for every attempt.
  useEffect(() => {
    let current = true;
    signIn.current = null;
    const timer = window.setTimeout(() => {
      prepareAppleSignIn(getLanguageLocale(lang))
        .then((ready) => {
          if (current) signIn.current = ready;
        })
        .catch(() => {});
    }, 0);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [lang, attempt]);

  const open = async () => {
    if (!signIn.current) {
      onUnavailable();
      setAttempt((value) => value + 1);
      return;
    }
    try {
      onCredential(await signIn.current());
    } catch (error) {
      if (!isAppleCancel(error)) onUnavailable();
    } finally {
      setAttempt((value) => value + 1);
    }
  };

  return (
    <button
      type="button"
      onClick={open}
      className="mx-auto flex h-10 w-full max-w-[400px] items-center justify-center gap-2 rounded bg-white font-sans text-[15px] font-medium text-black transition-colors hover:bg-neutral-100"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-[18px] w-[18px] -translate-y-px">
        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
      </svg>
      {t("login.social.apple")}
    </button>
  );
}
