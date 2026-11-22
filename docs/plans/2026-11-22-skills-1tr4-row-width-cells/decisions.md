# skills-1tr4 decisions

2026-11-22 | Q1 RULING | A: the mod measures cells per grapheme cluster (Unicode 17 wide table, rounded up where the host adds cells); the row Text gets wrap="truncate-end" as a backstop; reco A | the owner: "Go with reco". Never below Bun.stringWidth plus the host +1 list on every code point and the 5,225 Emoji 17 test sequences; the backstop covers terminal-probed ZWJ widths |
2026-11-22 | Q2 RULING | A: clean drops characters that draw nothing (Default_Ignorable_Code_Point plus U+FFF9-FFFB, U+1107F, U+13430-1343F, U+16FE4), kept inside an RGI emoji and for a variation selector after its cluster start; reco A | the owner: "Go with reco". The host draws them as nothing by default and as <U+XXXX> (8 cells) in its hidden-character mode |
2026-11-22 | Q3 RULING | B: keep 0 cells for the combining marks Bun 1.3.11 counts as 1 (the mod follows wcwidth and the terminal); reco B | the owner: "Go with reco". Host Bun 1.4.4 unsourced; the Q1 backstop cuts such a row's end, never wraps it
2026-11-22 | Q4 RULING | A: keep U+200C and U+200D everywhere; drop the rest of the hidden list; reco A | the owner: "Go with reco". Emoji-test lines changed 0 of 5,225 (was 1,053); 5 of 5 shaping cases kept
2026-11-22 | D1 RULING | A: each row part capped at PART_UNITS = 1024 UTF-16 units, cut on a cluster boundary, then …; reco A | the owner: "Go with reco" (an explicit go makes the default a ruling). rowText at most 1.6 ms at any title length
2026-11-22 | D2 RULING | A: accept clean's linear pane cost (2.2-2.6 µs per unit worst found); no pane cap in this ticket; reco A | the owner: "Go with reco"
2026-11-22 | D3 RULING | A: no maxLines on the row; the backstop is the terminal's; reco A | the owner: "Go with reco"
2026-11-22 | D4 RULING | A: keep the space clean puts where a dropped character would join two clusters; reco A | the owner: "Go with reco". Without it a split flag re-pairs into another flag
2026-11-22 | D5 RULING | A: accept that a dropped U+200B can change the pane's Markdown; reco A | the owner: "Go with reco". 19 of 6,945 real files change, by U+FEFF and U+200B only
2026-11-22 | D6 RULING | A: record the flaky store tests, the one runner hang and the pipe truncation in What the planner saw; propose a bean for the store-test flakiness; file none from this plan; reco A | the owner: "Go with reco"
