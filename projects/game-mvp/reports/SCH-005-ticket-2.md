# SCH-005 re-spec 1 report

File: tickets/SCH-005-answer-normalization-and-matching.md

- Folded in the designer's answer: an answer that normalizes to "" (`?!`, `...`) is an ordinary answer with key `n:`, never a no-answer entry. Two such answers group and are both schooled. `answerKey` is total.
- Scope: the `answerKey` line now states totality.
- Criteria, tagged (respec 1): the `answerKey` rows criterion gains the `?!` case. The `computeReveal` table gains the `?!`/`...` row, and a test fails if the answer is null, dropped, or unschooled.
- Open question deleted (now `none`). Re-spec 1 section appended.
- Lint: no errors or warnings printed.
- Open questions: none. Overlap: none. Diagrams: none required.
