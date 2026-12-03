/**
 * Znak Dvaput (dva prstena) kao loader.
 * - IntroSplash: na prvom ulasku u sesiju prstenovi dolaze sa strana, preklope se u logo, pa se ekran otvori.
 * - PageLoader: mali centrirani logo koji "diše" dok se stranica učitava (loading.tsx).
 * Sve je CSS (globals.css, .brand-*) pa radi i prije nego što se učita JavaScript.
 */

function Rings({ className }: { className?: string }) {
  return (
    // overflow visible: prstenovi se tokom animacije pomjeraju van viewBoxa i ne smiju se odsjeći
    <svg viewBox="0 0 32 32" fill="none" strokeWidth="3.5" overflow="visible" className={className} style={{ overflow: "visible" }} aria-hidden>
      <circle className="ring ring-left" cx="10" cy="16" r="8.25" />
      <circle className="ring ring-right" cx="22" cy="16" r="8.25" />
    </svg>
  );
}

// Ako je intro već viđen u ovoj sesiji, sakrij ga prije prvog iscrtavanja (bez treptaja)
const INTRO_SCRIPT = `try{if(sessionStorage.getItem("dvaput-intro"))document.documentElement.dataset.intro="seen";else sessionStorage.setItem("dvaput-intro","1")}catch(e){}`;

export function IntroScript() {
  return <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />;
}

export function IntroSplash() {
  return (
    <div className="brand-intro" aria-hidden>
      <div className="flex flex-col items-center gap-4">
        <Rings className="brand-intro-rings size-20 text-ink" />
        <span className="brand-intro-word text-2xl font-semibold tracking-[-0.04em]">dvaput</span>
      </div>
    </div>
  );
}

export function PageLoader({ className = "min-h-[60vh]" }: { className?: string }) {
  return (
    <div role="status" aria-label="Učitavanje" className={`brand-page-loader grid place-items-center ${className}`}>
      <Rings className="brand-pulse size-10 text-ink" />
    </div>
  );
}
