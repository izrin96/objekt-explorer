# Spec Delta

## ADDED Requirements

### Requirement: Alerts leave out a post's lists off Trade

No want-list alert and no reverse-direction alert SHALL be created for a post's own list (see `web-lists` A post's own lists) while its side is not on Trade: a post not yet posted, or a post taken off Trade. This holds under Any and under Can swap. While off, such a list SHALL also give the other side of its post no link, so a list that post follows alerts as a list with no link (see Want-list alerts and Reverse-direction alerts).

#### Scenario: Want side of a post taken off Trade

- **WHEN** the user took `#P-017` off Trade while its Wants held SeoYeon 204Z, and rin.trades then adds SeoYeon 204Z, which rin.trades holds, to a have list on Trade
- **THEN** no alert is created for `#P-017`

#### Scenario: Have side of a post taken off Trade

- **WHEN** the user took `#P-017` off Trade while its Has held Nien 205Z, and rin.trades then adds Nien 205Z to a want list on Trade open to swaps
- **THEN** no "Someone wants what you have" alert is created for `#P-017`

#### Scenario: A post not yet posted

- **WHEN** the user added SeoYeon 204Z to Wants on New post and left without posting, and rin.trades then lists SeoYeon 204Z on a have list on Trade
- **THEN** no alert is created

#### Scenario: A list on Lists off Trade

- **WHEN** the user has "Someone has what you want" on Any, their want list "bulk buys", in no post, holds SeoYeon 204Z, and rin.trades lists SeoYeon 204Z on a have list on Trade
- **THEN** the user gets the alert for "bulk buys", as before

#### Scenario: A list a post follows

- **WHEN** the user has "Someone has what you want" on Any, takes off Trade a post whose Wants follows want list "binary hunt", and rin.trades then lists a collection on "binary hunt" on a have list on Trade
- **THEN** the user gets the alert for "binary hunt", made under Any, as for any list off Trade

#### Scenario: A post made before posts had their own lists

- **WHEN** the user has "Someone has what you want" on Any, takes off Trade their Swap post holding have list "spares" and want list "binary hunt", and rin.trades lists a collection on "binary hunt"
- **THEN** the user gets the alert for "binary hunt"

#### Scenario: An idle post

- **WHEN** the user has "Someone has what you want" on Any, `#P-017` is on Trade but idle, and rin.trades lists SeoYeon 204Z, which is on its Wants
- **THEN** the user gets the alert for `#P-017`

#### Scenario: A followed list whose post partner went quiet

- **WHEN** the user has "Someone wants what you have" on Can swap, takes off Trade `#P-009`, whose Has follows have list "spares" and whose Wants is its own, and someone who has nothing the user wants adds a collection on "spares" to a want list open to swaps
- **THEN** the user gets the alert for "spares", made under Any, since "spares" no longer has a link that takes part

#### Scenario: A followed want list whose post partner went quiet

- **WHEN** the user has "Someone has what you want" on Can swap, takes off Trade `#P-011`, whose Wants follows want list "binary hunt", open to swaps, and whose Has is its own, and rin.trades, who wants nothing of the user's, lists a collection on "binary hunt" on a have list on Trade
- **THEN** the user gets the alert for "binary hunt", made under Any and linking to `/trade/for-you?match=any&list=<slug>`, since "binary hunt" no longer has a link that takes part

### Requirement: A post's lists back on Trade

When a post's own list goes back on Trade, it SHALL alert as Want-list alerts and Reverse-direction alerts say for entries other accounts add from then on. An entry added while it was off SHALL NOT alert for it, except one the alert job read in the 24 hours before the return or had not yet read, and one on another account's list that goes on Trade later. But a want list, source list and collection that alerted either person in an earlier run, as Post again can, SHALL NOT alert again.

#### Scenario: A new listing after Post again

- **WHEN** the user has "Someone has what you want" on Any, posts `#P-017` again, its Wants holding SeoYeon 204Z, and rin.trades then lists SeoYeon 204Z on a have list on Trade that has never held it
- **THEN** within 10 minutes the user has an alert for `#P-017`

#### Scenario: A listing from while it was off

- **WHEN** the user has "Someone has what you want" on Any, rin.trades listed SeoYeon 204Z on a have list on Trade three days before the user posts `#P-017` again, and that have list stays on Trade
- **THEN** no alert is created for that listing

#### Scenario: The other list comes back on Trade

- **WHEN** after that, posting `#P-017` again alerted rin.trades that `#P-017` wants SeoYeon 204Z from that have list, and rin.trades then takes the post holding that have list off Trade and posts it again
- **THEN** the alert job reads that have list's entries again and alerts the user only for a pair that has alerted neither of them; SeoYeon 204Z already alerted rin.trades, so no alert is created for `#P-017` naming it, and For you still counts it in rin.trades's row

#### Scenario: At most one notification a day

- **WHEN** the user has "Someone has what you want" on Any, 40 listings matching `#P-017` were added over the week it was off Trade, and the user posts it again
- **THEN** every alert the exceptions let through that day joins one unread notification for `#P-017`, and no listing alerts twice

### Requirement: Alerts sent before a list went quiet

A notification already sent for a post's list SHALL stay as it is, read or unread, after the list's side leaves Trade or the post is deleted. Its See matches SHALL open For you in the notification's match mode; when the list is no longer a Compare with choice, For you SHALL compare all of the user's lists that take part, with no error.

#### Scenario: Opening an earlier alert

- **WHEN** the user takes `#P-017` off Trade, then opens an earlier alert for `#P-017` made under Can swap
- **THEN** For you opens with Can swap on and Compare with on All my lists, and the alert stays in the bell

#### Scenario: After Delete post

- **WHEN** the user deletes `#P-017`, then opens an earlier alert for it made under Any
- **THEN** For you opens on Any with Compare with on All my lists

## MODIFIED Requirements

### Requirement: Want-list alerts
For each of a user's want lists, whether or not it is on Trade, except a post's own list while its side is off Trade (see Alerts leave out a post's lists off Trade), the system SHALL notify the user when an entry for a collection on that want list is newly added to another account's discoverable have list bound to a Cosmo profile, or to such a sale list set to Sell or swap, when the want list is open to swaps, or to such a sale list when the want list is open to buying (see `web-lists` Want list match option and Sale list Open to). Which of another account's lists take part SHALL follow the same rules as For you (see `web-trade-for-you` Account-wide matches): an idle list does not alert, and neither does a hidden, blocking, blocked or trade-blocked account's list. It SHALL also notify when such a list becomes discoverable. The alert SHALL arrive within 10 minutes, including when entries are committed out of order. An entry SHALL still alert when its save commits up to 10 minutes after it began. A stop of the alert job SHALL delay alerts, not drop them: once the job runs again, every entry added in the meantime SHALL alert, each at most once. Losing the cache server SHALL neither skip nor repeat an alert. Alerts SHALL be grouped as one unread notification per want list per day. While that notification is unread, further matches SHALL update its count and the latest objekts instead of creating new ones. A given want list, source list and collection SHALL alert at most once, even if the entry is removed and added again.

**Any or Can swap.** Which matches alert SHALL follow the user's "Someone has what you want" choice (see Notification settings):
- Any: every match above;
- Can swap: a match only while the other account is one of the people For you lists under Can swap (its Mutual) on the page the alert opens: Compare with naming the alert's list, which compares that list and its linked list (see `web-trade-browse` Matches and Compare with). That means one of the other account's posts can swap with the alert's pair: it holds a collection on the alert's want list, and its want list, open to swaps, wants a collection the user still owns on the have list linked to that want list (see `web-trade-browse` Matches to the signed-in viewer). The post holding the new match need not be that post. A match from a sale list set to Sell only SHALL never alert under Can swap, since a sale is not a swap; one from a sale list set to Sell or swap counts like a have list's.
- A want list with no link can never make Can swap, so under Can swap it SHALL alert for a match from a have list or a sale list set to Sell or swap without asking whether the other account also wants something of the user's, and SHALL never alert for a sale list set to Sell only. Such an alert counts as made under Any.

The alert's target SHALL be For you with Compare with naming that want list (see `web-trade-browse`): `/trade/for-you?match=any&list=<want-list-slug>` for an alert made under Any, and `/trade/for-you?match=mutual&list=<want-list-slug>` for one made under Can swap. A grouped notification SHALL lead to the target of its latest match. A notification made before this choice existed SHALL lead to `match=any`.

No alert SHALL be created for:
- the user's own lists;
- a hidden partner;
- an entry its have or sale list's owner cannot trade, because none of their linked addresses holds it or it is not transferable.

Whether the user already owns a copy of the collection SHALL not matter, as on For you: a want list can ask for another copy.

An entry left out only because its owner cannot trade it yet, or, under Can swap, only because the match is not mutual yet, SHALL be checked again on every alert run for 24 hours after the run that first left it out (for an entry added to a list already on Trade, about 24 hours after it was added). It SHALL alert on the first run that finds it passes, and after those 24 hours it SHALL not alert.

#### Scenario: Objekt arrives after it is listed
- **WHEN** another account adds SeoYeon 204Z to a have list on Trade, SeoYeon 204Z is on the user's want list "Binary hunt", and the objekt reaches that account's linked address 20 minutes later
- **THEN** within 10 minutes of the transfer being indexed, the user has an alert for it

#### Scenario: Objekt arrives too late
- **WHEN** the objekt reaches the lister's linked address 30 hours after it was added to their have list
- **THEN** no alert is created for that entry

#### Scenario: New sale listing matches a want list
- **WHEN** the user has "Someone has what you want" on Any, another account adds SeoYeon 204Z to a sale list set to Sell only and shown on the Market, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to buying
- **THEN** within 10 minutes the user has an unread notification for "Binary hunt" naming that objekt and seller, linking to `/trade/for-you?match=any&list=<slug>`

#### Scenario: Sale listing under Can swap
- **WHEN** the user has "Someone has what you want" on Can swap, and the same sale listing matches "Binary hunt"
- **THEN** no alert is created for that entry

#### Scenario: Mutual match
- **WHEN** the user has Can swap, another account adds SeoYeon 204Z to a have list on Trade, SeoYeon 204Z is on "Binary hunt", and that account's want list open to swaps holds a collection the user owns on a bound have list
- **THEN** within 10 minutes the user has an unread notification for "Binary hunt", linking to `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: One-sided match under Can swap
- **WHEN** the user has Can swap, and another account adds SeoYeon 204Z to a have list on Trade, but wants nothing on the user's have lists
- **THEN** no alert is created for that entry

#### Scenario: Match across the user's posts under Can swap
- **WHEN** the user has Can swap, "Binary hunt" is linked to have list "spares", and another account adds SeoYeon 204Z (on "Binary hunt") to its post while that post wants only a collection on the user's have list "doubles", which is linked to a different want list
- **THEN** no alert is created for that entry

#### Scenario: Unlinked want list under Can swap
- **WHEN** the user has Can swap, their want list "wishlist", open to swaps, has no link, and another account that wants nothing of the user's adds a collection on "wishlist" to a have list on Trade
- **THEN** within 10 minutes the user has an alert for "wishlist", linking to `/trade/for-you?match=any&list=<slug>`

#### Scenario: Unlinked want list and a sale listing under Can swap
- **WHEN** the user has Can swap, their want list "wishlist", open to swaps or buying, has no link, and another account adds a collection on "wishlist" to a sale list set to Sell only
- **THEN** no alert is created for that entry

#### Scenario: Becomes mutual within 24 hours
- **WHEN** under Can swap, a one-sided entry was left out, and 3 hours later the other account adds to their want list a collection on the user's have list
- **THEN** a later alert run within 10 minutes of that edit alerts for the entry

#### Scenario: Becomes mutual after 24 hours
- **WHEN** the same happens 30 hours after the entry was first left out
- **THEN** no alert is created for that entry

#### Scenario: Grouped while unread
- **WHEN** three more matches for "Binary hunt" arrive the same day before the user opens the first notification
- **THEN** the user still has one unread notification for "Binary hunt", and it now counts four matches

#### Scenario: Re-added entry
- **WHEN** the seller removes the matched entry and adds it again
- **THEN** no new alert is created for it

#### Scenario: Already owned
- **WHEN** the user has "Someone has what you want" on Any, another account adds SeoYeon 204Z to a have list on Trade, SeoYeon 204Z is on the user's want list "Binary hunt", and the user already owns a copy of it
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming that objekt, as For you counts the match

#### Scenario: Sale listing and a Trade only want list
- **WHEN** another account adds SeoYeon 204Z to a sale list set to Sell only and shown on the Market, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to swaps only
- **THEN** no alert is created for that entry

#### Scenario: Sell or swap listing and a Trade only want list
- **WHEN** the user has "Someone has what you want" on Any, another account adds SeoYeon 204Z to a sale list set to Sell or swap, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to swaps only
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming that objekt, as for a have list

#### Scenario: Have listing and a Buying only want list
- **WHEN** another account adds SeoYeon 204Z to a have list on Trade, and SeoYeon 204Z is on the user's want list "Binary hunt", which is set to Buying only
- **THEN** no alert is created for that entry

#### Scenario: Late commit
- **WHEN** another account's save of SeoYeon 204Z to a matching have list takes 8 minutes to commit, and an alert run passes in the meantime
- **THEN** the user still gets an alert for it, within 10 minutes of the commit

#### Scenario: Alert job down for an hour
- **WHEN** the alert job is stopped for an hour while matching entries are added, and then starts again
- **THEN** every one of those entries alerts as the job catches up, and none alerts twice

#### Scenario: Cache server lost
- **WHEN** the cache server is flushed or recreated between two alert runs
- **THEN** the next run carries on from where the last one stopped: no entry added in between is skipped and none alerts twice

### Requirement: Reverse-direction alerts
Unless the user has "Someone wants what you have" on Off, the system SHALL notify them when another account adds, to a discoverable want list, a collection that is on one of the user's have lists bound to a Cosmo profile, or on such a sale list set to Sell or swap, when that want list is open to swaps, or on such a sale list when that want list is open to buying (see `web-lists` Want list match option and Sale list Open to). A post's own list SHALL not alert while its side is off Trade (see Alerts leave out a post's lists off Trade). The same grouping, once-only, timing and exclusion rules as want-list alerts SHALL apply, grouped per the user's list. The same Any or Can swap rules SHALL apply from the user's side: under Can swap, the other account must be one of the people For you lists under Can swap for the user's list and the want list linked to it, a match against only the user's sale lists set to Sell only SHALL never alert, and the user's have list, or sale list set to Sell or swap, with no link SHALL alert for a match from a want list open to swaps without asking whether the other account has something the user wants, and never for a match that only buying makes, that alert counting as made under Any. The target SHALL be `/trade/for-you?match=any&list=<that-list-slug>` for an alert made under Any, and `/trade/for-you?match=mutual&list=<that-list-slug>` for one made under Can swap.

#### Scenario: Can swap by default
- **WHEN** a user has never changed the setting, someone adds to a want list open to swaps a collection on the user's have list, and that person has on a have list a collection on the user's want list
- **THEN** the user gets a reverse-direction alert

#### Scenario: Off by default
- **WHEN** a user has never changed the setting and someone wants a collection on their have list, but has nothing the user wants
- **THEN** no notification is created, since a one-sided match does not alert under Can swap

#### Scenario: Off
- **WHEN** the user has the setting on Off and someone wants a collection on their have list
- **THEN** no notification is created

#### Scenario: Trade only want list and the user's sale list
- **WHEN** the user has the setting on Any, and another account adds to a want list open to swaps only a collection that is only on the user's sale list set to Sell only
- **THEN** no alert is created

#### Scenario: Buying only want list and the user's have list
- **WHEN** the user has the setting on Any, and another account adds to a want list set to Buying only a collection that is only on the user's have list
- **THEN** no alert is created

#### Scenario: Opening the alert
- **WHEN** the user opens a reverse-direction alert for have list "spares" made under Can swap
- **THEN** the browser is at `/trade/for-you?match=mutual&list=spares`

#### Scenario: Unlinked have list under Can swap
- **WHEN** the user has the setting on Can swap, their have list "extras" has no link, and someone who has nothing the user wants adds to a want list open to swaps a collection on "extras"
- **THEN** the user gets a reverse-direction alert for "extras", linking to `/trade/for-you?match=any&list=extras`

#### Scenario: Unlinked sale list and a buyer under Can swap
- **WHEN** the user has the setting on Can swap, their sale list "for sale", set to Sell only, has no link, and someone adds to a want list open to buying a collection on "for sale"
- **THEN** no notification is created
