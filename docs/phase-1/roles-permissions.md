# Roles and Permissions

**Status:** Provisional release baseline reconciled with the implemented Phase 5/6 behavior; formal project-head/department approval remains pending.

## Roles

| Role | Description | Current implementation boundary |
|---|---|---|
| User | Normal authenticated account that owns its profile, social connections, content and conversations. | Public registration creates normal user accounts. User-owned records are scoped to the authenticated user. |
| Admin | Reserved platform role for a future, explicitly approved support/administration workflow. | The schema contains an `admin` role value, but no admin UI or global private-data access is exposed in this release. |

An enum value is not an authorization policy. Every permission must be enforced in API services and Socket.IO handlers. Admin status is not a universal bypass.

## Permission matrix

| Resource/action | User | Admin in current release |
|---|---|---|
| Read/update own profile's approved fields | Allow | Allow for own profile |
| Change own role or protected fields | Deny | Deny through ordinary profile routes |
| Read another user's private profile | Deny | Deny; no support-access workflow is implemented |
| Connect/disconnect own social account | Allow (mock provider only) | Own account only |
| Read own analytics | Allow (mock data only) | Own account only |
| Read another user's metrics or provider credentials | Deny | Deny |
| Create/read/update/delete own drafts | Allow | Own account only |
| Schedule/cancel own post | Allow within mock publishing scope | Own account only |
| Publish to a connected account | Mock publisher only in this release | Same release boundary |
| Create a direct/group conversation | Allow | Allow |
| Read/send in a conversation | Active members only | Active members only |
| Add/remove group members | Group owner only | Same owner rule |
| Transfer group ownership | Current owner only | Same owner rule |
| Leave a group | Allow for members; owner must transfer ownership first | Same membership rule |
| Write own read receipt | Allow | Allow |
| Write a receipt for another user | Deny | Deny |
| Read in-app unread/last-message state | Own active conversations only | Own active conversations only; no global view |
| View all users or conversations | Deny | Not granted in this release |

## Authorization rules

1. **Default deny:** a new route or event is unavailable until its permission is explicitly granted.
2. **Ownership:** user-owned records are scoped to the authenticated user on the server, not trusted from request-body fields.
3. **Conversation membership:** message history, sends, receipts, typing and group changes require current membership and the relevant action permission.
4. **Group ownership:** the creator becomes owner; only the owner manages membership; ownership must be transferred before the owner leaves; members may leave.
5. **Admin is not a universal bypass:** the admin role does not automatically grant access to private messages, social credentials or user content.
6. **Token secrecy:** provider tokens and refresh credentials are never returned by normal user-facing endpoints or written to logs.
7. **Auditing:** any future privileged administrative operation must record actor, target, time and reason.

## Pending approval

- Confirm that a separate admin UI/operations workflow is not required for the internship MVP.
- Confirm owner-only group membership management and the absence of moderator roles.
- Confirm which profile fields, if any, are visible to other users.
- Approve the account deletion/deactivation and data-retention policy in D-12.

## Verification evidence

The implementation baseline is covered by the Phase 5/6 API/database and Socket.IO authorization tests, plus the Phase 11/12 browser and cross-user authorization suites. See `docs/evidence/phase-11-e2e-results.log`, `docs/evidence/phase-12-e2e-results.log` and `docs/phase-12/security-review.md`. This evidence does not replace stakeholder approval or a formal security audit.
