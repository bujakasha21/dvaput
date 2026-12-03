"use client";

import { forwardRef, useState, type ComponentProps, type ReactNode } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Input } from "./ui";
import { cn } from "@/lib/utils";

/** Šifra sa dugmetom za prikaz (manje grešaka pri kucanju na mobitelu) */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<ComponentProps<"input">, "type">>(function PasswordInput({ className, ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input ref={ref} {...props} type={visible ? "text" : "password"} className={cn("pr-11", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Sakrij šifru" : "Prikaži šifru"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted transition-colors hover:text-ink"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
});

/** Istaknuta poruka o grešci iznad dugmeta forme (čitači ekrana je odmah pročitaju) */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="animate-fade-up flex items-start gap-2.5 border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
