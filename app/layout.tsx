import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jung Ho Travel · Partner Desk",
  description: "정호여행사 파트너 상품 선택, 예약 접수와 운영 관리",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
