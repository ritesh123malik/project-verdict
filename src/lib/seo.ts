import { Metadata } from "next";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://verdict-demo.vercel.app";

export const siteMetadata: Metadata = {
  title: {
    default: "Verdict | Autonomous AI PR Evaluation Engine",
    template: "%s | Verdict",
  },
  description:
    "Autonomous AI PR verification platform evaluating generated code against real test execution evidence inside ephemeral Docker sandboxes.",
  metadataBase: new URL(appUrl),
  openGraph: {
    title: "Verdict | Autonomous AI PR Evaluation Engine",
    description:
      "Autonomous AI PR verification platform evaluating generated code against real test execution evidence inside ephemeral Docker sandboxes.",
    url: appUrl,
    siteName: "Verdict",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Verdict — Autonomous AI PR Evaluation Engine",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Verdict | Autonomous AI PR Evaluation Engine",
    description:
      "Autonomous AI PR verification platform evaluating generated code against real test execution evidence inside ephemeral Docker sandboxes.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const noIndexMetadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};
