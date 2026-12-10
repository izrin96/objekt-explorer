import { postTitle } from "@repo/api/schemas/trade-post";

export function postTitleText(post: { name: string | null; number: number }): string {
  const { name, label } = postTitle(post);
  return [name, label].filter((part) => part !== null).join(" ");
}
