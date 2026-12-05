import { postTitle } from "@repo/api/schemas/trade-post";

/** A post's title as one string, its name and label joined, for accessible names and sheet titles. */
export function postTitleText(post: { name: string | null; number: number }): string {
  const { name, label } = postTitle(post);
  return [name, label].filter((part) => part !== null).join(" ");
}
