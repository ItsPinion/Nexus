# Phase 1 — Requirements and Design Baseline

**Status:** Technical baseline reconciled with the implemented release; formal project-head/department approval and department report inputs remain open.
**Prepared:** 30 November 2026; reviewed 18 December 2026
**Purpose:** Convert the Nexus concept into a bounded, testable specification before implementation phases begin.

## Documents

- [Proposed scope and priorities](proposed-scope.md)
- [Acceptance criteria](acceptance-criteria.md)
- [Roles and permissions](roles-permissions.md)
- [REST API contract](api-contract.md)
- [Socket.IO event contract](socket-contract.md)
- [Data model and ER diagram](data-model.md)
- [Architecture diagram](architecture.mmd)
- [Use-case diagram](use-cases.mmd)
- [Risk register](risk-register.md)
- [Open decisions](open-decisions.md)
- [Phase 1 test report](../evidence/phase-1-design-test-results.log)
- [Phase 1 test script](../../scripts/test-phase-1.sh)
- [18 December 2026 CI validation evidence](../evidence/phase-1-ci-validation-2026-12-18.md)

## Interpretation

These documents are a **design baseline**, not proof that application features have been implemented. Acceptance criteria define how future feature behavior will be tested. The Phase 1 test script checks the completeness and consistency of these design artifacts. The reconciled validator passed **153/153 checks** in CI on 18 December 2026; see the linked CI evidence for the complete workflow result and its limitations.

The organization, named supervisor/contact, designation, location/mode, reporting period and reporting line have been supplied by the developer and are recorded in [internship report preparation](../internship-report-preparation.md). Verify formal spellings and labels against official records before final submission. The current release's mock-only provider boundary, user/owner access model, browser/runtime matrix, local operational smoke gate and proposed retention boundary are now documented. Live provider selection is deferred and is not a current-release blocker. The department report template/deadline, formal scope and governance approval, D-12 retention approval and final internship-record verification remain open.

## Phase 1 completion rule

Phase 1 can be marked complete only when:

1. Every in-scope functional requirement has a clear user-visible behavior and acceptance test.
2. User roles, permissions, data relationships, API conventions and realtime event contracts are documented.
3. Material risks and out-of-scope items are recorded.
4. Important unresolved decisions are explicit and have an owner or a required next action.
5. The scope and report-related inputs have been reviewed and approved by the appropriate project/department stakeholders.

A passing design-document test is necessary but does not replace stakeholder approval.
