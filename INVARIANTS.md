# Invariants

Rules no change may break, whichever project makes it. Spec-review blocks on a violation; tech-lead
escalates one to a human. Write each as a checkable statement, the paths it guards (`Paths:`, globs;
omit only for a rule that holds everywhere), and the most likely way it gets broken.

<!--
Example:

## Refunds never exceed the charge
The total refunded on an order is at most the amount captured.
Paths: src/billing/**, src/orders/refund*.ts
Likely break: a partial refund that checks only its own amount, not the running total.
-->
