import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // E2E testovi pokreću drugi dev server (port 3100, test baza) pa mu treba zaseban build folder
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  poweredByHeader: false,
  // Osnovna sigurnosna zaglavlja za sve stranice
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
  // Stare engleske adrese → srpske
  async redirects() {
    return [
      ["/login", "/prijava"],
      ["/register", "/registracija"],
      ["/forgot-password", "/zaboravljena-lozinka"],
      ["/reset-password", "/nova-lozinka"],
      ["/dashboard/settings", "/moj-ormar/podesavanja"],
      ["/dashboard", "/moj-ormar"],
      ["/messages/:path*", "/poruke/:path*"],
      ["/listings/new", "/oglasi/novi"],
      ["/listings/:id/edit", "/oglasi/:id/uredi"],
      ["/listings/:id", "/oglasi/:id"],
      ["/users/:id", "/korisnici/:id"],
      // Potvrda kodom iz maila je ukinuta; stari linkovi iz mailova vode u ormar
      ["/potvrda", "/moj-ormar"],
    ].map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
