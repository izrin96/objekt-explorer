# Spec Delta

## MODIFIED Requirements

### Requirement: Trade side items asks
On a sale side, an item SHALL carry what its copies ask:
- `price`, the lowest and highest of its priced copies, when any is priced (a QYOP copy counts as unpriced, whatever price it stores);
- `qyop`, when any copy is QYOP.

A have or want side's items SHALL carry neither. On any side, an item SHALL carry `notes`, its copies' distinct notes, newest first, when any has one. Each field SHALL be optional.

#### Scenario: Prices on a sale side
- **WHEN** a sale list holds Lynn SCO twice, at 10 and 15, with the notes "nego" and "nego"
- **THEN** its item carries `price` `{ min: 10, max: 15 }`, no `qyop`, and `notes` `["nego"]`

#### Scenario: Have side
- **WHEN** a client requests the items of a have list where only Lynn SCO has a note, "small dent"
- **THEN** Lynn SCO's item carries `notes` `["small dent"]`, no other item carries `notes`, and none carries `price` or `qyop`
