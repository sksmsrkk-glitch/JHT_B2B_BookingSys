import type { Metadata } from "next";
import "./globals.css";
import "./tickets.css";
import {I18nProvider} from "@/components/i18n";

export const metadata: Metadata = {
  title: "Jung Ho Travel · Partner Desk",
  description: "정호여행사 파트너 상품 선택, 예약 접수와 운영 관리",
  icons: {
    icon: "/favicon.svg?v=jht-035",
    shortcut: "/favicon.svg?v=jht-035",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased"><I18nProvider>{children}</I18nProvider></body>
    </html>
  );
}
