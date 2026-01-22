import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Web3Provider } from "@/components/providers/Web3Provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "VeriEscrow - Decentralized Crowdfunding Protocol",
  description: "Milestone-based crowdfunding with dispute resolution on Ethereum",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans`}>
        <Web3Provider>
        <div className="min-h-screen">
          <header className="border-b border-border">
            <div className="container mx-auto px-4 py-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-success">VeriEscrow</h1>
                <nav className="flex gap-6">
                  <a href="/" className="hover:text-success transition-colors">
                    Home
                  </a>
                  <a href="/campaigns" className="hover:text-success transition-colors">
                    Campaigns
                  </a>
                  <a href="/create" className="hover:text-success transition-colors">
                    Create
                  </a>
                </nav>
              </div>
            </div>
          </header>
          <main className="container mx-auto px-4 py-8">
            {children}
          </main>
          <footer className="border-t border-border mt-16">
            <div className="container mx-auto px-4 py-6 text-center text-slate-500">
              <p>TrustGraph Protocol - Decentralized Milestone-Based Crowdfunding</p>
            </div>
          </footer>
        </div>
        </Web3Provider>
      </body>
    </html>
  );
}
