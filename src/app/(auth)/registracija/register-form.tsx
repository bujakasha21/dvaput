"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signUp } from "@/lib/auth-client";
import { checkField, fieldErrorsOf, registerSchema, type FieldErrors } from "@/lib/auth-schema";
import { GoogleButton } from "@/components/google-button";
import { FormAlert, PasswordInput } from "@/components/auth-fields";
import { AuthTransition, TRANSITION_MS } from "@/components/auth-transition";
import { Button, Field, Input } from "@/components/ui";
import { wait } from "@/lib/utils";

type Values = { name: string; email: string; password: string; confirm: string };
const EMPTY: Values = { name: "", email: "", password: "", confirm: "" };

export function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<Values>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({});
  const [formError, setFormError] = useState<React.ReactNode>(null);
  const [loading, setLoading] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);

  // Greška polja se pokazuje tek kad ga korisnik napusti (ili pošalje formu), a nestaje čim ga ispravi
  function validate(field: keyof Values, next: Values) {
    const message = field === "confirm" ? (next.confirm === "" ? "Ponovi šifru." : next.confirm !== next.password ? "Šifre se ne poklapaju." : undefined) : checkField(registerSchema, field, next[field]);
    setErrors((e) => ({ ...e, [field]: message }));
  }

  function bind(field: keyof Values) {
    return {
      name: field,
      value: values[field],
      "aria-invalid": Boolean(touched[field] && errors[field]),
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const next = { ...values, [field]: e.target.value };
        setValues(next);
        if (touched[field]) validate(field, next);
        // Ponovljena šifra prati promjenu prve
        if (field === "password" && touched.confirm) validate("confirm", next);
      },
      onBlur: () => {
        if (!values[field] && !touched[field]) return; // prazno polje kroz koje se samo prošlo tabom
        setTouched((t) => ({ ...t, [field]: true }));
        validate(field, values);
      },
    };
  }

  const shown = (field: keyof Values) => (touched[field] ? errors[field] : undefined);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrorsOf(parsed.error));
      setTouched({ name: true, email: true, password: true, confirm: true });
      setFormError("Provjeri označena polja.");
      return;
    }

    setLoading(true);
    const { data, error } = await signUp.email({ name: parsed.data.name, email: parsed.data.email, password: parsed.data.password });
    if (error) {
      setLoading(false);
      if (error.code === "USER_ALREADY_EXISTS" || error.status === 422) {
        setErrors((er) => ({ ...er, email: "Nalog s ovim emailom već postoji." }));
        setTouched((t) => ({ ...t, email: true }));
        setFormError(
          <>
            Već imaš nalog s ovim emailom.{" "}
            <Link href="/prijava" className="font-medium underline underline-offset-4">Prijavi se</Link>
          </>,
        );
      } else if (error.status === 429) setFormError("Previše pokušaja. Sačekaj minutu pa pokušaj ponovo.");
      else setFormError(error.message ?? "Registracija nije uspjela. Pokušaj ponovo.");
      return;
    }

    setWelcome(data?.user.name ?? parsed.data.name);
    try {
      router.prefetch("/moj-ormar");
      await wait(TRANSITION_MS);
    } finally {
      router.push("/moj-ormar");
      router.refresh();
    }
  }

  return (
    <>
      {welcome !== null && <AuthTransition name={welcome} />}
      <h1 className="text-2xl font-semibold tracking-tight">Napravi račun</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Objavi prvi oglas za manje od minute.</p>
      <GoogleButton enabled={googleEnabled} />
      <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Ime i prezime" error={shown("name")}>
          <Input {...bind("name")} autoComplete="name" autoCapitalize="words" placeholder="Ana Kovačević" maxLength={60} />
        </Field>
        <Field label="Email" error={shown("email")}>
          <Input {...bind("email")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="ime@email.com" maxLength={254} />
        </Field>
        <Field label="Šifra" hint="Najmanje 8 znakova, barem jedno slovo i jedan broj" error={shown("password")}>
          <PasswordInput {...bind("password")} autoComplete="new-password" placeholder="••••••••" maxLength={128} />
        </Field>
        <Field label="Ponovi šifru" error={shown("confirm")}>
          <PasswordInput {...bind("confirm")} autoComplete="new-password" placeholder="••••••••" maxLength={128} />
        </Field>
        {formError && <FormAlert>{formError}</FormAlert>}
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Registruj se
        </Button>
        <p className="text-center text-xs text-muted">
          Registracijom prihvataš{" "}
          <Link href="/uslovi" className="underline underline-offset-4 hover:text-ink">uslove korištenja</Link> i{" "}
          <Link href="/privatnost" className="underline underline-offset-4 hover:text-ink">politiku privatnosti</Link>.
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Već imaš račun?{" "}
        <Link href="/prijava" className="text-ink underline underline-offset-4">
          Prijavi se
        </Link>
      </p>
    </>
  );
}
