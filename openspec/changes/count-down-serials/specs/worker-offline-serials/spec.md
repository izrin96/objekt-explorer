# Spec Delta

## ADDED Requirements

### Requirement: Serials between two anchors that count down count down
Two neighbouring anchors of a batch count down when the serial falls, from the lower token to the higher, by exactly the number of tokens from one to the other. An objekt between them SHALL take the lower token's serial minus its token distance to it. An objekt with such an anchor on one side only SHALL be numbered as if the anchors did not count down.

#### Scenario: A late mint inside a run that counts down
- **WHEN** `atom01-chaeyeon-107a` holds v1 serials #3818 on token 123876 and #3816 on token 123878, and token 123877 mints after the v1 cutoff
- **THEN** token 123877 gets serial 3817

#### Scenario: A wider stretch
- **WHEN** a batch holds v1 serials #2815 on token 82872 and #2805 on token 82882, with no known serial between them, and token 82880 mints after the v1 cutoff
- **THEN** token 82880 gets serial 2807

#### Scenario: The edge of a run
- **WHEN** a batch holds v1 serials #554 on token 48626 and #649 on token 48631, and token 48629 mints after the v1 cutoff
- **THEN** token 48629 takes the nearer one's serial plus the token distance to it, as before

#### Scenario: The serials count up
- **WHEN** a batch holds v1 serials #11 on token 1010 and #21 on token 1020
- **THEN** token 1015 gets serial 16, as before
