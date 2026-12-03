import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const code = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DIGISOL Voting",
  description: "Awards and company voting for DIGISOL GROUP",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${code.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-page font-sans text-ink">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            style: { borderRadius: 18, padding: "12px 16px", color: "#14163f", fontWeight: 500 },
            success: { iconTheme: { primary: "#10b981", secondary: "#fff" } },
            error: { duration: 6000, iconTheme: { primary: "#b91c1c", secondary: "#fff" } },
          }}
        />
      </body>
    </html>
  );
}
