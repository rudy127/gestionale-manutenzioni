import "./globals.css";

export const metadata = {
  title: "Rudy Scopel · Gestionale",
  description: "Gestione clienti e manutenzioni",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="it">
      <head>

        <link rel="manifest" href="/manifest.json?v=2" crossOrigin="use-credentials" />

        <meta name="theme-color" content="#111827" />

        <link rel="apple-touch-icon" href="/rudy-icon-192.png?v=2" />

        <meta name="mobile-web-app-capable" content="yes" />

        <meta name="apple-mobile-web-app-capable" content="yes" />

      </head>

      <body>
        {children}
      </body>

    </html>
  );
}