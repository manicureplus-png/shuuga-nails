import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SHUUGA NAILS — маникюр и педикюр в Путилково",
  description: "Студия маникюра и педикюра SHUUGA NAILS. Работы мастеров, онлайн-запись и личный кабинет.",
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
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
