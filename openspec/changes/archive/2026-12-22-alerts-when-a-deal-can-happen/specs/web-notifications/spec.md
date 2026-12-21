# Spec Delta

## ADDED Requirements

### Requirement: Which matches alert

A want-list or reverse-direction alert SHALL be judged from the user's list the alert is for:
- A sale: the offer side is a sale list and the want list is open to buying. It SHALL not wait on the Can swap test, and is labelled For sale, or Wants to buy on a reverse-direction alert.
- Otherwise, when the user's list is in a post with a list of the user's that it can swap with: only once the Can swap test passes, labelled Can swap.
- Otherwise it SHALL alert with no label.

#### Scenario: Buying only want list and a sale listing

- **WHEN** the user has never changed their notification settings, their want list "bulk buys", set to Buying only, holds EunSung 501Z, and rin.trades adds EunSung 501Z, which rin.trades holds, to a sale list set to Sell only on Trade
- **THEN** within 10 minutes the user has an alert for "bulk buys" labelled For sale, linking to `/trade/for-you?match=any&list=bulk-buys`

#### Scenario: A Sell only list and a buyer

- **WHEN** the user's sale list "for sale", set to Sell only, holds Nien 205Z, of which the user owns a copy, and sodalove adds Nien 205Z to a want list on Trade open to buying
- **THEN** within 10 minutes the user has a "Someone wants what you have" alert for "for sale" labelled Wants to buy

#### Scenario: A sale does not wait on Can swap

- **WHEN** the user's want list "binary hunt", open to swaps or buying, is in a Swap post with have list "spares", and rin.trades, who wants nothing on "spares", adds SeoYeon 204Z, which is on "binary hunt" and which rin.trades holds, to a sale list set to Sell or swap
- **THEN** the run that reads the entry alerts for "binary hunt", labelled For sale, and nothing waits to be checked again

#### Scenario: A one-sided swap on a posted list

- **WHEN** "binary hunt", open to swaps only, is in a Swap post with "spares", and rin.trades, who wants nothing on "spares", adds SeoYeon 204Z to a have list on Trade
- **THEN** no alert is created for that entry until the Can swap test passes (see Want-list alerts)

#### Scenario: A watch list

- **WHEN** the user's want list "wishlist", open to swaps, is in no post, and rin.trades, who wants nothing of the user's, adds a collection on "wishlist" to a have list on Trade
- **THEN** within 10 minutes the user has an alert for "wishlist" with no label, linking to `/trade/for-you?match=any&list=wishlist`

#### Scenario: Earlier Any no longer matters

- **WHEN** the user had picked Any before this change, and the one-sided swap on a posted list above happens
- **THEN** no alert is created for that entry, as for a user who never chose

### Requirement: Alert reasons in the bell

A want-list or reverse-direction alert SHALL show the label of its latest match beside its objekts: For sale on a want-list alert's sale match, Wants to buy on a reverse-direction alert's sale match, Can swap, or none. A notification made before labels existed SHALL show none. See matches SHALL open the target Want-list alerts and Reverse-direction alerts give.

#### Scenario: A sale alert

- **WHEN** the user opens the bell and a want-list alert for "bulk buys" names one match from a sale list
- **THEN** its row shows For sale beside the objekt, and activating it opens `/trade/for-you?match=any&list=bulk-buys`

#### Scenario: A buyer alert

- **WHEN** the user opens the bell and a reverse-direction alert for sale list "for sale" names one match from a want list open to buying
- **THEN** its row shows Wants to buy beside the objekt, not For sale, and activating it opens `/trade/for-you?match=any&list=for-sale`

#### Scenario: A Can swap alert

- **WHEN** the latest match of an alert for "binary hunt" passed the Can swap test
- **THEN** the row shows Can swap, and activating it opens `/trade/for-you?match=mutual&list=binary-hunt`

#### Scenario: The latest match leads

- **WHEN** an unread alert for "binary hunt" counted a Can swap match this morning, and a For sale match for it arrives in the afternoon
- **THEN** the user has one notification for "binary hunt" counting two matches, showing For sale and opening `/trade/for-you?match=any&list=binary-hunt`

#### Scenario: An alert from before

- **WHEN** the user opens an alert made under Can swap before this change
- **THEN** its row shows no label, and activating it opens `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: Labels follow the language

- **WHEN** the user switches the site to 한국어 and opens the bell
- **THEN** the labels read 판매 중, 구매 희망 and 교환 가능

## MODIFIED Requirements

### Requirement: Notification settings
The Notifications section of the account page (`/account/notifications`) SHALL have one switch per notification type, each on by default:
- "Someone has what you want";
- "Someone wants what you have";
- Offers;
- Trades.

Each of the two alert switches SHALL say when it alerts (see Which matches alert): for an objekt the user can buy or swap for, and, for a list posted with a list on the other side, a swap only once the user can swap with the other person. A change SHALL save on its own.

A user who had turned either alert off, by picking Off before this change or by its switch, SHALL keep it off. Every other user, including one who had picked Any or Can swap, SHALL have it on, and that earlier pick SHALL no longer change which matches alert.

Turning a type off SHALL stop new notifications of that type. Notifications already created SHALL stay, and SHALL keep the target they were created with.

#### Scenario: Default choice
- **WHEN** a user who has never changed their notification settings opens `/account/notifications`
- **THEN** "Someone has what you want" and "Someone wants what you have" both show a switch that is on, with no Any or Can swap choice

#### Scenario: Earlier opt-out is kept
- **WHEN** a user had turned "Someone has what you want" off before this change
- **THEN** its switch shows off, and no want-list alert is created for them

#### Scenario: Earlier Any or Can swap
- **WHEN** a user had picked Any for "Someone wants what you have" before this change
- **THEN** its switch shows on, and their reverse-direction alerts follow Which matches alert

#### Scenario: Turn off "Someone has what you want"
- **WHEN** the user turns "Someone has what you want" off and a matching objekt is listed afterwards
- **THEN** no new notification is created for it

#### Scenario: Turn off offers
- **WHEN** the user turns Offers off and then receives an offer
- **THEN** no notification is created, and the offer still appears in the conversation and in My trades

#### Scenario: Turn off trades
- **WHEN** the user turns Trades off and a leg of their trade verifies
- **THEN** no notification is created, and the trade page still shows the leg Verified

### Requirement: Want-list alerts
For each of a user's want lists, whether or not it is on Trade, except a post's own list while its side is off Trade (see Alerts leave out a post's lists off Trade), the system SHALL notify the user when an entry for a collection on that want list is newly added to another account's discoverable have list bound to a Cosmo profile, or to such a sale list set to Sell or swap, when the want list is open to swaps, or to such a sale list when the want list is open to buying (see `web-lists` Want list match option and Sale list Open to), as Which matches alert says. Which of another account's lists take part SHALL follow the same rules as For you (see `web-trade-for-you` Account-wide matches): an idle list does not alert, and neither does a hidden, blocking, blocked or trade-blocked account's list. It SHALL also notify when such a list becomes discoverable. The alert SHALL arrive within 10 minutes, including when entries are committed out of order. An entry SHALL still alert when its save commits up to 10 minutes after it began. A stop of the alert job SHALL delay alerts, not drop them: once the job runs again, every entry added in the meantime SHALL alert, each at most once. Losing the cache server SHALL neither skip nor repeat an alert. Alerts SHALL be grouped as one unread notification per want list per day. While that notification is unread, further matches SHALL update its count and the latest objekts instead of creating new ones. A given want list, source list and collection SHALL alert at most once, even if the entry is removed and added again.

No want-list alert SHALL be created while the user has "Someone has what you want" off (see Notification settings).

**Can swap.** The Can swap test applies to a swap match whose want list is in a post with a have list of the user's, or a sale list of the user's set to Sell or swap, that it can swap with. It SHALL be the one For you applies on the page the alert opens: Compare with naming the alert's want list, which compares that list and its linked list (see `web-trade-browse` Matches and Compare with). It passes when one of the other account's posts can swap with that pair: it holds a collection on the alert's want list, and its want list, open to swaps, wants a collection the user still owns on the list linked to that want list (see `web-trade-browse` Matches to the signed-in viewer). The post holding the new match need not be that post.

The alert's target SHALL be For you with Compare with naming that want list (see `web-trade-browse`): `/trade/for-you?match=mutual&list=<want-list-slug>` for a Can swap alert, and `/trade/for-you?match=any&list=<want-list-slug>` for any other. A grouped notification SHALL lead to the target of its latest match. A notification made before the Any or Can swap choice existed SHALL lead to `match=any`, and one made under that choice SHALL keep its target.

No alert SHALL be created for:
- the user's own lists;
- a hidden partner;
- an entry its have or sale list's owner cannot trade, because none of their linked addresses holds it or it is not transferable.

Whether the user already owns a copy of the collection SHALL not matter, as on For you: a want list can ask for another copy.

An entry left out only because its owner cannot trade it yet, or only because it waits on the Can swap test, SHALL be checked again on alert runs for 24 hours after the run that first left it out (for an entry added to a list already on Trade, about 24 hours after it was added), while the job has room to hold it: at most 20,000 entries waiting on ownership and 5,000 waiting on Can swap, beyond which the oldest are dropped and SHALL not alert. It SHALL alert on the first run that finds it passes, and after those 24 hours it SHALL not alert. A For sale match, and a swap match on a list with no such post, SHALL never wait on the Can swap test.

#### Scenario: Objekt arrives after it is listed
- **WHEN** another account adds SeoYeon 204Z to a sale list on Trade, SeoYeon 204Z is on the user's want list "Binary hunt", open to buying, and the objekt reaches that account's linked address 20 minutes later
- **THEN** within 10 minutes of the transfer being indexed, the user has an alert for it, labelled For sale

#### Scenario: Objekt arrives too late
- **WHEN** the objekt reaches the lister's linked address 30 hours after it was added to their sale list
- **THEN** no alert is created for that entry

#### Scenario: New sale listing matches a want list
- **WHEN** the user has "Someone has what you want" on, another account adds SeoYeon 204Z to a sale list set to Sell only and shown on the Market, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to buying
- **THEN** within 10 minutes the user has an unread notification for "Binary hunt" naming that objekt and seller, labelled For sale, linking to `/trade/for-you?match=any&list=<slug>`

#### Scenario: Sale listing under Can swap
- **WHEN** the user had picked Can swap before this change, and the same sale listing matches "Binary hunt"
- **THEN** within 10 minutes the user has the same alert, labelled For sale

#### Scenario: Mutual match
- **WHEN** "Binary hunt" is in a Swap post with have list "spares", another account adds SeoYeon 204Z, which is on "Binary hunt", to a have list on Trade, and that account's want list open to swaps holds a collection the user owns on "spares"
- **THEN** within 10 minutes the user has an unread notification for "Binary hunt", labelled Can swap, linking to `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: One-sided match under Can swap
- **WHEN** "Binary hunt" is in a Swap post with "spares", and another account adds SeoYeon 204Z, which is on "Binary hunt", to a have list on Trade, but wants nothing on the user's have lists
- **THEN** no alert is created for that entry, whether the user had picked Any or Can swap before this change

#### Scenario: Match across the user's posts under Can swap
- **WHEN** "Binary hunt" is linked to have list "spares", and another account adds SeoYeon 204Z (on "Binary hunt") to its post while that post wants only a collection on the user's have list "doubles", which is linked to a different want list
- **THEN** no alert is created for that entry

#### Scenario: Unlinked want list under Can swap
- **WHEN** the user's want list "wishlist", open to swaps, has no link, and another account that wants nothing of the user's adds a collection on "wishlist" to a have list on Trade
- **THEN** within 10 minutes the user has an alert for "wishlist" with no label, linking to `/trade/for-you?match=any&list=<slug>`

#### Scenario: Unlinked want list and a sale listing under Can swap
- **WHEN** the user's want list "wishlist", open to swaps or buying, has no link, and another account adds a collection on "wishlist" to a sale list set to Sell only
- **THEN** within 10 minutes the user has an alert for "wishlist", labelled For sale

#### Scenario: Becomes mutual within 24 hours
- **WHEN** a one-sided swap entry for a want list in a Swap post was left out, and 3 hours later the other account adds to their want list a collection on the user's have list in that post
- **THEN** a later alert run within 10 minutes of that edit alerts for the entry, labelled Can swap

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
- **WHEN** another account adds SeoYeon 204Z to a sale list on Trade, SeoYeon 204Z is on the user's want list "Binary hunt", open to buying, and the user already owns a copy of it
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming that objekt, labelled For sale, as For you counts the match

#### Scenario: Sale listing and a Trade only want list
- **WHEN** another account adds SeoYeon 204Z to a sale list set to Sell only and shown on the Market, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to swaps only
- **THEN** no alert is created for that entry

#### Scenario: Sell or swap listing and a Trade only want list
- **WHEN** another account adds SeoYeon 204Z to a sale list set to Sell or swap, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to swaps only and in no post
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming that objekt, with no label, as for a have list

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
Unless the user has "Someone wants what you have" off, the system SHALL notify them when another account adds, to a discoverable want list, a collection that is on one of the user's have lists bound to a Cosmo profile, or on such a sale list set to Sell or swap, when that want list is open to swaps, or on such a sale list when that want list is open to buying (see `web-lists` Want list match option and Sale list Open to), as Which matches alert says. A post's own list SHALL not alert while its side is off Trade (see Alerts leave out a post's lists off Trade). The same grouping, once-only, timing, recheck and exclusion rules as want-list alerts SHALL apply, grouped per the user's list. The match SHALL be judged from the user's list: a sale, labelled Wants to buy, when it is a sale list and the other want list is open to buying; otherwise, when the user's list is in a post with a want list of the user's that it can swap with, the Can swap test SHALL be For you's for the user's list and that want list. The target SHALL be `/trade/for-you?match=mutual&list=<that-list-slug>` for a Can swap alert, and `/trade/for-you?match=any&list=<that-list-slug>` for any other.

#### Scenario: Can swap by default
- **WHEN** a user has never changed the setting, their have list "spares" is in a Swap post with want list "binary hunt", and someone adds to a want list open to swaps a collection on "spares" while that person has on a have list on Trade a collection on "binary hunt"
- **THEN** the user gets a reverse-direction alert for "spares", labelled Can swap

#### Scenario: Off by default
- **WHEN** a user has never changed the setting, "spares" is in that Swap post, and someone wants a collection on "spares" but has nothing the user wants
- **THEN** no notification is created, since a one-sided swap on a posted list waits on the Can swap test

#### Scenario: Off
- **WHEN** the user has the setting off and someone wants a collection on their have list
- **THEN** no notification is created

#### Scenario: Trade only want list and the user's sale list
- **WHEN** another account adds to a want list open to swaps only a collection that is only on the user's sale list set to Sell only
- **THEN** no alert is created

#### Scenario: Buying only want list and the user's have list
- **WHEN** another account adds to a want list set to Buying only a collection that is only on the user's have list
- **THEN** no alert is created

#### Scenario: Opening the alert
- **WHEN** the user opens a reverse-direction alert for have list "spares" labelled Can swap
- **THEN** the browser is at `/trade/for-you?match=mutual&list=spares`

#### Scenario: Unlinked have list under Can swap
- **WHEN** the user's have list "extras" has no link, and someone who has nothing the user wants adds to a want list open to swaps a collection on "extras"
- **THEN** the user gets a reverse-direction alert for "extras" with no label, linking to `/trade/for-you?match=any&list=extras`

#### Scenario: Unlinked sale list and a buyer under Can swap
- **WHEN** the user has never changed the setting, their sale list "for sale", set to Sell only, has no link, and someone adds to a want list open to buying a collection on "for sale"
- **THEN** the user gets a reverse-direction alert for "for sale", labelled Wants to buy, linking to `/trade/for-you?match=any&list=for-sale`

### Requirement: Alerts from rules
A want list's rules SHALL alert like its objekts, under the same rules for which matches alert, grouping and exclusions: a new listing of an objekt a rule wants alerts the rule's owner, and an objekt a rule newly wants alerts the owners of matching have and sale lists who have that alert on. A rule's objekts changing as the owner's holdings change SHALL NOT alert a want list, source list and collection that already alerted.

#### Scenario: Listing matches a rule
- **WHEN** rin.trades lists Lynn CC366 on a sale list on Trade, and the user's want list "binary hunt", open to swaps or buying, wants it only through the rule CC366, any member
- **THEN** the user gets the want-list alert for "binary hunt" naming Lynn CC366, labelled For sale, as for an objekt added by hand

#### Scenario: Wanted again after a trade
- **WHEN** the user sends Lynn CC366 away, so the rule wants it again, and spares, which already alerted for it, still lists it
- **THEN** no second alert is created for spares and Lynn CC366

### Requirement: Want-list alerts skip hidden posts
No want-list alert SHALL be created for an entry on a list of a post the user has hidden (see `web-trade-for-you` Hide a post) when the entry was there before the hide, in either direction: a hidden post's have or sale list holding what the user wants, or its want list holding what the user has. A list paired into a hidden post after the hide SHALL count as a list of it. An entry on a list that is also in a post the user did not hide SHALL alert through that post. An entry added after the hide that brings the post back (see `web-trade-for-you` A hidden post comes back) SHALL alert as an entry on any post does.

#### Scenario: Entry on a hidden post
- **WHEN** rin.trades adds SeoYeon 204Z, which is on the user's want list, to a post's have list before holding it, the user then hides that post, and rin.trades receives SeoYeon 204Z an hour later
- **THEN** no alert is created for it, and the post stays hidden

#### Scenario: Entry on another post of the same person
- **WHEN** rin.trades adds SeoYeon 204Z to the have list of a post the user did not hide
- **THEN** the user is alerted as usual

#### Scenario: Entry that brings the post back
- **WHEN** the user hid rin.trades's post, has "Someone has what you want" on, and rin.trades then adds Nien 205Z, which rin.trades holds, to that post's sale list, while Nien 205Z is on the user's want list, open to buying
- **THEN** the post is unhidden and the user gets a want-list alert for Nien 205Z, labelled For sale

#### Scenario: Entry on a list paired into a hidden post
- **WHEN** rin.trades adds SeoYeon 204Z, which is on the user's want list, to "Binary dupes" before holding it, the user hides rin.trades's Buy post "Looking for", rin.trades pairs "Looking for" with "Binary dupes", and then receives SeoYeon 204Z
- **THEN** no alert is created for it, and the post "Binary dupes · Looking for" stays hidden

#### Scenario: Entry on a list also in a post the user did not hide
- **WHEN** rin.trades's have list "Binary dupes" is in two posts, the user hid the first, and rin.trades then receives SeoYeon 204Z, which was already on "Binary dupes" and is on the user's want list
- **THEN** the user is alerted as usual, and the first post stays hidden

### Requirement: Alerts leave out a post's lists off Trade

No want-list alert and no reverse-direction alert SHALL be created for a post's own list (see `web-lists` A post's own lists) while its side is not on Trade: a post not yet posted, or a post taken off Trade. This holds whatever the match's reason. While off, such a list SHALL also give the other side of its post no link, so a list that post follows alerts as a list with no link (see Want-list alerts and Reverse-direction alerts).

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

- **WHEN** the user has "Someone has what you want" on, their want list "bulk buys", in no post, holds SeoYeon 204Z, and rin.trades lists SeoYeon 204Z on a have list on Trade
- **THEN** the user gets the alert for "bulk buys", as before

#### Scenario: A list a post follows

- **WHEN** the user has "Someone has what you want" on, takes off Trade a post whose Wants follows want list "binary hunt" and whose Has is its own, and rin.trades then lists a collection on "binary hunt" on a have list on Trade
- **THEN** the user gets the alert for "binary hunt", with no label, linking to `match=any`, as for any list off Trade

#### Scenario: A post made before posts had their own lists

- **WHEN** the user has "Someone has what you want" on, takes off Trade their Swap post holding have list "spares" and want list "binary hunt", open to buying, and rin.trades lists a collection on "binary hunt" on a sale list on Trade
- **THEN** the user gets the alert for "binary hunt", labelled For sale

#### Scenario: An idle post

- **WHEN** the user has "Someone has what you want" on, `#P-017` is on Trade but idle, its Wants open to buying, and rin.trades lists SeoYeon 204Z, which is on its Wants, on a sale list on Trade
- **THEN** the user gets the alert for `#P-017`, labelled For sale

#### Scenario: A followed list whose post partner went quiet

- **WHEN** the user has "Someone wants what you have" on, takes off Trade `#P-009`, whose Has follows have list "spares" and whose Wants is its own, and someone who has nothing the user wants adds a collection on "spares" to a want list open to swaps
- **THEN** the user gets the alert for "spares", with no label, since "spares" no longer has a link that takes part

#### Scenario: A followed want list whose post partner went quiet

- **WHEN** the user has "Someone has what you want" on, takes off Trade `#P-011`, whose Wants follows want list "binary hunt", open to swaps, and whose Has is its own, and rin.trades, who wants nothing of the user's, lists a collection on "binary hunt" on a have list on Trade
- **THEN** the user gets the alert for "binary hunt", with no label and linking to `/trade/for-you?match=any&list=<slug>`, since "binary hunt" no longer has a link that takes part

### Requirement: A post's lists back on Trade

When a post's own list goes back on Trade, it SHALL alert as Want-list alerts and Reverse-direction alerts say for entries other accounts add from then on. An entry added while it was off SHALL NOT alert for it, except one the alert job read in the 24 hours before the return or had not yet read, and one on another account's list that goes on Trade later. But a want list, source list and collection that alerted either person in an earlier run, as Post again can, SHALL NOT alert again.

#### Scenario: A new listing after Post again

- **WHEN** the user has "Someone has what you want" on, posts `#P-017` again, its Wants holding SeoYeon 204Z and open to buying, and rin.trades then lists SeoYeon 204Z on a sale list on Trade that has never held it
- **THEN** within 10 minutes the user has an alert for `#P-017`, labelled For sale

#### Scenario: A listing from while it was off

- **WHEN** the user has "Someone has what you want" on, rin.trades listed SeoYeon 204Z on a sale list on Trade three days before the user posts `#P-017` again, its Wants open to buying, and that sale list stays on Trade
- **THEN** no alert is created for that listing

#### Scenario: The other list comes back on Trade

- **WHEN** after that, posting `#P-017` again alerted rin.trades that `#P-017` wants SeoYeon 204Z from that sale list, and rin.trades then takes the post holding that sale list off Trade and posts it again
- **THEN** the alert job reads that sale list's entries again and alerts the user only for a pair that has alerted neither of them; SeoYeon 204Z already alerted rin.trades, so no alert is created for `#P-017` naming it, and For you still counts it in rin.trades's row

#### Scenario: At most one notification a day

- **WHEN** the user has "Someone has what you want" on, 40 sale listings matching `#P-017`'s Wants, open to buying, were added over the week it was off Trade, and the user posts it again
- **THEN** every alert the exceptions let through that day joins one unread notification for `#P-017`, labelled For sale, and no listing alerts twice
