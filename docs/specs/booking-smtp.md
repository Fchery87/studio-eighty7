# Spec: Booking enquiries via the studio mailbox

Status: agreed
Related: [Studio modernization](studio-modernization.md)

## Problem
The booking form clears an enquiry when the API only logs it. Artists can lose their work and contact details can enter logs.

## Goal
Confirm only after SMTP accepts a message addressed to the studio. Give the artist a safe recovery path otherwise.

## Decisions
- 2026-12-27: Owner selected existing SMTP mailbox. Local Autopilot only; synthetic test data. No live mail or deployment.

## User stories and acceptance criteria
### As the studio I want valid enquiries sent to my inbox privately.
- AC-1: Given a valid enquiry, POST /api/contact returns 200 with success true only after authenticated SMTP accepts the fixed studio recipient. The plain text includes name, email, optional service and multiline message; Reply-To is the validated artist email.
- AC-2: Given invalid or malformed input, missing configuration, SMTP rejection or timeout, the API reports failure without logging or returning personal data, IPs, provider errors or credentials. Invalid input sends nothing and the existing three-per-hour IP limit still applies.
- AC-3: Concurrent and recently accepted copies of one enquiry on one running server cause one SMTP handoff. A definitive failure permits a fresh attempt. No enquiry is written to disk.
### As an artist I want to keep my work until the studio accepts it.
- AC-4: Given invalid input or a pending submit, prevent invalid or duplicate requests. A valid submission preserves message line breaks and service selection. While awaiting a result, show progress and protect the pending draft.
- AC-5: On failure, invalid response or timeout preserve the draft, announce a safe error and offer direct email. Only an explicit successful response clears the submitted draft and announces acceptance without promising a confirmed session. A new enquiry remains possible.

## Test seams
Node tests at POST /api/contact and injected SMTP transport using synthetic fixtures. Offline Chrome form tests at 390 and 1280px in addition to the existing journey. Run npm run verify. No external mail or real credentials.

## Design
Approved: 2026-12-27 (local build and both local merges only)
### UI
Inherit Contact, DESIGN.md and existing service radio focus. Preserve the inline layout and the direct email link.
### Builds on
Express in server/index.ts, existing rate limiter, Zod validation, Contact and the offline tests/browser/studio.mjs harness.
### Data model
Server owns the validated enquiry: trimmed name (2–100), single email (max 255), message (10–1000; preserve interior newlines), optional single-line service (max 100), all strings. No storage migration. Client owns the draft in memory. Keep the existing JSON contract.
### Interfaces
POST /api/contact: JSON as above. 400 validation, 413 oversized, 429 throttled, 503 unconfigured or unavailable, 502 failed or uncertain send. Safe message and optional field, never success on error. Keep unknown delivery status distinct from a definite refusal in user guidance. No automatic retries.
### Options and pick
INV-1: Nodemailer server only. Fixed sender and one fixed inbox configured by operator; no routing fields from callers. Require verified TLS (465 implicit or 587 STARTTLS), authentication and bounded timeouts. Disable file/URL access. Server environment: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_TO. Missing or invalid settings disable contact only.

INV-2: Retain only a bounded, short-lived in-memory fingerprint and send outcome for duplicate protection; coalesce matching in-flight calls. An ambiguous SMTP disconnect or process restart can still produce duplicates. No durable queue. No raw errors or request content in logs.

INV-3: Guard the form against concurrent submission; preserve failed drafts, including service, and only clear on HTTP 200 and success === true. Permit manual retry. Abort stalled client requests.
### Constraints
Canonical validation lives on the server. Trim before checking lengths, normalize CRLF to LF and lowercase email; reject blank required values and header controls. Make the contact router testable without importing a listening server; inject a send function accepting a validated enquiry and returning a promise resolving on acceptance. Protect parser errors and rate-limit logs too. Every POST that reaches the limiter consumes quota. Log no contact fields.

Fingerprint normalized fields in a fixed order. Cap at 500 entries, fail closed at capacity, retain acceptance and uncertain results for five minutes after settlement, evict expired entries and allow retry after explicit rejection. Limit SMTP response wait to 20 seconds, client to 25 seconds. Use 502 with `uncertain: true` when acceptance is unknown; guide the user to check before resending on uncertain outcomes, including lost responses. A manual retry cannot guarantee exactly-once delivery across processes. SMTP uses the existing mailbox and avoids provisioning another delivery provider.

Block service changes while sending, including service rows. Opt in to synthetic POST responses only for offline form tests. Keep the existing browser journey fail-closed.
An outside caller could spam the studio or attempt to redirect mail. Keep rate limits, validate single addresses and use a fixed subject. Revert local ticket commits to undo changes; disable the form during rollback to avoid returning false confirmations. Configure and verify the actual mailbox separately before release.
## Out of scope
Resend, new storage, newsletters, automatic replies, actual mailbox tests, production changes, other roadmap features and changes to Hook Lab.
## Open questions
None.
