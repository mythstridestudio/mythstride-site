/**
 * Google and Apple sign-in in the browser. Both open the provider's own popup
 * and hand back an identity token; the API validates it and finds the same
 * account the app uses. Nothing here is secret: the ids are public.
 *
 * A provider without an id is simply not offered, because the button would
 * only fail: see docs/SOCIAL_SIGN_IN.md for what each one needs first.
 */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";
export const APPLE_CLIENT_ID = process.env.NEXT_PUBLIC_APPLE_CLIENT_ID?.trim() ?? "";

export type AppleCredential = { identityToken: string; nonce: string };

type GoogleIdentity = {
  accounts: {
    id: {
      initialize(options: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
        ux_mode: "popup";
      }): void;
      renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
    };
  };
};

type AppleIdentity = {
  auth: {
    init(options: {
      clientId: string;
      scope: string;
      redirectURI: string;
      nonce: string;
      usePopup: true;
    }): void;
    signIn(): Promise<{ authorization?: { id_token?: string } }>;
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
    AppleID?: AppleIdentity;
  }
}

const scripts = new Map<string, Promise<void>>();

function loadScript(src: string) {
  const known = scripts.get(src);
  if (known) return known;

  const loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // Forgotten, so opening the page again tries again.
      scripts.delete(src);
      script.remove();
      reject(new Error("The sign-in provider could not be loaded."));
    };
    document.head.append(script);
  });
  scripts.set(src, loading);
  return loading;
}

/** Google draws its own button, as its rules require. */
export async function renderGoogleButton(
  parent: HTMLElement,
  locale: string,
  onToken: (idToken: string) => void,
) {
  await loadScript("https://accounts.google.com/gsi/client");
  const identity = window.google?.accounts.id;
  if (!identity || !parent.isConnected) return;

  identity.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: ({ credential }) => {
      if (credential) onToken(credential);
    },
    ux_mode: "popup",
  });
  parent.replaceChildren();
  identity.renderButton(parent, {
    type: "standard",
    theme: "outline",
    size: "large",
    text: "continue_with",
    shape: "rectangular",
    logo_alignment: "center",
    // Google draws between 200 and 400 pixels.
    width: Math.round(Math.min(400, Math.max(200, parent.clientWidth))),
    locale: locale.replace("-", "_"),
  });
}

/**
 * Everything Apple needs, ready before the click: browsers only let a popup
 * open straight from it.
 */
export async function prepareAppleSignIn(locale: string): Promise<() => Promise<AppleCredential>> {
  await loadScript(
    `https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/${locale.replace("-", "_")}/appleid.auth.js`,
  );
  const auth = window.AppleID?.auth;
  if (!auth) throw new Error("Sign in with Apple is not available.");

  const nonce = newNonce();
  const hashed = await sha256Hex(nonce);

  return async () => {
    auth.init({
      clientId: APPLE_CLIENT_ID,
      scope: "email",
      redirectURI: `${window.location.origin}/login/`,
      // The API recomputes this from the raw nonce, as it does for the app.
      nonce: hashed,
      usePopup: true,
    });
    const identityToken = (await auth.signIn()).authorization?.id_token;
    if (!identityToken) throw new Error("Apple returned no identity token.");
    return { identityToken, nonce };
  };
}

/** Closing the popup is a change of mind, not an error to show. */
export function isAppleCancel(error: unknown) {
  const code = (error as { error?: unknown } | null)?.error;
  return code === "user_cancelled_authorize" || code === "popup_closed_by_user";
}

export function newNonce() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), hexByte).join("");
}

export async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), hexByte).join("");
}

function hexByte(byte: number) {
  return byte.toString(16).padStart(2, "0");
}
