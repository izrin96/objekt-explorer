# Proposal

## Why

A link to Objekt Tracker pasted into Discord or X shows little or nothing: only `/live/$id` names an image, most pages name no title, and a list or a profile, the links people share most, look the same as the login page.

## What Changes

- Every page names a preview image. Pages worth sharing get a card of their own: home, Activity, Market, Trade and Live, a profile, a list, a person on Trade, a post, and a link to one objekt. Every other page gets the site's card.
- Cards are drawn on the server by one public route, `/og/<kind>/<name>.png`, from what a signed-out visitor may see.
- The two trade pages gain a large image with the post's objekts. Today their spec forbids an image. The owner chose the artworks on 2026-12-26.
- Pages with a card also get their Open Graph and X tags, a description and a canonical link.

## Capabilities

### New Capabilities

- `web-social-cards`: which page gets which card, what a card may show, the tags that name it, and how its image is served.

### Modified Capabilities

- `web-trade-person-pages`: the share preview's card becomes a large image; its wording is unchanged.
- `web-lists`: a list whose owner no longer holds its profile has its plain address again, so its page, its preview, Trade's posts, chat cards, want-list alerts and the public API never name the profile's next holder.

## Non-goals

- Cards in Korean or Japanese. One cached image serves every reader, so its text is English.
- A serial on any card.
- An objekt card for a profile, list or market link opened on an objekt. Those links show their own page's card.
- A generated card for a live session that has a thumbnail.
- Making Discord or X refresh a preview they already hold.
- Caching images in Redis.

## Impact

- **Routes:** new `/og/$`. The `head` of `/`, `/activity`, `/market`, `/trade`, `/trade/@<handle>`, `/trade/@<handle>/<post>`, `/list/$slug`, `/@<nickname>` and its tabs, `/@<nickname>/list/$slug`, `/live` and `/live/$id`, and the root route for all others.
- **API services:** small reads added beside `services/{artist,profile}.ts`, `services/list/` and `services/objekt/`. No procedure, schema or migration.
- **Build:** a native renderer (Takumi) and fonts for Korean, Japanese and emoji join the web's Docker image.
- **Text:** two new strings in `en`, `ko` and `ja`.
