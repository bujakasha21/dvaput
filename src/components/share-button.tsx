"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** Dijeljenje oglasa: na mobitelu sistemski meni (Viber, WhatsApp…), inače kopira link */
export function ShareButton({ title, className }: { title: string; className?: string }) {
  async function share() {
    const url = window.location.href.split("?")[0];
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link je kopiran");
      }
    } catch {
      // korisnik je zatvorio meni za dijeljenje
    }
  }
  return (
    <button type="button" onClick={share} aria-label="Podijeli oglas" className={cn("grid size-12 shrink-0 place-items-center border border-line transition-colors hover:border-ink", className)}>
      <Share2 className="size-4 stroke-[1.75]" />
    </button>
  );
}
