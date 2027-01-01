import { READ_LIMIT_TEXT } from "@repo/api/lib/read-budget";

/** What a tool may ask of the public API, in Markdown: for `/llms.txt` and the OpenAPI document. */
export const API_RULES = `- Use \`/api/v1\` only. \`/rpc\` is for the site itself and changes without notice.
- Send one request at a time, and no more than one a second.
- Activity and holders each have ${READ_LIMIT_TEXT}
- Other reads can have lower limits. After a 429 from any endpoint, wait the seconds in \`Retry-After\` before the next call. If it has none, wait a minute.
- Keep what you fetched instead of asking for it again. For activity, start at the newest page and stop at the first transfer you already have.
- Do not scrape the site's pages, and do not poll every wallet or every collection.
- Send a user agent that names your tool.`;
