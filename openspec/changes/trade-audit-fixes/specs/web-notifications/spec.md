# Spec Delta

## ADDED Requirements

### Requirement: Whose transfer a verified note names
A notification that a transfer was verified SHALL name its sender from the reader's side: "{partner}'s transfer is verified", or "Your transfer to {partner} is verified". When one check verified transfers of both, or the notification was written before the sender was recorded, it SHALL read "A transfer in your trade with {partner} is verified". A different copy the receiver accepts SHALL count as its sender's transfer.

#### Scenario: The user sent first
- **WHEN** the user's transfer to binary.bin is verified and binary.bin has sent nothing
- **THEN** the user's bell reads "Your transfer to binary.bin is verified" with "1 of 2", and binary.bin's reads that the user's transfer is verified

#### Scenario: Both in one check
- **WHEN** one check verifies a transfer of the user's and one of binary.bin's, and the trade still waits on others
- **THEN** both bells read that a transfer in the trade is verified, naming neither as the sender

#### Scenario: An older notification
- **WHEN** the bell shows a verified note written before the sender was recorded
- **THEN** it reads "A transfer in your trade with binary.bin is verified"

#### Scenario: An accepted different copy
- **WHEN** the user accepts the different copy binary.bin sent, and the trade still waits on others
- **THEN** binary.bin's bell reads "Your transfer to" the user "is verified", and the user's reads "binary.bin's transfer is verified"
