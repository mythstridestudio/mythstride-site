"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { createPlayer, registerAccount, resendVerificationCode, verifyAccount } from "@/lib/api/account";
import type { Participant } from "@/lib/api/commerce";
import type { CommerceCopy } from "@/lib/commerce/copy";
import { Choice, Field, Notice } from "./ui";

/** Sign in, create the account, confirm the e-mail and create the runner: only what is still missing. */
export default function CheckoutAccount({ copy, locale, participant, onChanged }: {
  copy: CommerceCopy;
  locale: string;
  participant: Participant | null;
  onChanged: () => void;
}) {
  const { token, login, adoptToken } = useAuth();
  const [mode, setMode] = useState<"signin" | "register" | "verify">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [sex, setSex] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const address = (token ? participant?.email ?? "" : email).trim().toLowerCase();

  async function run(action: () => Promise<void>, failure: string) {
    if (busy) return;
    setBusy(true); setError(null); setInfo(null);
    try { await action(); }
    catch { setError(failure); }
    finally { setBusy(false); }
  }

  const submit = (action: () => Promise<void>, failure: string) => (event: FormEvent) => {
    event.preventDefault();
    void run(action, failure);
  };

  const resend = () => run(async () => {
    await resendVerificationCode(address);
    setInfo(copy.codeSent);
  }, copy.accountFailed);

  const codeForm = (after: () => Promise<void>) => <form className="grid gap-4" onSubmit={submit(async () => {
    await verifyAccount(address, code.trim());
    await after();
  }, copy.accountFailed)}>
    <Field label={copy.code} inputMode="numeric" autoComplete="one-time-code" required maxLength={10}
      value={code} onChange={(e) => setCode(e.target.value)} />
    <button className="button button--primary w-full" disabled={busy}>{copy.confirmCode}</button>
    <button type="button" className="text-sm text-gold-bright underline" disabled={busy} onClick={() => void resend()}>
      {copy.resendCode}
    </button>
  </form>;

  let body;
  if (token && participant && !participant.emailVerified) {
    body = <>
      <Notice>{copy.verifyNeeded}</Notice>
      {codeForm(async () => onChanged())}
    </>;
  } else if (token) {
    body = <form className="grid gap-4" onSubmit={submit(async () => {
      const result = await createPlayer(token, name.trim(), sex);
      if (result.token) await adoptToken(result.token);
      onChanged();
    }, copy.nameTaken)}>
      <p className="text-sm text-text-secondary">{copy.playerIntro}</p>
      <Field label={copy.playerName} required minLength={3} maxLength={30} value={name}
        onChange={(e) => setName(e.target.value)} />
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-2 text-sm">{copy.sex}</legend>
        <Choice name="sex" checked={sex === 1} onSelect={() => setSex(1)}>{copy.male}</Choice>
        <Choice name="sex" checked={sex === 2} onSelect={() => setSex(2)}>{copy.female}</Choice>
      </fieldset>
      <button className="button button--primary w-full" disabled={busy}>{copy.createPlayer}</button>
    </form>;
  } else if (mode === "verify") {
    body = codeForm(async () => { await login({ email: address, password }); });
  } else {
    const registering = mode === "register";
    body = <>
      <div className="grid grid-cols-2 gap-2">
        {(["signin", "register"] as const).map((item) => <button key={item} type="button"
          aria-pressed={mode === item} onClick={() => { setMode(item); setError(null); }}
          className={`min-h-11 rounded-xl border px-3 text-sm ${mode === item
            ? "border-gold-bright text-gold-bright" : "border-gold-dim/45 text-text-secondary"}`}>
          {item === "signin" ? copy.signIn : copy.createAccount}
        </button>)}
      </div>
      <form className="grid gap-4" onSubmit={submit(async () => {
        if (!registering) { await login({ email: address, password }); return; }
        if (password !== confirm) { setError(copy.passwordMismatch); return; }
        await registerAccount(address, password, locale);
        setMode("verify"); setInfo(copy.codeSent);
      }, registering ? copy.accountFailed : copy.loginFailed)}>
        <Field label={copy.email} type="email" autoComplete="email" required maxLength={150} value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <Field label={copy.password} type="password" required minLength={registering ? 8 : undefined} maxLength={25}
          autoComplete={registering ? "new-password" : "current-password"}
          hint={registering ? copy.passwordHint : undefined}
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {registering && <Field label={copy.passwordConfirm} type="password" autoComplete="new-password" required
          maxLength={25} value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        <button className="button button--primary w-full" disabled={busy}>
          {busy ? copy.processing : registering ? copy.sendCode : copy.signIn}
        </button>
      </form>
    </>;
  }

  return <div className="grid gap-4">
    <p className="text-sm text-text-secondary">{copy.accountIntro}</p>
    {info && <Notice tone="success">{info}</Notice>}
    {error && <Notice tone="error">{error}</Notice>}
    {body}
  </div>;
}
