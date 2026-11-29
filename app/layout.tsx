import type { Metadata } from "next";
import localFont from "next/font/local";
// @ts-ignore - side-effect CSS import without type declarations
import "./globals.css";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import ReduxProvider from "@/components/ReduxProvider";

//Fonts are self-hosted from app/fonts (Google Fonts latin / bengali subsets).
//next/font/google downloads them at build time, which broke CI builds when
//Google returned font URLs the loader couldn't parse - local files keep the
//build offline.
const poppins = localFont({
  src: [
    { path: "./fonts/Poppins-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/Poppins-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Poppins-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Poppins-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Poppins-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
});

//Poppins has no Bengali glyphs, so every Bengali character falls through to
//this font automatically - no need to tag elements. One variable file covers
//weights 300-700.
const bengali = localFont({
  src: "./fonts/NotoSansBengali-Variable.woff2",
  weight: "300 700",
  style: "normal",
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nirapod Business",
  description: "Together we learn more",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${poppins.variable} ${bengali.variable} font-sans antialiased`}
      >
        <AntdRegistry>
          <ReduxProvider>{children}</ReduxProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
