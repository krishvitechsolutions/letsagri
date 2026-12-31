# Phase 0 Deliverable 7: User Roles & Permissions Matrix (RBAC)

Server-side enforcement is mandatory on every endpoint — hidden UI elements are **never** treated as security controls.

**Legend:** `✅` Allowed · `🔒` Own/Approved Scope Only · `—` Not Allowed

| Capability / Action | Visitor | Farmer | Farmer Seller | Buyer | Business Seller | Community Admin | Verified Expert | Moderator | Admin | Super Admin |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Browse public website, knowledge & FAQs | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Submit public contact enquiry | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Manage own profile, language & consents | — | 🔒 | 🔒 | 🔒 | 🔒 | 🔒 | 🔒 | 🔒 | 🔒 | 🔒 |
| Manage private farms, plots, soil & crops | — | 🔒 | 🔒 | — | — | — | — | — | — | — |
| Crop calendar & weather snapshots | — | ✅ | ✅ | — | — | — | ✅ | — | ✅ | ✅ |
| Join/post/react/report in communities | — | ✅ | ✅ | — | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create/manage community & approve members | — | — | — | — | — | 🔒 | — | — | ✅ | ✅ |
| Browse approved marketplace listings | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Send direct buyer–seller enquiries | — | ✅ | ✅ | ✅ | ✅ | ✅ | — | — | — | — |
| Publish produce listings (Phase 5) | — | — | 🔒 | — | — | — | — | — | — | — |
| Publish business input listings (approved cats) | — | — | — | — | 🔒 | — | — | — | — | — |
| Submit AI crop scan & view own history | — | 🔒 | 🔒 | — | — | — | — | — | — | — |
| Review escalated scans & advise farmers | — | — | — | — | — | — | 🔒 | — | — | — |
| Moderate reports, takedowns & appeals | — | — | — | — | — | — | — | ✅ | ✅ | ✅ |
| Approve farmer/business/expert verification | — | — | — | — | — | — | — | — | ✅ | ✅ |
| Edit CMS brand, banners, articles, FAQs & categories | — | — | — | — | — | — | — | — | ✅ | ✅ |
| View immutable admin audit logs | — | — | — | — | — | — | — | — | ✅ | ✅ |
| Manage admin roles, policies & system flags | — | — | — | — | — | — | — | — | — | ✅ |

> **Verification & Trust Rule:** A `Verified` badge is displayed only when `verification_records.status = APPROVED` and not expired. No user may self-assign `ROLE_ADMIN`, `ROLE_MODERATOR`, or `ROLE_EXPERT`.
