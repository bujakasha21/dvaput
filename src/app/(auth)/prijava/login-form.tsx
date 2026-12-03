"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "@/lib/auth-client";
import { GoogleButton } from "@/components/google-button";
import { Button, Field, Input } from "@/components/ui";
import { FormAlert, PasswordInput } from "@/components/auth-fields";
import { fieldErrorsOf, loginSchema, type FieldErrors } from "@/lib/auth-schema";
import { AuthTransition, TRANSITION_MS } from "@/components/auth-transition";
import { wait } from "@/lib/utils";

type Props = { googleEnabled: boolean; callbackURL: string; oauthError: string | null };

export function LoginForm({ googleEnabled, callbackURL, oauthError }: Props) {
  const router = useRouter();
  const [error, setError] = useState<React.ReactNode>(oauthError);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<{ email: string; password: string }>>({});
  const [loading, setLoading] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setError(null);
    const parsed = loginSchema.safeParse({ email: String(data.get("email") ?? ""), password: String(data.get("password") ?? "") });
    if (!parsed.success) {
      setFieldErrors(fieldErrorsOf(parsed.error));
      return;
    }
    setFieldErrors({});
    setLoading(true);
    const { data: result, error } = await signIn.email({ email: parsed.data.email.toLowerCase(), password: parsed.data.password, rememberMe: true });
    if (error) {
      setLoading(false);
      if (error.status === 401 || error.status === 400) {
        // Ista poruka za nepostojeći nalog i pogrešnu šifru: ne otkrivamo ko je registrovan
        setFieldErrors({ email: " ", password: " " });
        setError(
          <>
            <p className="font-medium">Pogrešan email ili šifra.</p>
            <p className="mt-0.5 text-red-700/80">
              Provjeri podatke, <Link href="/zaboravljena-lozinka" className="underline underline-offset-4">resetuj šifru</Link> ili{" "}
              <Link href="/registracija" className="underline underline-offset-4">napravi nalog</Link>.
            </p>
          </>,
        );
      } else if (error.status === 429) setError("Previše pokušaja prijave. Sačekaj minutu pa pokušaj ponovo.");
      else setError(error.message ?? "Prijava nije uspjela. Pokušaj ponovo.");
      return;
    }
    setWelcome(result.user.name);
    try {
      router.prefetch(callbackURL);
      await wait(TRANSITION_MS);
    } finally {
      // Prijava je uspjela, pa preusmjeravamo i ako animacija zakaže
      router.push(callbackURL);
      router.refresh();
    }
  }

  return (
    <>
      {welcome !== null && <AuthTransition name={welcome} />}
      <h1 className="text-2xl font-semibold tracking-tight">Dobro došli nazad</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Prijavi se i nastavi gdje si stao/la.</p>
      <GoogleButton enabled={googleEnabled} callbackURL={callbackURL} />
      <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Email" error={fieldErrors.email?.trim() || undefined}>
          <Input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="ime@email.com" aria-invalid={Boolean(fieldErrors.email)} onInput={() => setFieldErrors((f) => ({ ...f, email: undefined }))} />
        </Field>
        <Field label="Šifra" error={fieldErrors.password?.trim() || undefined}>
          <PasswordInput name="password" autoComplete="current-password" placeholder="••••••••" aria-invalid={Boolean(fieldErrors.password)} onInput={() => setFieldErrors((f) => ({ ...f, password: undefined }))} />
        </Field>
        <div className="flex justify-end">
          <Link href="/zaboravljena-lozinka" className="text-[13px] text-muted hover:text-ink">
            Zaboravljena šifra?
          </Link>
        </div>
        {error && <FormAlert>{error}</FormAlert>}
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Prijavi se
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Nemaš račun?{" "}
        <Link href="/registracija" className="text-ink underline underline-offset-4">
          Registruj se
        </Link>
      </p>
    </>
  );
}
