import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HH Goa 2026 Frame Generator",
  description:
    "Create a green HH Goa 2026 Builder ID or team frame from any uploaded photo.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "HH Goa 2026 Frame Generator",
    description:
      "Upload a photo, add your builder details, download the PNG, and share it with #FrameInGoa.",
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "HH Goa 2026 green frame generator preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "HH Goa 2026 Frame Generator",
    description:
      "Generate a downloadable HH Goa 2026 Builder ID and post it with #FrameInGoa.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Almarai:wght@300;400;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
