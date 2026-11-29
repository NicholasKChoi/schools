# Simplify SCH-055 (sch-055-pack-picker)

Invoked /simplify via the Skill tool in the checkout. Diff reviewed: origin/main...HEAD.

Applied: `secondaryButtonClass` is now one module-level export in src/components/prompt-pack-picker.tsx. create-room-form.tsx imports it, replacing its local copy. The picker's duplicate `buttonClass` is removed.

Skipped: nothing else found. No comment, helper, or style-source changes.

Checks: vitest on create-room-form and prompt-pack-picker (104 passed), tsc and eslint clean. No e2e.

simplify-proof: sch-055-pack-picker commit 267cc92a3223a8fb712e5b69693ede6bffd3abed
