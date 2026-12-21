# Spec Delta

## ADDED Requirements

### Requirement: Add objekts leaves out what can't be transferred
On a have or sale side, Add objekts SHALL show Not transferable on a copy that can't be transferred and SHALL not let it be ticked. The side SHALL not take such a copy whatever is sent (see `web-lists` Bound lists take transferable copies only).

#### Scenario: A gridded copy in the grid
- **WHEN** the viewer opens Add objekts on have side "spares", bound to "rin", which holds SeoYeon 204Z #7 that can't be transferred
- **THEN** #7 shows Not transferable, and activating it ticks nothing and leaves Add as it was

#### Scenario: Want side
- **WHEN** the viewer opens Add objekts on a want side
- **THEN** every collection can be ticked as before, with no Not transferable mark

### Requirement: Remove what can't be transferred, in the preview
Under a have or sale side whose entries include ones that can't be transferred, the preview SHALL offer Remove the ones that can't be transferred beside What Trade leaves out, in the preview. It SHALL open the remove confirmation for exactly those entries and remove only them; entries left out only because the profile no longer owns them SHALL stay.

#### Scenario: A post's own have side
- **WHEN** the Has of the viewer's post `#P-007`, a post-only list, holds 12 objekts of which 3 can't be transferred, and the viewer activates Remove the ones that can't be transferred and confirms
- **THEN** those 3 leave the side, the other 9 stay, and the note under the side no longer counts them

#### Scenario: Only objekts no longer owned
- **WHEN** a side's left-out objekts are all ones the viewer's linked profiles no longer own, and every other one can be transferred
- **THEN** the note says how many won't show, and there is no remove button
