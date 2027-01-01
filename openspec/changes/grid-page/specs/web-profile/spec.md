# Spec Delta

## MODIFIED Requirements

### Requirement: Profile layout and privacy
`/@<nickname>` SHALL resolve a nickname or address to a profile, show its banner, identity,
linked socials when the owner allows, four summary counts and tabs for Collection, Activity
History (at `/@<nickname>/trades`), Progress and Lists, and for its owner Grids (see `web-grids`). Every profile SHALL show in full to every visitor, Grids aside. The owner SHALL see an Edit action opening the profile edit dialog.
An unknown nickname SHALL show the not-found surface.

#### Scenario: Private profile
- **WHEN** a visitor opens a profile that was marked private before this change
- **THEN** the full profile shows, with its objekts, pins and transfers

#### Scenario: Tabs
- **WHEN** a visitor opens any page of a profile that is not their own
- **THEN** the tabs are Collection, Activity history, Progress and Lists, and there is no Statistics tab
