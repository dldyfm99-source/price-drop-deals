import type { Metadata, Viewport } from "next";
import { Jua } from "next/font/google";
import "./globals.css";

const jua = Jua({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-jua",
  display: "swap",
});

export const metadata: Metadata = {
  title: "하린하린픽 실시간 특가 | 펠트 감성 쿠팡·토스 최저가 트래커",
  description:
    "하린하린픽이 30분마다 찾아오는 쿠팡·토스 실시간 가격 급락 특가와 30일 가격 변동 그래프를 한눈에 확인하세요.",
  icons: {
    icon: "/images/sajagu-felt.jpg",
    apple: "/images/sajagu-felt.jpg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#3d2b1f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={jua.variable}>
      <body className="felt-canvas min-h-screen text-[#3a291e] antialiased">
        {children}
      </body>
    </html>
  );
}
