# Spec Delta

## MODIFIED Requirements

### Requirement: Indexer delay
The system SHALL know how far the indexer has read the chain: the time of the newest block whose transfers it has recorded, or, when a transfer is held waiting for its objekt's metadata, the time just before the oldest held transfer, whichever is earlier. It SHALL refresh this at least every 3 minutes. The indexer is **behind** when that time is more than 5 minutes old, or when it could not be determined for more than 5 minutes.

While the indexer is behind:
- every in-progress trade page SHALL show a notice once, as a neutral strip above the status card: transfers sent after a given time aren't seen yet, and nothing sent is lost;
- a trade SHALL NOT expire, and no stall reminder SHALL be sent, unless the indexer has read the chain past the moment the expiry or reminder was due;
- a request to cancel an in-progress trade, or to confirm a leg by hand (see Receiver confirms a leg), SHALL be refused with "We can't see the latest transfers yet. Try again in a few minutes."

The notice SHALL disappear, and these rules SHALL lift, within 3 minutes of the indexer catching up. Any expiry or reminder that was held SHALL then happen as usual.

#### Scenario: Indexer stalled
- **WHEN** the indexer has recorded nothing past 14:02 and it is now 15:30
- **THEN** every in-progress trade page shows, above the status card, that transfers after 14:02 aren't seen yet

#### Scenario: Notice not repeated
- **WHEN** the indexer is behind and the trade is past its expiry
- **THEN** the strip is the only place that explains the delay; the deadline and the Timeline say only that the end is paused

#### Scenario: Expiry held
- **WHEN** a trade reaches 14 days after accept while the indexer is 3 hours behind, and the giver's transfer happened 2 hours ago
- **THEN** the trade doesn't expire; once the indexer catches up, the leg verifies instead

#### Scenario: Cancel while behind
- **WHEN** a party who just received an objekt asks to cancel while the indexer is behind
- **THEN** the cancel is refused with the message, and the trade stays in progress

#### Scenario: Mark as received while behind
- **WHEN** a receiver confirms Mark as received while the indexer is behind
- **THEN** it is refused with the same message, and the leg stays waiting

#### Scenario: Caught up
- **WHEN** the indexer catches up
- **THEN** within 3 minutes the notice is gone, and cancel, Mark as received, expiry and reminders behave as before

#### Scenario: Held transfer holds the expiry
- **WHEN** the indexer has read the chain to 15:30, a giver's send of a fresh mint at 14:10 is held because Cosmo's metadata is down, and the trade's expiry falls at 14:30
- **THEN** the indexer counts as read only to just before 14:10, the trade doesn't expire, and once the send is replayed the leg verifies instead

### Requirement: Receiver confirms a leg
While a trade is in progress, the receiver of a waiting leg SHALL be able to close it as **confirmed**: received with no transfer the tracker matched. Only the receiver SHALL be able to confirm, only while the leg is waiting with no wrong copy on it waiting for an answer, and only after confirming in a dialog that says the trade won't count as verified or, once it completes, take feedback, and that to call the deal off they ask to cancel instead (see Ask to cancel). The dialog SHALL also say that an objekt just sent to a linked profile shows as verified by itself in a few minutes. A refused request SHALL leave the trade unchanged. A confirmation SHALL not be undone.

Before it closes the leg, the system SHALL read every transfer mined before the request, waiting up to 20 seconds. It SHALL refuse the request when the giver has sent the receiver an objekt of the leg's collection that fits a waiting leg between the two, in this trade or another, or is a wrong copy for one, and that trade didn't show it when the request was made. The refusal SHALL say that a delivery has arrived and that the trade updates in a few minutes. When the system can't tell whether every transfer is read, it SHALL refuse as while the indexer is behind (see Indexer delay).

#### Scenario: Confirm a leg
- **WHEN** the user receives Kotone 113Z from binary.bin, it went to a friend's profile at the user's request, and the user chooses Mark as received and confirms
- **THEN** the leg closes as confirmed, progress counts it, and its objekt is no longer reserved

#### Scenario: Last leg
- **WHEN** the user confirms the only leg still waiting
- **THEN** the trade shows Completed, and both parties are notified

#### Scenario: Not the receiver
- **WHEN** the giver, or an account outside the trade, asks to confirm the leg
- **THEN** it is refused, and the trade is unchanged

#### Scenario: Already closed
- **WHEN** the user asks to confirm a leg that verified, broke or ended with its trade a moment earlier
- **THEN** it is refused, and the trade page shows the leg as it now stands

#### Scenario: A wrong copy waits on the leg
- **WHEN** binary.bin sent a different copy for the leg and the user hasn't accepted or declined it
- **THEN** Mark as received doesn't show, and a request to confirm the leg is refused until the copy is decided

#### Scenario: Dismissed dialog
- **WHEN** the user chooses Mark as received and then cancels the dialog
- **THEN** nothing changes

#### Scenario: Calling the deal off
- **WHEN** the user opens Mark as received on a leg binary.bin never sent, because the two agreed to redo the deal
- **THEN** the dialog says that to call the deal off they ask to cancel instead, and Mark as received is only for objekts they did get

#### Scenario: Just sent
- **WHEN** binary.bin sent Kotone 113Z to the user's linked profile a minute ago, the leg still shows Waiting, and the user confirms Mark as received
- **THEN** it is refused with "It has arrived at your profile. This trade shows it in a few minutes.", and the leg then verifies as usual, so the trade can still count as verified

#### Scenario: One of two copies sent
- **WHEN** binary.bin owes the user two copies of Nien 205Z, any serial, has sent one a minute ago, and the user confirms Mark as received on either of them
- **THEN** it is refused, one leg verifies with that transfer, and the other stays Waiting

#### Scenario: Verified during the request
- **WHEN** binary.bin owes the user two copies of Nien 205Z, any serial, has sent one, the user confirms Mark as received on one of them, and the other verifies with that transfer before the request is done
- **THEN** it is refused, and that leg stays Waiting

#### Scenario: Two trades owe the same collection
- **WHEN** two trades with binary.bin each owe the user one Nien 205Z, any serial, one was sent a minute ago, and the user confirms Mark as received in the newer trade
- **THEN** it is refused; the older trade's leg verifies with that transfer, and after that the user can confirm the newer one

#### Scenario: A different copy just sent
- **WHEN** the trade asks for SeoAh 203Z #722, binary.bin sent #801 a minute ago, and the user confirms Mark as received before the trade shows it
- **THEN** it is refused, and the user is then asked to accept or decline #801

#### Scenario: A different copy already declined
- **WHEN** the user declined #801, later got #722 at a friend's profile, and confirms Mark as received
- **THEN** the leg closes as confirmed

#### Scenario: Dialog
- **WHEN** the user opens Mark as received
- **THEN** the dialog says that an objekt just sent to a profile they linked shows as verified by itself in a few minutes
