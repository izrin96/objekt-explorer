# Spec Delta

## MODIFIED Requirements

### Requirement: Version filter
A profile's collection page and the page of a list bound to a profile SHALL offer a Version filter with All, Original and RS, All being the default, for every visitor. Trade SHALL offer it too (see `web-trade-browse` Version filter on Trade), and so SHALL some lists that name no copies (see Version filter on a list that names no copies). RS SHALL read Reprint to assistive technology. No other list, nor the Cosmo spin account's collection page, SHALL offer it.

#### Scenario: Reprints of a collection
- **WHEN** a visitor opens rin.t's collection, which holds JiWoo 107Z #12 and the reprint #1270, and chooses RS
- **THEN** the grid shows #1270 and not #12, and the count line counts only what is shown

#### Scenario: A bound have list
- **WHEN** a visitor chooses Original on rin.t's have list "spares", bound to a profile
- **THEN** every reprint on it is hidden

#### Scenario: A want list
- **WHEN** a visitor opens mia's want list, which wants JiWoo 107Z
- **THEN** there is a Version filter, on All

## ADDED Requirements

### Requirement: Version filter on a list that names no copies
A want list SHALL offer the Version filter, for every visitor, while an entry of it can be a reprint (see `web-lists` Version of an entry). A sale list not bound to a profile SHALL offer it while an entry of it names a version. Either SHALL also offer it while a version is chosen, and until the page is left when it was opened with one. Neither the other filters nor Compare SHALL make it come or go. Its control, URL parameter, chip and Reset SHALL be those of the other lists.

#### Scenario: A want list with no version named
- **WHEN** a visitor opens a want list that wants JiWoo 107Z as Any
- **THEN** the Version filter shows

#### Scenario: Nothing can be a reprint
- **WHEN** a want list holds only Lynn CC366, a Cream02 objekt
- **THEN** there is no Version filter

#### Scenario: A sale list that names none
- **WHEN** no entry of an unbound sale list names a version
- **THEN** there is no Version filter

#### Scenario: A link with a version
- **WHEN** a visitor opens that sale list with `?version=reprint`
- **THEN** the filter shows on RS with its chip, and choosing All brings every entry back and leaves the filter and the focus where they are

#### Scenario: Another filter
- **WHEN** a visitor filters a want list by a member whose wants can't be reprints
- **THEN** the Version filter stays

### Requirement: What Version keeps on a want list
As an exception to What the Version filter matches, on a want list RS SHALL keep a want for RS, and a want for Any of a collection that can be a reprint. Original SHALL keep a want for Original and a want for Any. A tile SHALL look as it does without the filter. The filter SHALL combine with every other filter, the search, Compare and Show my matches, and SHALL not change rule tiles.

#### Scenario: Wants under RS
- **WHEN** a want list wants JiWoo 107Z as RS, SeoYeon 104Z as Any, Lynn 101Z as Original and Lynn CC366 as Any, and a visitor chooses RS
- **THEN** JiWoo 107Z shows with RS, SeoYeon 104Z shows with no version, and the count line says 2

#### Scenario: Wants under Original
- **WHEN** the visitor chooses Original
- **THEN** SeoYeon 104Z, Lynn 101Z and Lynn CC366 show, and JiWoo 107Z does not

#### Scenario: Both versions wanted
- **WHEN** the list wants JiWoo 107Z as Original and as RS, and a visitor chooses RS
- **THEN** only its RS tile shows, with its own count

#### Scenario: The owner sets a version while filtering
- **WHEN** mia has chosen RS on their own want list and sets an RS tile to Original
- **THEN** the tile leaves the page, and shows again under All

### Requirement: What Version keeps on an unbound sale list
As an exception to What the Version filter matches, on a sale list not bound to a profile RS SHALL keep the entries marked as RS, and Original those marked as Original and every entry of a collection that can't be a reprint. An entry with no version, of a collection that can be a reprint, SHALL show under All only.

#### Scenario: A sale list with both
- **WHEN** an unbound sale list has JiWoo 107Z as Original at $5.00 and as RS at $2.00, with Combine on, and a visitor chooses RS
- **THEN** its tile shows the RS price alone

#### Scenario: No version said
- **WHEN** that list also has SeoYeon 104Z with no version
- **THEN** SeoYeon 104Z shows under All, and under neither Original nor RS
