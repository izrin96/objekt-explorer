# Spec Delta

## MODIFIED Requirements

### Requirement: Rules on a post
A post whose want list holds rules SHALL show each rule in its Want strip as one tile, above the strip's thumbnails and as tall: a small stack of cards (see Cards in a rule's stack), then the rule's name with one muted line under it (see Name of a rule on a post). The tile SHALL have no box and no RULE badge. Its text SHALL wrap in full, never cut. Activating a tile the viewer has objekts for SHALL list them; any other tile SHALL not be a control.

#### Scenario: Rule tile
- **WHEN** jinsoul.blue's WTT post wants the rule CC366, any member, and the viewer's bound have list holds Lynn CC366 and Nien CC366
- **THEN** the Want strip starts with one tile reading "Any CC366" and "tripleS · 2 you have", its front card ringed, and no card per member

#### Scenario: Only a rule
- **WHEN** a post's want list holds the rule SoHyun and Xinyu, any season, any class, and nothing else
- **THEN** its Want side shows that stack with "Any SoHyun or Xinyu" beside it, and the words "any season" and "any class" appear nowhere on the post

#### Scenario: Many members on a phone
- **WHEN** a rule names 8 members and the post is shown at 390 px
- **THEN** all 8 names are readable, wrapped beside the stack, and the page does not scroll sideways

### Requirement: Rule counts on a post
For a signed-in viewer, each rule tile SHALL, only when N is above zero, read "N you have" in place of how many objekts the rule wants, and carry the match ring on its front card. N is the rule's objekts on the viewer's bound have lists, still owned, by the rules of Matches to the signed-in viewer. A tile whose N is zero SHALL show no such count and no ring. A rule's objekts SHALL count in the person's header sentence, the list's count and Can swap like objekts added by hand.

#### Scenario: Counted like objekts
- **WHEN** that post's want list also holds the 3rd edition rule, of which the viewer has 2, and Kotone CC302, which the viewer has, and jinsoul.blue has 4 the viewer wants
- **THEN** the row reads "You can swap 4 · They have 4 you want · You have 5 they want"

#### Scenario: Signed out
- **WHEN** a visitor without a session sees the post
- **THEN** the rule tiles show their names and how many objekts each rule wants, with no "you have" count and no ring

#### Scenario: Zero you have
- **WHEN** a signed-in viewer's bound have lists hold none of the objekts a rule tile covers
- **THEN** the tile shows its stack, name and how many objekts the rule wants, with no "0 you have" and no ring

### Requirement: Tag help
The matching help (the ? beside Mutual only) SHALL be tables only, with no bulleted sentences, in four sections: Post tags, What matches your want list, What counts toward Mutual, and Good to know. A yes or no cell SHALL show a mark, with its word for screen readers.

#### Scenario: Post tags
- **WHEN** the viewer opens the matching help
- **THEN** the tag table describes WTT as a Swap post, WTB as a Buy post or a Swap or Sell post that would also pay, and WTS as a Sell post, each with what it matches, and notes that a Swap post that would also pay carries WTT and WTB. WTT matches the viewer's want lists open to swaps, their have lists and their sale lists open to swaps; WTB matches their sale lists; WTS matches their want lists open to buying and, on a Sell or swap post, those open to swaps

#### Scenario: Open to grid
- **WHEN** the viewer reads What matches your want list
- **THEN** their have list is marked for Swaps only and Swaps or buying and not for Buying only, their sale list for Swaps or buying and Buying only and not for Swaps only, their sale list open to swaps for all three, and a note says it works the same the other way

#### Scenario: Mutual table
- **WHEN** the viewer reads What counts toward Mutual
- **THEN** a have list against the want list linked to it, open to swaps, is marked yes, a sale list open to swaps against the want list linked to it, open to swaps, is marked yes, have and want lists on different posts or with no link are marked no, a sale list set to Sell only on either side and a want list set to Buying only are marked no, and a note says the score is the smaller of the two sides

#### Scenario: Good to know
- **WHEN** the viewer reads Good to know
- **THEN** labelled rows say that a post is a have or sale list and the want list linked to it, that all of a person's lists count toward one-way matches while Can swap counts inside one post of each person, what Compare with narrows to, that only objekts still owned and transferable count, that hidden and blocked people never show, and that a want list's rule counts like the objekts it covers, once per collection, and shows on a post as one small stack of cards with how many of the viewer's it takes, and no bulleted sentences follow

## ADDED Requirements

### Requirement: Name of a rule on a post
A rule's name on a post SHALL be "Any" and the first of these it has: its members joined with "or"; its collection's short name; its season, class and editions; its artist. The line under it SHALL hold, joined with " · " and leaving out what the name says or the rule leaves open: the artist; season, class and editions; how many objekts the rule wants now, whatever the feed's filters; and "Prio" with its prio members.

#### Scenario: Members
- **WHEN** a rule wants SoHyun and Xinyu of tripleS, any season, any class, and takes 963 objekts
- **THEN** its tile reads "Any SoHyun or Xinyu" and "tripleS · 963 objekts"

#### Scenario: Members of one set
- **WHEN** a rule wants SeoYeon in Cream02 First, and takes 20 objekts, of which the viewer has 3
- **THEN** its tile reads "Any SeoYeon" and "tripleS · Cream02 FCO · 3 you have"

#### Scenario: Any member of a set
- **WHEN** a rule wants Cream02 First, 3rd edition, any member, and takes 96 objekts
- **THEN** its tile reads "Any Cream02 FCO 3rd" and "tripleS · 96 objekts"

#### Scenario: Prio
- **WHEN** a rule wants CC366 with prio Lynn, and takes 12 objekts
- **THEN** its tile reads "Any CC366" and "tripleS · 12 objekts · Prio Lynn"

#### Scenario: A whole artist
- **WHEN** a rule wants any tripleS objekt
- **THEN** its tile reads "Any tripleS", and the line under it holds the count without naming the artist again

#### Scenario: Filtered feed
- **WHEN** the viewer filters Browse to Special class, and 40 of the 963 objekts a rule wants are Special
- **THEN** its tile still reads "963 objekts"

### Requirement: Cards in a rule's stack
A rule's stack SHALL hold up to three different objekts the rule wants now, only ones the feed's filters keep. From front to back, each SHALL be chosen by, in order: a member not in the stack yet before one that is; an objekt the viewer has before one they don't; the last added to the list first. A rule that wants fewer than three SHALL show as many cards as it wants. Its cards SHALL not be controls, and a screen reader SHALL hear the tile's words only.

#### Scenario: Different members
- **WHEN** a rule wants every Cream02 First objekt, and the last three added are all SeoYeon's
- **THEN** its stack shows three different members

#### Scenario: Two members
- **WHEN** a rule wants SoHyun and Xinyu, and the viewer has SoHyun objekts only
- **THEN** a SoHyun the viewer has is in front, a Xinyu is behind it, and the third is another SoHyun the viewer has

#### Scenario: The viewer's own first
- **WHEN** the viewer has one of the objekts a rule wants
- **THEN** that objekt is the front card, ringed, and the cards behind it are others the rule wants

#### Scenario: Filtered feed
- **WHEN** the viewer filters Browse to Special class
- **THEN** the stack of a rule that wants every class shows Special objekts only

#### Scenario: One objekt left
- **WHEN** a rule skips what its owner has, and wants one objekt now
- **THEN** its stack is that one card, and its line reads "tripleS · 1 objekt"

### Requirement: Rule stacks in the composer
The composer's preview SHALL show each rule of its Wants side with the stack, name and line Trade gives it to a visitor, beside the rule's menu and ratio. It MAY pick other cards than Trade does. A rule that wants nothing now SHALL show one empty card and "0 objekts".

#### Scenario: Preview of a rule
- **WHEN** the viewer adds the rule CC366 with prio Lynn to Wants, and it wants 12 objekts
- **THEN** the preview shows a stack of three CC366 cards, "Any CC366" and "tripleS · 12 objekts · Prio Lynn", with the rule's menu beside it

#### Scenario: Ratio
- **WHEN** the viewer gives that rule the ratio 2 on a Swap post
- **THEN** "2:1" shows beside "Any CC366", in the preview and, once posted, on Trade
