# Spec Delta

## ADDED Requirements

### Requirement: Left-out matches wait 24 hours

A match left out only because the offering side cannot trade it yet, or only because it waits on the Can swap test, SHALL wait 24 hours from the run that first left it out. The 24 hours SHALL run once: no later test, change or restart of the job SHALL extend them. No limit on how many matches wait SHALL drop one. An entry on a list that goes on Trade SHALL count as new at that moment.

#### Scenario: Many matches wait at once

- **WHEN** rin.trades's SeoYeon 204Z is left out for the user's want list "Binary hunt" because it waits on the Can swap test, 70,000 other entries are added to lists on Trade in the next 20 hours, and rin.trades then adds to their want list a collection the user holds on the linked have list "spares"
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming SeoYeon 204Z, labelled Can swap

#### Scenario: Waiting on both in turn

- **WHEN** an entry is first left out because its owner does not hold the objekt, the objekt arrives 20 hours later, the entry then waits on the Can swap test, and that test would first pass 25 hours after the entry was first left out
- **THEN** no alert is created for it

#### Scenario: A list put on Trade with old entries

- **WHEN** rin.trades puts on Trade a have list whose SeoYeon 204Z was added five days ago, it is left out for the user's want list "Binary hunt" because it waits on the Can swap test, and the test passes 10 hours later
- **THEN** the user has an alert for "Binary hunt" naming SeoYeon 204Z

#### Scenario: A want added before the list goes on Trade

- **WHEN** rin.trades, who holds SeoYeon 204Z, adds it to a sale list that is off Trade at 12:00, the user adds SeoYeon 204Z to "Binary hunt", open to buying, at 12:05, and rin.trades puts the list on Trade at 12:08
- **THEN** within 10 minutes of 12:08 the user has an alert for "Binary hunt" naming SeoYeon 204Z, labelled For sale

### Requirement: A change tests a waiting match again

A waiting match SHALL be tested again within 10 minutes of a change to either person that can let it pass: a change to their lists, posts, hides, blocks, trade block or Cosmo links; an alert turned on; or an objekt whose collection is on one of their have or sale lists reaching a linked address, or becoming transferable. For an objekt, the 10 minutes SHALL run from when the transfer or the change is indexed. A trade block that reaches its end date SHALL count as a change.

#### Scenario: The user receives what the other person wants

- **WHEN** a match for "Binary hunt" waits on the Can swap test, rin.trades wants Nien 205Z, Nien 205Z is on the user's linked have list "spares" but the user no longer holds a copy, and a copy then reaches the user's linked address
- **THEN** within 10 minutes of the transfer being indexed the user has an alert for "Binary hunt", labelled Can swap

#### Scenario: The objekt becomes transferable

- **WHEN** a sale listing matches "Binary hunt", open to buying, but waits because rin.trades's copy is not transferable, and the copy becomes transferable 5 hours later
- **THEN** within 10 minutes of that being indexed the user has an alert for "Binary hunt", labelled For sale

#### Scenario: A trade block runs out

- **WHEN** a match between the user and rin.trades waits on the Can swap test, rin.trades is given a trade block that ends 6 hours later, and meanwhile rin.trades's want list gains a collection the user holds on "spares"
- **THEN** no alert is created while the trade block is active, and within 10 minutes of its end the user has the alert

#### Scenario: A bump brings back an idle post

- **WHEN** a match between the user and rin.trades waits on the Can swap test only because the post holding rin.trades's want list is idle, and rin.trades bumps their posts
- **THEN** within 10 minutes the user has an alert for "Binary hunt", labelled Can swap

### Requirement: Every waiting match is tested every 6 hours

Every waiting match SHALL be tested at least once every 6 hours whether or not a change was seen. A match whose change the system missed SHALL alert within 6 hours of the change, unless its 24 hours end first.

#### Scenario: A missed change

- **WHEN** a match waits on the Can swap test, the cache server is down while rin.trades adds to their want list a collection the user holds on "spares", and 8 of the match's 24 hours have passed
- **THEN** within 6 hours of that edit the user has the alert, labelled Can swap

#### Scenario: A missed change near the end

- **WHEN** the same edit is missed after 23 of the match's 24 hours, and no test runs for the match before the 24 hours end
- **THEN** no alert is created for it

### Requirement: Only a match already waiting can alert later

A match left out for any other reason SHALL not alert later, in either direction: the user's own entry is newer than the other person's, their alert was off, their list was off Trade or not open to it, or either had blocked the other. A match already waiting SHALL wait on through such a change, within the same 24 hours. While the job still reads a new entry again for a late save, for about 20 minutes, a changed setting, list or block SHALL count as made before it.

#### Scenario: A want added later

- **WHEN** rin.trades lists SeoYeon 204Z, which rin.trades holds, on a sale list on Trade at 12:00, and the user adds SeoYeon 204Z to "Binary hunt", on Trade and open to buying, at 17:00
- **THEN** the user gets no alert for that listing, For you counts the match, and rin.trades gets "Someone wants what you have" if they have that alert on

#### Scenario: Alert turned on later

- **WHEN** the user has "Someone has what you want" off, rin.trades lists SeoYeon 204Z, which is on "Binary hunt", at 12:00, and the user turns the alert on at 17:00
- **THEN** no alert is created for that listing, and a SeoYeon 204Z that another account lists after 17:00 alerts as usual

#### Scenario: Unblocked later

- **WHEN** the user has blocked rin.trades, rin.trades lists SeoYeon 204Z, which is on "Binary hunt", at 12:00, and the user unblocks them at 17:00
- **THEN** no alert is created for that listing

#### Scenario: Blocked while waiting

- **WHEN** a match between the user and rin.trades has waited 2 hours on the Can swap test, the user blocks rin.trades for an hour and unblocks them, and rin.trades then adds to their want list a collection the user holds on "spares"
- **THEN** within 10 minutes the user has the alert, and the match would have stopped waiting 24 hours after it was first left out

### Requirement: A busy run carries tests over

One run SHALL make at most 1,000 Can swap tests. The tests left SHALL be made first in the runs after it, oldest first, and none SHALL be dropped, so an alert that waits on one can take longer than 10 minutes. A match's 24 hours SHALL not stop while its test is carried over.

#### Scenario: More tests than one run makes

- **WHEN** changes and new entries in one run call for 1,400 Can swap tests
- **THEN** that run makes 1,000 of them, and the next run makes the other 400 before any newer one

## MODIFIED Requirements

### Requirement: Want-list alerts
For each of a user's want lists, whether or not it is on Trade, except a post's own list while its side is off Trade (see Alerts leave out a post's lists off Trade), the system SHALL notify the user when an entry for a collection on that want list is newly added to another account's discoverable have list bound to a Cosmo profile, or to such a sale list set to Sell or swap, when the want list is open to swaps, or to such a sale list when the want list is open to buying (see `web-lists` Want list match option and Sale list Open to), as Which matches alert says. Which of another account's lists take part SHALL follow the same rules as For you (see `web-trade-for-you` Account-wide matches): an idle list does not alert, and neither does a hidden, blocking, blocked or trade-blocked account's list. It SHALL also notify when such a list becomes discoverable. The user's own entry SHALL have been there first (see Only a match already waiting can alert later). The alert SHALL arrive within 10 minutes, including when entries are committed out of order, except when a busy run carries its test over (see A busy run carries tests over). An entry SHALL still alert when its save commits up to 10 minutes after it began. A stop of the alert job SHALL delay alerts, not drop them: once the job runs again, every entry added in the meantime SHALL alert, each at most once. Losing the cache server SHALL neither skip nor repeat an alert for a newly added entry; a change to a waiting match that is lost with it SHALL be found as Every waiting match is tested every 6 hours says. Alerts SHALL be grouped per want list, as One unread alert per list and A list alerts once a day say. While a list's notification is unread, further matches SHALL update its count and objekts instead of creating new ones. A given want list, source list and collection SHALL alert at most once, even if the entry is removed and added again.

No want-list alert SHALL be created while the user has "Someone has what you want" off (see Notification settings).

**Can swap.** The Can swap test applies to a swap match whose want list is in a post with a have list of the user's, or a sale list of the user's set to Sell or swap, that it can swap with. It SHALL be the one For you applies on the page the alert opens: Compare with naming the alert's want list, which compares that list and its linked list (see `web-trade-browse` Matches and Compare with). It passes when one of the other account's posts can swap with that pair: it holds a collection on the alert's want list, and its want list, open to swaps, wants a collection the user still owns on the list linked to that want list (see `web-trade-browse` Matches to the signed-in viewer). The post holding the new match need not be that post.

The alert's target SHALL be For you with Compare with naming that want list (see `web-trade-browse`): `/trade/for-you?match=mutual&list=<want-list-slug>` for a Can swap alert, and `/trade/for-you?match=any&list=<want-list-slug>` for any other. A grouped notification SHALL lead to the target of the match that leads it (see A Can swap match leads an unread alert). A notification made before the Any or Can swap choice existed SHALL lead to `match=any`, and one made under that choice SHALL keep its target.

No alert SHALL be created for:
- the user's own lists;
- a hidden partner;
- an entry its have or sale list's owner cannot trade, because none of their linked addresses holds it or it is not transferable.

Whether the user already owns a copy of the collection SHALL not matter, as on For you: a want list can ask for another copy.

An entry left out only because its owner cannot trade it yet, or only because it waits on the Can swap test, SHALL wait for 24 hours from the run that first left it out (for an entry added to a list already on Trade, about 24 hours from when it was added), as Left-out matches wait 24 hours says. It SHALL alert on the first run that finds it passes, and after those 24 hours it SHALL not alert. A For sale match, and a swap match on a list with no such post, SHALL never wait on the Can swap test.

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

### Requirement: A post's lists back on Trade

When a post's own list goes back on Trade, it SHALL alert as Want-list alerts and Reverse-direction alerts say for entries other accounts add from then on. An entry added while it was off SHALL NOT alert for it, except one the alert job had not yet read, one so new that the job still reads it again for a late save, and one on another account's list that goes on Trade later. A match that was already waiting when the list left Trade SHALL wait on, within the same 24 hours (see Only a match already waiting can alert later). But a want list, source list and collection that alerted either person in an earlier run, as Post again can, SHALL NOT alert again.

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
