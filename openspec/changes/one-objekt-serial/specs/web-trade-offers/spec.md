# Spec Delta

## ADDED Requirements

### Requirement: A serial stored for one objekt marks only that objekt exact
A stored serial that holds for one offline objekt only (see `worker-offline-serials`) SHALL make that objekt's serial read with no mark while the site shows the stored serial. It SHALL NOT remove "~" from any other objekt of the range.

#### Scenario: Nothing else pins the range
- **WHEN** a range of a post-cutoff offline collection holds only a serial stored for one objekt, 38 on token 29519351, and an offer holds 29519351 and 29519352
- **THEN** 29519351 reads "#38" and 29519352 reads with "~"

#### Scenario: Reads pin the range
- **WHEN** the same range also holds confirmed serials that agree on one count, and confirmed serials are enabled
- **THEN** both serials read with no mark
