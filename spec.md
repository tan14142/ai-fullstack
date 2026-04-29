# Project Specification: Mini Campaign Manager

## Core Entities

1. **User**: Auth, email, name.
2. **Campaign**: Draft/Scheduled/Sending/Sent status. Linked to User.
3. **Recipient**: Target list.
4. **CampaignRecipient**: Junction table tracking `sent_at`, `opened_at`, and `status`.

## Business Logic Constraints (Must Enforce)

- **Edit/Delete:** Permitted ONLY if `status === 'draft'`.
- **Scheduling:** `scheduled_at` must be in the future.
- **Sending:** One-way transition to `sent`. Simulate async logic:
  - Randomly assign `sent` or `failed` status to recipients.
  - Update `Campaign` status to `sent`.

## API Requirements

- Auth: JWT-based via `/auth/register` and `/auth/login`.
- Campaign: CRUD + `/schedule` + `/send` + `/stats`.
- Stats Calculation:
  - `open_rate`: (opened / total) \* 100
  - `send_rate`: (sent / total) \* 100

## Frontend Requirements

- Pages: Login, Dashboard (Campaign List), New Campaign, Campaign Detail.
- State: Zustand for Auth/UI; React Query for Data.
- Components: Status badges (Grey/Blue/Green), Progress bars for stats.
