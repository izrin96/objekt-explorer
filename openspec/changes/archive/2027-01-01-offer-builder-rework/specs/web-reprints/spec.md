## MODIFIED Requirements

### Requirement: Reprint in one-line summaries
As an exception to Reprint chip, the one-line summary of an offer or trade, in My trades and on a collapsed offer in chat, SHALL mark each reprint it names with the word Reprint after the name, in the viewer's language, in place of the chip. The summary names what the viewer gets first, then what they give, each side behind its mark (see Each side of an offer card says which way it goes in `web-chat`). An ask for any copy SHALL show no mark there (see No mark without a copy).

#### Scenario: My trades row
- **WHEN** rin.t gives the reprint JiWoo 107Z #1270 for mia's SeoYeon 204Z #537, and opens My trades
- **THEN** the row reads "SeoYeon 204Z" behind the mark for coming in and "JiWoo 107Z (Reprint)" behind the mark for going out

#### Scenario: An original
- **WHEN** the same trade gives JiWoo 107Z #12, an original
- **THEN** the row reads "SeoYeon 204Z" and "JiWoo 107Z", with no mark for a reprint

#### Scenario: Any copy asked for
- **WHEN** an open offer asks for any JiWoo 107Z
- **THEN** its row names JiWoo 107Z with no mark

#### Scenario: More objekts than the line names
- **WHEN** a side gives four objekts and only the fourth is a reprint
- **THEN** the line names the first two and "+2", with no mark

### Requirement: Reprint on a collapsed offer
A collapsed offer in a chat thread SHALL show the RS chip on each small thumbnail that stands for a reprint. A thumbnail of an ask for any copy SHALL show none.

#### Scenario: Older countered offer
- **WHEN** a thread holds an older countered offer in which the viewer gives the reprint JiWoo 107Z #1270 for SeoYeon 204Z #537
- **THEN** its collapsed line shows RS on the JiWoo 107Z thumbnail only, and its summary reads "SeoYeon 204Z" and "JiWoo 107Z (Reprint)", each behind its side's mark

#### Scenario: Screen reader
- **WHEN** a screen reader reads that collapsed line
- **THEN** it reads Reprint once, from the summary
