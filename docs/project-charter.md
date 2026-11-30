# Project Charter — Nexus

**Record date:** 30 November 2026  
**Project name:** Nexus  
**Project type:** Internship development project  
**Reporting requirement:** A project report must be submitted to the user's academic department.  
**Project status:** Foundation scaffold; feature development is pending.

## 1. Project overview

Nexus is planned as a unified web workspace containing two related capabilities: a social media management dashboard and a real-time chat application. The dashboard is intended to help users connect supported social accounts, review social metrics, visualize performance, and prepare or schedule content. The chat module is intended to support direct and group conversations with live message delivery, presence information, and read receipts.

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
- The initial social integration may use mock data until API credentials, permissions, and access constraints are confirmed.
- The initial architecture is a modular monolith in a pnpm monorepo.
- End-to-end encryption requirements and protocol design remain subject to a separate security decision; transport security alone must not be described as E2EE.

## 5. Deliverables

**Planned:** working web application, source code, database schema and migrations, API and realtime functionality, tests, setup documentation, evidence, and the final internship project report.

## 6. Success criteria

Success criteria will be made measurable as features and acceptance tests are defined. No production-readiness, user-adoption, performance, security-audit, or third-party API-access claim is made at this stage.

## 7. Internship metadata still required

The internship organization, official internship title, reporting period, supervisor/mentor, department's report format, evaluation criteria, and submission deadline have not yet been recorded. See [internship report preparation](internship-report-preparation.md).
