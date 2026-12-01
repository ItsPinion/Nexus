# Project Charter — Nexus

**Record date:** 30 November 2026
**Project name:** Nexus
**Working report title:** Nexus: Design and Development of a Unified Social Media Management and Real-Time Team Collaboration Web Application
**Project type:** Internship development project
**Reporting requirement:** A project report must be submitted to the user's academic department.
**Project status:** Foundation scaffold; feature development is pending.

## 1. Project overview

Nexus is planned as a unified web workspace containing two related capabilities: a social media management dashboard and a real-time chat application. The dashboard is intended to help users connect supported social accounts, review social metrics, visualize performance, and create and persist Nexus-owned posts for planning and eventual provider publishing. Post text is stored in Nexus with an optional external image URL reference. The chat module supports direct and group conversations with persisted Nexus-owned text messages, optional external image URL references, live delivery, presence information, and read receipts.

The two modules share application authentication, a common frontend, a backend service, and a PostgreSQL database.

## 2. Problem statement

Managing social account performance, preparing content, and coordinating with collaborators can require several disconnected tools. Nexus aims to bring these workflows into one application, reducing context switching and providing a shared workspace.

This statement describes the intended product motivation; it is not a measured claim about user outcomes.

## 3. Objectives

- Build a web frontend using React and TypeScript.
- Build the HTTP backend using Hono on Node.js.
- Store application data in PostgreSQL and access it through Drizzle ORM.
- Provide real-time communication using Socket.IO.
- Provide social account and analytics workflows, subject to provider API permissions.
- Support content drafting and scheduling, with publishing limited by provider capabilities.
- Build direct and group messaging, presence, and read-receipt workflows.
- Maintain implementation, testing, and evidence records suitable for an internship report.

## 4. Scope constraints

- PostgreSQL is the selected application database; a separate MongoDB database is not planned.
- No dedicated media or object-storage service will be used.
- Social workflows begin with a provider-neutral mock adapter; no live platform is selected for the MVP.
- The first release supports text content with optional external image URLs; excludes uploads and dedicated media storage.
- The initial architecture is a modular monolith in a pnpm monorepo.
- The recommended MVP security baseline is TLS in transit and deployment-managed encryption at rest; E2EE is excluded from the first release.

## 5. Deliverables

**Planned:** working web application, source code, database schema and migrations, API and realtime functionality, tests, setup documentation, evidence, and the final internship project report.

## 6. Success criteria

Success criteria will be made measurable as features and acceptance tests are defined. No production-readiness, user-adoption, performance, security-audit, or third-party API-access claim is made at this stage.

## 7. Internship metadata

- **Organization:** Codec Technologies
- **Named supervisor/contact:** Dr. Anurag Shrivastava
- **Internship designation:** Web Developer Intern
- **Location and mode:** Pan India, Hybrid
- **Period:** 01 July 2026 to 01 September 2026
- **Reporting:** Assigned Project Head(s)

These details were supplied by the developer. Confirm formal labels and spellings against the official internship communication before final submission. The department report format, evaluation criteria, submission deadline, and any mandatory project-title wording remain to be collected. See [internship report preparation](internship-report-preparation.md).
