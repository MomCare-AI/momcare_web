import type { Metadata } from "next";
import type { LearnPage } from "../_content/types";

/**
 * Title without the brand (`absolute` skips the layout's " · MomCare"
 * template): a topic page's title is about the topic. The homepage, register
 * and the hubs keep the brand.
 */
export function learnMetadata(page: LearnPage, path: string): Metadata {
  return {
    title: { absolute: page.title },
    description: page.description,
    alternates: { canonical: path },
    openGraph: {
      title: page.title,
      description: page.description,
      url: path,
      type: "article",
      siteName: "MomCare",
      // A page's openGraph replaces the layout's whole object, image included.
      images: [
        { url: "/og-image.png", width: 1200, height: 630, alt: "MomCare" },
      ],
    },
    twitter: {
      card: "summary_large_image",
      images: ["/og-image.png"],
      title: page.title,
      description: page.description,
    },
  };
}
