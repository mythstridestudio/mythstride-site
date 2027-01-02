"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  commerceFailure, deleteAddress, listAddresses, lookupPostalCode, saveAddress,
  type AddressInput, type SavedAddress,
} from "@/lib/api/commerce";
import type { CommerceCopy } from "@/lib/commerce/copy";
import { digits, maskCep } from "@/lib/commerce/format";
import { Choice, Field, Notice } from "./ui";

const empty: AddressInput = {
  recipientName: "", postalCode: "", street: "", number: "", complement: "",
  district: "", city: "", state: "", isDefault: false,
};

/** Saved addresses plus the form. The CEP lookup only fills fields; everything stays editable. */
export default function AddressStep({ copy, token, selected, onSelect, defaultRecipient }: {
  copy: CommerceCopy;
  token: string;
  selected: SavedAddress | null;
  onSelect: (address: SavedAddress | null) => void;
  defaultRecipient: string;
}) {
  const [addresses, setAddresses] = useState<SavedAddress[] | null>(null);
  const [form, setForm] = useState<AddressInput | null>(null);
  const [editing, setEditing] = useState<string | undefined>();
  const [cepNote, setCepNote] = useState<{ text: string; tone: "info" | "error" | "success" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [badField, setBadField] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const lastCep = useRef("");
  const lookup = useRef<AbortController | null>(null);
  const numberInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    listAddresses(token).then((items) => {
      if (!live) return;
      setAddresses(items);
      if (items.length === 0) setForm({ ...empty, recipientName: defaultRecipient });
      else onSelect(items.find((x) => x.isDefault) ?? items[0]);
    }).catch(() => { if (live) { setAddresses([]); setError(copy.errors.generic); } });
    return () => { live = false; lookup.current?.abort(); };
    // Loaded once per session; the callbacks only seed the first selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const change = (patch: Partial<AddressInput>) => setForm((current) => current && { ...current, ...patch });

  async function cepChanged(value: string) {
    change({ postalCode: maskCep(value) });
    const cep = digits(value).slice(0, 8);
    if (cep.length !== 8 || cep === lastCep.current) return;
    lastCep.current = cep;
    lookup.current?.abort();
    const controller = new AbortController();
    lookup.current = controller;
    setCepNote({ text: copy.cepSearching, tone: "info" });
    try {
      const found = await lookupPostalCode(token, cep, controller.signal);
      if (controller.signal.aborted) return;
      setForm((current) => current && {
        ...current,
        street: found.street || current.street,
        district: found.district || current.district,
        city: found.city || current.city,
        state: found.state || current.state,
      });
      setCepNote({ text: copy.cepFound, tone: "success" });
      numberInput.current?.focus();
    } catch (caught) {
      if (controller.signal.aborted) return;
      const notFound = commerceFailure(caught).status === 404;
      setCepNote({ text: notFound ? copy.cepNotFound : copy.cepUnavailable, tone: "error" });
      // Let the same CEP be tried again after a passing failure.
      if (!notFound) lastCep.current = "";
    }
  }

  function open(address?: SavedAddress) {
    setEditing(address?.id);
    setForm(address ? { ...address, postalCode: maskCep(address.postalCode), complement: address.complement ?? "" }
      : { ...empty, recipientName: defaultRecipient });
    lastCep.current = address ? digits(address.postalCode) : "";
    setCepNote(null); setError(null); setBadField(undefined);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form || busy) return;
    setBusy(true); setError(null); setBadField(undefined);
    try {
      const saved = await saveAddress(token, form, editing);
      setAddresses(await listAddresses(token));
      setForm(null);
      onSelect(saved);
    } catch (caught) {
      const failure = commerceFailure(caught);
      setBadField(failure.field);
      setError(failure.field === "limit" ? copy.addressLimit : copy.addressError);
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    try {
      await deleteAddress(token, id);
      const items = await listAddresses(token);
      setAddresses(items);
      if (selected?.id === id) onSelect(items[0] ?? null);
      if (items.length === 0) open();
    } catch { setError(copy.errors.generic); }
  }

  if (!addresses) return <p role="status" className="text-sm text-text-secondary">{copy.loading}</p>;

  const field = (name: keyof AddressInput) => (badField === name ? copy.addressError : undefined);

  return <div className="grid gap-4">
    {!form && addresses.length > 0 && <fieldset className="grid gap-3">
      <legend className="mb-3 font-display text-lg text-gold-bright">{copy.savedAddresses}</legend>
      {addresses.map((item) => <div key={item.id} className="grid gap-1">
        <Choice name="address" checked={selected?.id === item.id} onSelect={() => onSelect(item)}>
          <span className="block font-semibold">{item.recipientName}</span>
          <span className="block break-words text-text-secondary">
            {item.street}, {item.number}{item.complement ? ` – ${item.complement}` : ""} · {item.district} ·{" "}
            {item.city}/{item.state} · {maskCep(item.postalCode)}
          </span>
        </Choice>
        <div className="flex gap-4 px-2 text-xs">
          <button type="button" className="min-h-9 text-gold-bright underline" onClick={() => open(item)}>{copy.editAddress}</button>
          <button type="button" className="min-h-9 text-text-muted underline" onClick={() => void remove(item.id)}>{copy.removeAddress}</button>
        </div>
      </div>)}
      <button type="button" className="button button--secondary" onClick={() => open()}>{copy.newAddress}</button>
    </fieldset>}

    {form && <form onSubmit={(event) => void submit(event)} className="grid gap-4 sm:grid-cols-6">
      <div className="sm:col-span-3">
        <Field label={copy.cep} inputMode="numeric" autoComplete="postal-code" required placeholder="00000-000"
          maxLength={9} value={form.postalCode} error={field("postalCode")}
          onChange={(e) => void cepChanged(e.target.value)} />
      </div>
      {cepNote && <div className="sm:col-span-6"><Notice tone={cepNote.tone}>{cepNote.text}</Notice></div>}
      <div className="sm:col-span-6">
        <Field label={copy.recipient} autoComplete="name" required maxLength={120} value={form.recipientName}
          error={field("recipientName")} onChange={(e) => change({ recipientName: e.target.value })} />
      </div>
      <div className="sm:col-span-6">
        <Field label={copy.street} autoComplete="address-line1" required maxLength={150} value={form.street}
          error={field("street")} onChange={(e) => change({ street: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <Field ref={numberInput} label={copy.number} required maxLength={20} value={form.number}
          error={field("number")} onChange={(e) => change({ number: e.target.value })} />
      </div>
      <div className="sm:col-span-4">
        <Field label={`${copy.complement} (${copy.optional})`} autoComplete="address-line2" maxLength={80}
          value={form.complement} error={field("complement")}
          onChange={(e) => change({ complement: e.target.value })} />
      </div>
      <div className="sm:col-span-3">
        <Field label={copy.district} required maxLength={100} value={form.district} error={field("district")}
          onChange={(e) => change({ district: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <Field label={copy.city} autoComplete="address-level2" required maxLength={100} value={form.city}
          error={field("city")} onChange={(e) => change({ city: e.target.value })} />
      </div>
      <div className="sm:col-span-1">
        <Field label={copy.state} autoComplete="address-level1" required maxLength={2} value={form.state}
          error={field("state")} onChange={(e) => change({ state: e.target.value.toUpperCase() })} />
      </div>
      <div className="flex flex-col gap-3 sm:col-span-6 sm:flex-row">
        <button className="button button--primary w-full" disabled={busy}>{busy ? copy.processing : copy.saveAddress}</button>
        {addresses.length > 0 && <button type="button" className="button button--secondary w-full"
          onClick={() => setForm(null)}>{copy.back}</button>}
      </div>
    </form>}
    {error && <Notice tone="error">{error}</Notice>}
  </div>;
}
