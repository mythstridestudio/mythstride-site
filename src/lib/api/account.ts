import { apiFetch } from "./client";

const post = <T>(path: string, body: unknown, accessToken?: string) =>
  apiFetch<T>(path, {
    method: "POST",
    accessToken,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** Same account the app uses. The API sends a code that confirms the e-mail. */
export const registerAccount = (email: string, password: string, preferredLocale: string) =>
  post<unknown>("/api/auth/register", { email, password, passwordConfirm: password, preferredLocale });

export const verifyAccount = (email: string, codigo: string) =>
  post<unknown>("/api/auth/verify", { email, codigo });

export const resendVerificationCode = (email: string) => post<unknown>("/api/auth/resend-code", { email });

export const createPlayer = (accessToken: string, nome: string, sexo: 1 | 2) =>
  post<{ token?: string }>("/jogador", { nome, sexo }, accessToken);
