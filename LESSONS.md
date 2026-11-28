# Repo lessons

<!-- Rules learned from rework and post-PR review, written by retro. Each entry:
     - <the rule>
       Why: <the evidence>
       Paths: <globs it applies to; omit only for a repo-wide rule>
       Retire when: <the merge or change that makes it untrue or unneeded>
     The manager deletes an entry when a merge meets its Retire when. -->

- An element that renders user-entered text (player names, answers, aliases, entry names, prompts) wraps a long unbroken token with `wrap-anywhere`; never `break-all`, which splits ordinary words. Check it at 375 px with an `ANSWER_MAX_LEN` token.
  Why: SCH-035, SCH-040 rework 1 and re-spec 2, SCH-041 rework 1 each shipped or nearly shipped a 375 px horizontal scroll from an 80-character token.
  Paths: src/components/**, src/app/**
  Retire when: the user-text-wraps chore merges (globals.css body sets overflow-wrap: anywhere).
