# Memory Bureau 2035: The Bureau of Temporal Immigration

## Concept
A single-player browser deduction game set in a 2035 time-travel immigration office. Every crossing blurs a traveller's memory. As the Officer, you question a traveller's recorded testimony to work out which era they came from, then bet on whether the memory at the heart of the case was real or a Mandela-effect fiction. Every round becomes a node in a shared Memory Atlas showing how the player community remembers, misremembers and calibrates.

Problem: people increasingly can't tell what they know from what they absorbed (misinformation effect, Mandela effect, AI content). The game trains calibration: knowing which memories are fact and which are story. Fiction is never the villain; it is loved, but labelled.

## Data (three MongoDB Atlas collections)
1. entries: typed content, field type = record | rumour | question | case | persona | landingLine.
- record: text, category (everyday, technology, events, culture), eraStart, eraEnd, 2 checked sources {title, url, snippet}.
- rumour: text, actualVersion, category, eraTag, fictionScore 0-1 (partial truths allowed, e.g. Hesse's Siddhartha vs the historical Gotama ~0.6), sources, clearly labelled fiction.
- question: text, category. case: personaId, originYear, centralClaimId, note. persona: name, year, role. landingLine: approved text.
2. testimonies: caseId, originYear, answers (bounded list), origin = authored | player | reconstructed, status = approved | pending, server-owned createdAt. TTL index deletes pending testimonies after 7 days. Only approved testimonies with createdAt older than 12 hours are eligible for cases.
3. memoryNodes: caseId, fictionScore (x), belief (y = stated chance it was fiction), confidence, feeling, mode, eraErrorYears, questionsAsked, score, isDemo, server createdAt.

Keep sources, answers and all arrays small and bounded. Validate every write in app code before saving.

## Atlas Search (managed)
- Free-form officer questions are matched by meaning to the nearest bank question with managed collection search (platform-managed embeddings), so the testimony can answer.
- Sources Library: keyword, fuzzy and meaning search over records and rumours, showing the returned relevance scores.
- If search fails, say so plainly and fall back to category browsing.

## AI features (grounded and user-triggered)
- The Archivist (Betal): a riddle-style hint built only from evidence retrieved for the current case. Costs 10 s. Never reveals the real/fiction label. If evidence is insufficient, Betal declines in character.
- Reconstructed testimony: if the stored testimony doesn't cover a question, the AI answers in persona using only that era's records, stamped "RECONSTRUCTED", or declines if evidence is thin. Solves the cold start.
- The Examiner: a two-sentence, dry, funny verdict after each round, based on the round's actual data.
- Moderation: player text is AI-reviewed before storage and shown to others only after approval. The About page notes moderation is not perfect.
- Dig deeper: after a reveal, an optional button finds at most 3 attributable public-web sources on that item.

## Officer mode (main loop)
1. Briefing: choose 1, 2.5 or 5 minutes (1 min default).
2. Case file: blurred silhouette, persona note, central claim (e.g. "I clearly remember the Monopoly man's monocle").
3. Ask questions from 4 category dials or type your own. Each answer becomes a clue card.
4. Memory blur: clue cards fade after 20 s unless anchored. 3 anchors per round.
5. Cross-check a clue against the Record (costs 10 s): shows whether it fits the claimed era.
6. Era guess on a year dial (1940-2035).
7. Final question: "Was the central claim real or fiction?" plus confidence slider (50-100%) and feeling tag (warm, uneasy, funny, nostalgic).
8. Score = era accuracy + question efficiency + time left + Brier-style calibration bonus (honest uncertainty beats a confident wrong answer).
9. The node flies into the Atlas. Then the Sources reveal shows the stored sources for every clue used; fiction items show their actual version. Submit buttons disable after one save so a round cannot create duplicate nodes.

## Traveller mode (short)
1. Assigned a random origin year and persona. A dossier memory card shows for 12 s, then blurs.
2. Answer multiple-choice questions before time runs out. Options mix records and rumours from different eras; question text gradually blurs.
3. End with the same real/fiction + confidence + feeling question about a dossier claim.
4. Confirm before submitting. Answers become a pending testimony for future officers once approved.

## Memory Atlas
- Scatterplot: x = how fictional the claim actually was, y = how fictional the player believed it was. Diagonal = calibrated; off-diagonal = the Mandela zone.
- Colour runs reddish purple (real) to bluish purple (fiction), with shape too (circle real, diamond fiction, half-filled partial). Feeling shows as a soft halo.
- Legend hidden until the player's first completed round, then revealed with a short explanation.
- Filters: mode, category, era, demo vs player. "Full Moon" toggle shows a density/constellation view.
- Click a node for an anonymised case summary and sources.
- Fetch a bounded recent set of nodes (e.g. latest 500) and compute density grids and stats in the browser. Always state the sample size and time range shown.
- While the Atlas is open, refresh by polling about every 15 s; stop when it closes.

## Futures 2035
Three scenarios, each a possible state of the Atlas:
- A. The Calibrated Commons (desirable): nodes hug the diagonal; provenance shown by default.
- B. The Soft Edit (cautionary): dense confident off-diagonal nodes; AI recall smooths memories into comfortable pasts.
- C. Two Pasts (middling): two separate clusters, each internally calibrated; personalised feeds split shared history.
Each card shows "what 2035 feels like" and "choices that lead here". A labelled approximation (mean calibration error, share of confident wrong nodes, two-cluster split) computed from the fetched sample shows which future the Atlas currently looks closest to.

## Other screens
- Landing: drifting nodes and curated lines, no context; makes sense later. Buttons: Officer, Traveller, Atlas, Futures.
- Sources Library: searchable archive of records and rumours.
- About: premise, scoring, how demo data works, AI disclosure.

## Seed data
- 6 personas: clerk 1947, cricket fan 1983, sysadmin 1999, schoolchild 2008, student 2019, visitor 2031 (labelled speculative fiction).
- At least 60 records with 2 checked sources each and 20 labelled rumours with sources. Benign Mandela examples: Berenstain Bears, Monopoly man's monocle, "Luke, I am your father", "Elementary, my dear Watson", Pikachu's tail, Fruit of the Loom cornucopia, Siddhartha vs Gotama. Include verified Indian everyday, cricket, tech and slang items. Never invent a citation.
- 30 testimonies labelled "authored", 40 nodes labelled "demo" spanning all three future patterns, 15 landing lines. Never present demo nodes as player submissions.

## Guardrails
Anonymous browser session only, no accounts or personal data. Benign misinformation only: no political, communal, medical or religious falsehoods. No outbound messaging.

## Accessibility
Shape + colour encoding, full keyboard play, reduced-motion option, +50% timer option, legible type.

## Design & aesthetics
Ornate, circular astrolabe-inspired interface on tea-stained cream map parchment (#F1EAD4) with delicate concentric cartographic lines, pointed compass roses and brass engravings, all original SVG/CSS. Tactile circular gears, pointed brass needles (#D48817), deep ink (#151C28), cosmic vermilion (#C83E2C) and Mandela violet (#4C1D95) blend 1970s Indian government bureaucracy with playful, unhinged retro-futurist time-agency sci-fi. Header: "BUREAU OF TEMPORAL IMMIGRATION: 2035" in Newsreader Bold with violet rubber-stamp marks. Two-column officer dashboard. Left: brass-rimmed frosted-glass lens with a blurred traveller portrait, Anchor Device stability gauge with brass needles, perforated ticket clue cards with push-pins fading into violet blur, and Betal's riddle-box with a pointed star. Right: 4 circular brass category dials (Everyday Life, Tech, Events, Culture), a pointed compass era timeline, an orbital 50-100% calibration slider, and the circular Memory Atlas framed by astrolabe rings and star markers, with tabs for the three futures and emotion halo tags. Newsreader Bold titles (44px), Funnel Display Bold body (15px).