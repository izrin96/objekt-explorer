## MODIFIED Requirements

### Requirement: Account page
A signed-in user's account settings SHALL live on the `/account` page, one route per section:
- `/account` and `/account/general`: General;
- `/account/email`: Email;
- `/account/profiles`: linked Cosmo profiles (see `web-cosmo-link`);
- `/account/collection-data`: Collection data, connecting a Cosmo account to share its collections' media (see `web-cosmo-session`);
- `/account/notifications`: Notifications (see `web-notifications`);
- `/account/messages`: Messages (see `web-chat`);
- `/account/blocked`: Blocked users (see `web-moderation`);
- `/account/hidden`: Hidden on Trade, listing hidden people and hidden posts (see `web-trade-for-you` Hide a partner and Hide a post);
- `/account/sign-in`: Discord and Twitter;
- `/account/password`: shown only when the account has a password;
- `/account/danger`: Delete account.

From `md` up, a menu of the sections SHALL sit beside the open section and mark it, and `/account` SHALL show General. Below `md`, `/account` SHALL list the sections instead. Each section SHALL then open on its own with a control back to the list. Every route SHALL redirect a signed-out visitor to `/login?redirect=<that route>`. `/account/password` SHALL show the not-found surface when the account has no password. Each section SHALL be reachable by its URL and survive a reload.

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/account/messages`
- **THEN** the URL is `/login?redirect=/account/messages`

#### Scenario: Deep link survives reload
- **WHEN** a signed-in user reloads `/account/notifications`
- **THEN** the Notifications section is open and marked in the section menu

#### Scenario: Phone list
- **WHEN** a signed-in user opens `/account` on a 375px-wide viewport and picks Messages
- **THEN** the URL is `/account/messages`, only the Messages section shows, and a back control returns to the list

#### Scenario: No password
- **WHEN** a user who signed up with Discord opens `/account/password`
- **THEN** the not-found surface is shown and the section menu has no Password entry

#### Scenario: Trade section
- **WHEN** a signed-in user opens `/account` from `md` up
- **THEN** the section menu goes from Messages straight to Blocked users, with no Trade entry; `/account/trade` leads to General (see No offer rules on the account)

#### Scenario: Collection data section
- **WHEN** a signed-in user opens `/account/collection-data`
- **THEN** the Collection data section shows, and Collection data is marked in the section menu between Cosmo profiles and Notifications

#### Scenario: Collection data signed out
- **WHEN** a signed-out visitor opens `/account/collection-data`
- **THEN** the URL is `/login?redirect=/account/collection-data`

## REMOVED Requirements

### Requirement: Offer rules
**Reason**: The account no longer holds offer rules. "Only offers with what I want" moves to each post as the Want item "Open to other offers", which a post keeps or removes (`web-trade-browse` Open to other offers on a post, `web-trade-offers` Recipients who take only what they want), and "Let people ask for anything I hold" is removed: every ask comes from a post.
**Migration**: Every post of a user who had "Only offers with what I want" on starts closed, without the item, and every other post starts open (`web-trade-browse` Offer rule carried over). The account's Trade section goes; see No offer rules on the account for open tabs and old links.

## ADDED Requirements

### Requirement: No offer rules on the account
Account SHALL have no Trade section and no offer rule switch, and `/account/trade` SHALL lead to the account's first section. A save from a tab opened before this change SHALL be accepted. "Only offers with what I want" on SHALL close every one of the user's posts, and off SHALL open them. "Let people ask for anything I hold" and "Let people ask from more than one post" SHALL store nothing. A save with no session SHALL be refused and change no post.

#### Scenario: No Trade section
- **WHEN** a user opens Account, whether their account is new or not
- **THEN** there is no Trade section and no offer rule switch

#### Scenario: Old link
- **WHEN** a user opens `/account/trade` from a bookmark
- **THEN** they land on the account's first section

#### Scenario: Wanted offers from an older tab
- **WHEN** a tab opened before this change still shows Only offers with what I want, and the user with the posts "doubles" and "spares" turns it on
- **THEN** the save is accepted, and both posts are closed: they take only offers that give what's on their Want

#### Scenario: Wanted offers turned off from an older tab
- **WHEN** a tab opened before this change still shows Only offers with what I want on, and the user with the closed posts "doubles" and "spares" turns it off
- **THEN** the save is accepted, and both posts hold "Open to other offers" again

#### Scenario: Collection asks from an older tab
- **WHEN** a tab opened before this change still shows Let people ask for anything I hold, and the user turns it on
- **THEN** the save is accepted, nothing is stored, and asks still come only from the user's posts

#### Scenario: One post per offer from an older tab
- **WHEN** a tab opened before the switch was removed still shows Let people ask from more than one post, and the user turns it off
- **THEN** the save is accepted, nothing is stored, and the next offer someone sends them is held to one post as every offer is

#### Scenario: Older-tab save with no session
- **WHEN** a save of Only offers with what I want, in the shape an older tab sends, arrives with no session
- **THEN** it is refused, and no post opens or closes
