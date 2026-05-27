import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.rivagegolf.com"),
  title: "Rivage is opening soon in Bordeaux",
  description:
    "Reinvented golf, generous food, and a festive atmosphere: a one-of-a-kind place to play and connect.",
  alternates: {
    canonical: "https://www.rivagegolf.com",
  },
  openGraph: {
    title: "Rivage is opening soon in Bordeaux",
    description:
      "Reinvented golf, generous food, and a festive atmosphere: a one-of-a-kind place to play and connect.",
    type: "website",
    url: "https://www.rivagegolf.com",
    images: ["/mirror/barenagolf.com/cdn.prod.website-files.com/68ca6d6c3eb41e4b50e35304/68e793779be573b5527f56ed_og_image_2.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rivage is opening soon in Bordeaux",
    description:
      "Reinvented golf, generous food, and a festive atmosphere: a one-of-a-kind place to play and connect.",
    images: ["/mirror/barenagolf.com/cdn.prod.website-files.com/68ca6d6c3eb41e4b50e35304/68e793779be573b5527f56ed_og_image_2.png"],
  },
  icons: {
    icon: "/mirror/barenagolf.com/cdn.prod.website-files.com/68ca6d6c3eb41e4b50e35304/68dba07ed299d0071568843b_favicon_32x32.png",
    apple:
      "/mirror/barenagolf.com/cdn.prod.website-files.com/68ca6d6c3eb41e4b50e35304/68dba081563d2b38960861d2_favicon_256x256.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className="h-full w-mod-js"
      data-wf-domain="www.rivagegolf.com"
      data-wf-page="68ca6d6d3eb41e4b50e35325"
      data-wf-site="68ca6d6c3eb41e4b50e35304"
    >
      <body
        className="min-h-full"
        data-scrolling-started="false"
        data-scrolling-direction="up"
      >
        {children}
      </body>
    </html>
  );
}
