import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIM Pesantren Darul Hikam",
  description: "Sistem Informasi Manajemen Pondok Pesantren Darul Hikam, Kebumen."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
