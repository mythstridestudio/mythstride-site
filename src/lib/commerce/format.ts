export const money = (minor: number, locale = "pt-BR", currency = "BRL") =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(minor / 100);

export const dateTime = (value: string | null | undefined, locale = "pt-BR") =>
  value ? new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(new Date(value)) : "—";

export const digits = (value: string) => value.replace(/\D/g, "");

export const maskCep = (value: string) => {
  const d = digits(value).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export const maskCpf = (value: string) =>
  digits(value).slice(0, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");

/** A hint for the form only; the API validates again. */
export function isValidCpf(value: string) {
  const d = digits(value);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const check = (length: number) => {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(d[i]) * (length + 1 - i);
    return ((sum * 10) % 11) % 10 === Number(d[length]);
  };
  return check(9) && check(10);
}

/** "12,50" or "12.50" to 1250; null when it is not an amount. */
export function toMinor(value: string): number | null {
  const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
}

/** Only ever send the buyer to a secure page. */
export function safeHttpsUrl(value: string | null | undefined) {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** A stored instant shown in a datetime-local field, which speaks local time. */
export function toLocalInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** The order is waiting, but the provider never confirmed a charge to pay. */
export const chargeMissing = (payment: { method: string; pixCopyPaste: string | null; checkoutUrl: string | null }) =>
  !payment.checkoutUrl && !(payment.method === "pix" && payment.pixCopyPaste);
