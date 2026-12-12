import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "실시간 가격 급락 특가 | 쿠팡·토스 최저가 트래커",
  description:
    "쿠팡 및 토스쇼핑 실시간 가격 급락 상품과 최근 30일 가격 변동 그래프를 한눈에 확인하세요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-[#f5f6f8] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
