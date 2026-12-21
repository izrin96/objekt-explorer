# Spec Delta

## MODIFIED Requirements

### Requirement: The post as it was reported
A report that names a post SHALL keep what the post was when the report was filed: its name, its tags, the name and type of each of its lists, each list's description, and whether it was on Trade. Editing or renaming the post, taking it off Trade, deleting it or its lists, or deleting the account SHALL not change what the report kept. Attaching a post SHALL add no message text. A report filed before posts had names SHALL show none.

#### Scenario: Edited after the report
- **WHEN** rin.trades renames "spares" to "trades" and rewrites its description after kaede.k reported it
- **THEN** the console still shows the report's post as "spares" with the old description

#### Scenario: Account deleted
- **WHEN** rin.trades, reported from the post "spares", deletes the account, which deletes its lists
- **THEN** the report still shows "spares" with its tags, lists and descriptions as reported

#### Scenario: Post renamed after the report
- **WHEN** kaede.k reported rin.trades's post named "Spare SeoYeons", and rin.trades renames it "Spares"
- **THEN** the console shows the report's post named "Spare SeoYeons"
