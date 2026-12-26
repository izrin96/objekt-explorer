import { siteOrigin } from "./site-origin";
import { SITE_NAME } from "./utils";

type Meta = Record<string, string>;

type SocialImage = { url: string; width?: number; height?: number };

export type SocialPreview = {
  /** the preview's own title; without one it is the page's */
  title?: string;
  description: string;
  /** a path on the site, or a full URL */
  image: SocialImage;
  /** the page's canonical path; a page whose address holds a secret leaves it out */
  url?: string;
};

export function pageTitle(title?: string): string {
  return title === undefined ? SITE_NAME : `${title} · ${SITE_NAME}`;
}

const absolute = (url: string) => new URL(url, siteOrigin()).toString();

/** The tags a link's preview is drawn from. */
export function socialMeta({
  title,
  description,
  image,
}: Pick<SocialPreview, "description" | "image"> & { title: string }): Meta[] {
  const src = absolute(image.url);
  return [
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: src },
    { property: "og:image:alt", content: title },
    ...(image.width && image.height
      ? [
          { property: "og:image:width", content: String(image.width) },
          { property: "og:image:height", content: String(image.height) },
        ]
      : []),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: src },
  ];
}

/** A route's `head` tags: its title and, for a shareable page, its social preview. */
export function generateMetadata({ title, social }: { title?: string; social?: SocialPreview }): {
  meta: Meta[];
  links: Meta[];
} {
  const meta: Meta[] = [{ title: pageTitle(title) }];
  const links: Meta[] = [];
  if (!social) {
    if (title !== undefined)
      meta.push(
        { property: "og:title", content: title },
        { name: "twitter:title", content: title },
      );
    return { meta, links };
  }

  meta.push(
    { name: "description", content: social.description },
    ...socialMeta({ ...social, title: social.title ?? title ?? SITE_NAME }),
  );
  if (social.url !== undefined) {
    const href = absolute(social.url);
    meta.push({ property: "og:url", content: href });
    links.push({ rel: "canonical", href });
  }
  return { meta, links };
}
