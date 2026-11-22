# SCH-008 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-008-client-api-and-session-storage.md

Summary: Feature, web-app, M1, risk standard, ~150 LOC, depends on SCH-004 (types, ErrorCode, ApiError, formatAuthHeader end state read from its Scope). Adds src/lib/client/api.ts (ApiResult, ClientErrorCode, createRoom, joinRoom, fetchRoomState, submitAnswer, advanceRoom; never throws; non-JSON, rejected fetch, or non-2xx without the wire error shape -> network_error, status 0) and src/lib/client/session.ts (load/save/clear over localStorage key schools:session:<roomId lowercased>; invalid or legacy shapes removed; storage failures swallowed). Criteria: method/path/body/header table, 2xx and error mapping, network_error cases, no-HTTP-cache option, session table (case-insensitive key, malformed rows removed), throwing localStorage, no server-only imports.

Diagrams: none (single-component, no control loop).
Open questions: none.
Overlap: none with SCH-005/006/007 (disjoint files). Method signatures for the five wrappers (roomId, session, request) are fixed by the ticket since the design gives names only; J, I, L depend on them.
Lint: ticket-lint clean (no errors/warnings). Low-risk spec checks not required (standard).
No scratch checkout made.
