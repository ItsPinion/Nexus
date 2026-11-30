# Roles and Permissions

**Status:** Draft authorization matrix. Confirm role definitions before implementation.

## Candidate roles

| Role  | Description                                                                                       | Current schema mapping |
| ----- | ------------------------------------------------------------------------------------------------- | ---------------------- |
| User  | Normal authenticated account that owns its profile, social connections, content and conversations | `users.role = user`    |
| Admin | Platform-level operator with narrowly defined administrative capabilities                         | `users.role = admin`   |

The current schema has a role enum containing `user` and `admin`. That enum alone does not implement authorization. Every permission must be enforced in API services and Socket.IO handlers.

## Permission matrix

| Resource/action                       | User                            | Admin                                                   |
| ------------------------------------- | ------------------------------- | ------------------------------------------------------- |
| Read own profile                      | Allow                           | Allow                                                   |
| Update own profile's editable fields  | Allow                           | Allow                                                   |
| Change own role / protected fields    | Deny                            | Deny by default; separate audited operation if approved |
| Read another user's private profile   | Deny                            | Minimum support access only if explicitly approved      |
| Connect/disconnect own social account | Allow                           | Own account only                                        |
| Read own analytics                    | Allow                           | Own account only                                        |
| Read another user's metrics/tokens    | Deny                            | Deny by default                                         |
| Create/read/update/delete own drafts  | Allow                           | Own account only                                        |
| Schedule/cancel own post              | Allow                           | Own account only                                        |
| Publish to own connected account      | Allow when provider supports it | Same as user                                            |
| Create conversation                   | Allow                           | Allow                                                   |
| Read/send in a conversation           | Members only                    | Members only                                            |
| Manage group membership               | Creator/approved moderators     | Same membership rules                                   |
| Write own read receipt                | Allow                           | Allow                                                   |
| Write receipt for another user        | Deny                            | Deny                                                    |
| List/update own notifications         | Allow                           | Allow                                                   |
| View all users or conversations       | Deny                            | Not granted by this baseline                            |

## Authorization rules

1. **Default deny:** a new route or event is unavailable until its permission is explicitly granted.
2. **Ownership:** user-owned records must be scoped to the authenticated user on the server, not trusted from request body fields.
3. **Conversation membership:** message history, send events, receipts, typing and group changes require current membership and the relevant action permission.
4. **Admin is not a universal bypass:** admin status does not automatically grant access to private messages, social tokens or user content.
5. **Token secrecy:** provider tokens and refresh credentials are never returned by normal user-facing endpoints.
6. **Auditing:** any future privileged administrative action must have an auditable actor, target, time and reason.

## Pending approval

- Confirm whether Nexus needs an admin UI at all for the internship MVP.
- Confirm whether group creators alone can manage membership or whether moderator roles are needed.
- Confirm profile fields visible to other users.
- Confirm the exact data deletion/account deactivation policy.

## Verification plan

- Positive tests for each allowed action.
- Negative tests for cross-user access and role escalation.
- Socket tests for unauthenticated clients, non-members and removed members.
- Tests must verify the database query is scoped correctly; hiding UI controls is not authorization.
