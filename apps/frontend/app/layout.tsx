import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/components/providers/query-provider";
import { Toaster } from "sonner";

const bodyFont = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

const monoFont = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Signal Lab Console",
  description: "Operations console for generating and inspecting observability signals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${bodyFont.variable} ${monoFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          {children}
          <Toaster
            expand
            richColors
            position="top-right"
            toastOptions={{
              classNames: {
                toast:
                  "rounded-[16px] border border-[color:var(--line-strong)] bg-[color:var(--surface-strong)] text-[color:var(--foreground)] shadow-[0_18px_44px_rgba(15,23,36,0.12)]",
              },
            }}
          />
        </QueryProvider>
      </body>
    </html>
  );
}
