# MIRROR 2K26 API Contracts

This document is the reference contract for the MIRROR 2K26 registration portal backend. It defines the canonical data structures, request and response shapes, and endpoint behavior for the registration system.

The canonical contract is intentionally aligned with the persisted MongoDB model and the frontend data model, while preserving the required separation between:

- registration approval status (`status`)
- payment verification status (`payment.status`)
- server-owned metadata such as `registrationId`, `createdAt`, and `updatedAt`

This document describes the implemented registration API, its validation rules, and the separate payment-verification workflow.

## 1. Canonical registration data structure

```json
{
  "registrationId": "MIRROR-2K26-1042",
  "leadParticipant": {
    "fullName": "Dhakshana A G",
    "college": "Erode Arts and Science College",
    "department": "B.Sc. Computer Science",
    "year": "III Year",
    "mobile": "9876543210",
    "email": "dhakshana@example.com"
  },
  "events": [
    {
      "category": "technical",
      "eventName": "Web Designing",
      "teamName": "CyberKnights",
      "members": [
        { "name": "Dhakshana A G", "role": "Lead" },
        { "name": "Team Member 2", "role": "Member" }
      ]
    }
  ],
  "payment": {
    "amount": 300,
    "utrNumber": "432109876543",
    "status": "pending"
  },
  "status": "pending",
  "createdAt": "2026-11-04T10:00:00Z",
  "updatedAt": "2026-11-04T10:00:00Z"
}
```

### Canonical rules

- `registrationId` is generated and controlled by the backend.
- `status` is the registration approval status: `pending | approved | rejected`.
- `payment.status` is payment verification status: `pending | verified | rejected`.
- `createdAt` and `updatedAt` are server-managed and must not be trusted from clients.
- Public clients are not allowed to set approval or payment verification status.
- `payment.amount` is calculated by the backend as ₹150 per unique participant name across all selected event rosters. A participant listed in both events is charged once.
- `payment.utrNumber` is validated as exactly 12 digits.
- A payment screenshot is required (JPEG, PNG, or WebP; maximum 5 MB). The backend compares the OCR-detected 12-digit reference and amount with the entered UTR and calculated fee. Images with matching OCR are discarded after processing; unreadable or mismatched images are retained temporarily for up to 30 days for admin review. OCR metadata, including detected UTRs, amounts, and payment date/time, is stored with the registration.
- OCR match, mismatch, or unreadable results are review signals only. Payment status remains `pending` until an administrator verifies the transaction against trusted payment records.
- A registration may include a maximum of two selected events.
- Every selected event requires a team name and at least one member.
- Quiz, Paper Presentation, Web Designing, and Short Film allow 1–2 participants; Group Dance allows 1–10; Solo Dance allows exactly 1.
- The fee counts each unique participant name across both event rosters once; matching is case-insensitive and ignores surrounding or repeated spaces.
- The payment amount and QR remain hidden until the lead participant and all selected event details are complete.
- Exactly one member in each event must have role `Lead`.
- The lead member name must match `leadParticipant.fullName`.
- Event-specific size rules are configurable via the shared event configuration.

## 2. Canonical field naming standard

The canonical field names are:

- `registrationId`
- `leadParticipant`
- `fullName`
- `college`
- `department`
- `year`
- `mobile`
- `email`
- `events`
- `category`
- `eventName`
- `teamName`
- `members`
- `name`
- `role`
- `payment`
- `amount`
- `utrNumber`
- `status`

### Frontend-to-backend mapping notes

The registration form submits the canonical request shape above. The locally stored registration summary still uses legacy field names, with this mapping:

| Existing frontend field | Canonical contract field |
| --- | --- |
| `full_name` | `leadParticipant.fullName` |
| `college_name` | `leadParticipant.college` |
| `year_of_study` | `leadParticipant.year` |
| `registration_id` | `registrationId` |
| `payment_amount` | `payment.amount` |
| `utr` | `payment.utrNumber` |
| `events[]` item `id` / `title` / `member2Phone` / `members` | normalized into `events[]` object with `eventName`, `teamName`, `members[]` |
| `status` | `status` |
| `verify_token` | internal/temporary verification value; not part of the public canonical contract |

These mappings apply to the local registration summary; the public API request uses the canonical structure.

## 3. Reusable TypeScript shape

### Registration request (public input)

The public registration request contains only the participant data and payment UTR. The backend owns the remaining values.

```ts
export interface RegistrationRequest {
  leadParticipant: {
    fullName: string;
    college: string;
    department: string;
    year: string;
    mobile: string;
    email: string;
  };
  events: Array<{
    category: 'technical' | 'non-technical';
    eventName: string;
    teamName: string;
    members: Array<{
      name: string;
      role: 'Lead' | 'Member';
    }>;
  }>;
  payment: {
    utrNumber: string;
  };
}
```

### Registration response (public output)

```ts
export interface RegistrationResponse {
  registrationId: string;
  leadParticipant: RegistrationRequest['leadParticipant'];
  events: RegistrationRequest['events'];
  payment: {
    amount: number;
    status: 'pending' | 'verified' | 'rejected';
  };
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}
```

### Lookup response

```ts
export interface RegistrationLookupResponse {
  registrationId: string;
  leadParticipant: {
    fullName: string;
    college: string;
    department: string;
    year: string;
    mobile: string;
  };
  events: RegistrationRequest['events'];
  status: 'pending' | 'approved' | 'rejected';
  payment: {
    status: 'pending' | 'verified' | 'rejected';
  };
  createdAt: string;
}
```

The full UTR must never be exposed in public lookup responses.

### Admin response

```ts
export interface AdminRegistrationResponse {
  registrationId: string;
  leadParticipant: RegistrationRequest['leadParticipant'];
  events: RegistrationRequest['events'];
  payment: {
    amount: number;
    utrNumber: string;
    status: 'pending' | 'verified' | 'rejected';
  };
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}
```

## 4. Standard success and error response format

### Success response

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

### Error response

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

### HTTP status codes

- `200 OK` for successful read operations
- `201 Created` for successful registration creation
- `400 Bad Request` for malformed requests or validation failures
- `401 Unauthorized` for missing or invalid authentication
- `404 Not Found` when lookup or admin target data is absent
- `409 Conflict` for duplicate registrations or duplicate UTRs
- `500 Internal Server Error` for unexpected backend failures

## 5. Standardized API endpoints

### A. Registration

- Method: `POST`
- Path: `/api/registrations`
- Purpose: Create a participant registration.
- Content type: `multipart/form-data`
- Fields: `registration` (JSON containing `leadParticipant`, `events`, and `payment.utrNumber`) and `paymentScreenshot` (JPEG, PNG, or WebP, up to 5 MB)
- Server-controlled values: `registrationId`, `status`, `payment.amount`, `payment.status`, `createdAt`, `updatedAt`
- The server compares the OCR-detected UTR and amount with the submitted UTR and calculated fee. The submission response includes `ticket.eligible` and `ticket.reasons`; a ticket is available only when both checks match. The admin registration listing includes `payment.proof.ocrStatus` (`match`, `mismatch`, or `unreadable`), detected UTRs and amounts, extracted `paymentDateTime`, and whether a screenshot is still available. `match` requires both values to match; OCR does not independently verify a payment.
- Administrators can view a private screenshot with `GET /api/admin/registrations/{id}/payment-proof` only when it is still retained for review; temporary review images expire after 30 days. Older registrations that already contain an embedded screenshot remain readable.
- Administrators record independent transaction verification with `PATCH /api/admin/registrations/{id}/payment-status` and a JSON body containing `status: "verified"` or `"rejected"`. This is separate from registration approval.

The `registration` form field contains:

```json
{
  "leadParticipant": {
    "fullName": "Dhakshana A G",
    "college": "Erode Arts and Science College",
    "department": "B.Sc. Computer Science",
    "year": "III Year",
    "mobile": "9876543210",
    "email": "dhakshana@example.com"
  },
  "events": [
    {
      "category": "technical",
      "eventName": "Web Designing",
      "teamName": "CyberKnights",
      "members": [
        { "name": "Dhakshana A G", "role": "Lead" },
        { "name": "Team Member 2", "role": "Member" }
      ]
    }
  ],
  "payment": {
    "utrNumber": "432109876543"
  }
}
```

Success response example:

```json
{
  "success": true,
  "message": "Registration submitted successfully",
  "data": {
    "registrationId": "MIRROR-2K26-1042",
    "status": "pending",
    "payment": {
      "amount": 150,
      "status": "pending"
    },
    "createdAt": "2026-11-04T10:00:00Z"
  }
}
```

### B. Participant lookup

- Method: `GET`
- Path: `/api/registrations/lookup?query={mobile_or_id}`
- Purpose: Find a registration using either mobile number or registration ID.
- Public response must omit the full UTR.

Example:

```http
GET /api/registrations/lookup?query=9876543210
```

Success response example:

```json
{
  "success": true,
  "message": "Registration found",
  "data": {
    "registrationId": "MIRROR-2K26-1042",
    "leadParticipant": {
      "fullName": "Dhakshana A G",
      "college": "Erode Arts and Science College",
      "department": "B.Sc. Computer Science",
      "year": "III Year",
      "mobile": "9876543210"
    },
    "events": [
      {
        "category": "technical",
        "eventName": "Web Designing",
        "teamName": "CyberKnights",
        "members": [
          { "name": "Dhakshana A G", "role": "Lead" }
        ]
      }
    ],
    "status": "pending",
    "payment": {
      "status": "pending"
    },
    "createdAt": "2026-11-04T10:00:00Z"
  }
}
```

### D. Admin registration listing

- Method: `GET`
- Path: `/api/admin/registrations?event={eventName}&category={technical|non-technical}`
- Purpose: Retrieve registrations for admin review with optional filters.
- Requires admin passcode authentication.
- Header: `x-admin-passcode: <ADMIN_ACCESS_CODE>`
- Alternate header: `Authorization: Bearer <ADMIN_ACCESS_CODE>`

Example:

```http
GET /api/admin/registrations?event=Web%20Designing&category=technical
x-admin-passcode: change-this-admin-passcode
```

### E. Admin status update

- Method: `PATCH`
- Path: `/api/admin/registrations/{id}/status`
- Purpose: Update registration approval status.
- Path parameter `{id}` is the MongoDB document ID.
- Only authorized administrators may use this route.
- Requires the same admin passcode header as above.

Request example:

```json
{
  "status": "approved"
}
```

Allowed values:

- `approved`
- `rejected`

### E. Excel export

- Method: `GET`
- Path: `/api/admin/export/excel?event={eventName}`
- Purpose: Export filtered registrations to Excel.
- Requires admin passcode authentication.

### F. PDF export

- Method: `GET`
- Path: `/api/admin/export/pdf?event={eventName}`
- Purpose: Export filtered registrations to PDF.
- Requires admin passcode authentication.

## 6. Event configuration consistency

The canonical event list is exactly the following, with lowercase category values.

### Technical

- Quiz
- Paper Presentation
- Web Designing

### Non-technical

- Short Film
- Group Dance
- Solo Dance

Canonical category values:

- `technical`
- `non-technical`

The exact strings must be used consistently in frontend, backend, validation, and documentation. The current frontend event IDs and titles are aligned with the same event names but differ in field structure.

## 7. Validation consistency rules

The validation rules must be consistent across Mongoose schema, Zod schema, and API documentation.

Required validation rules:

- `leadParticipant.fullName` is required
- `leadParticipant.college` is required
- `leadParticipant.department` is required
- `leadParticipant.year` is required
- `leadParticipant.mobile` must be exactly 10 digits
- `leadParticipant.email` must be a valid email
- `events` array must have at least one element
- `events.length <= 2`
- every event has a non-empty `teamName`
- every event has at least one member
- exactly one member has `role: 'Lead'`
- lead member name must equal `leadParticipant.fullName`
- Quiz, Paper Presentation, Web Designing, and Short Film allow at most 2 members; Group Dance allows at most 10; Solo Dance allows exactly 1
- `payment.amount` is ₹150 multiplied by the count of unique participant names across selected event rosters
- `payment.utrNumber` must be exactly 12 digits
- `status` must be one of `pending | approved | rejected`
- `payment.status` must be one of `pending | verified | rejected`

## 8. Authentication and security expectations

- Public clients cannot set `registrationId`.
- Public clients cannot set `createdAt` or `updatedAt`.
- Public clients cannot set registration approval status.
- Public clients cannot set payment verification status.
- Admin endpoints must require authentication when implemented.
- Administrative responses must exclude sensitive or internal-only fields.

## 9. Existing frontend field mapping summary

This project currently stores frontend registration entries in a local-storage structure that differs from the canonical contract. The current frontend uses names such as:

- `full_name`
- `college_name`
- `year_of_study`
- `registration_id`
- `payment_amount`
- `utr`
- `events[]` entries with `id`, `title`, `category`, `member2Name`, `member2Phone`, `members` strings

These are not the canonical data structure, but they are documented here to prevent accidental breakage. A migration or normalization layer will be required in a future integration phase.

## 10. Registration and pricing behavior

- The registration form lets a participant select up to two events and enter a separate roster for each.
- The lead is included in each roster's participant count. Team-size limits are enforced by the backend.
- The backend charges ₹150 per unique participant name across selected event rosters; participants appearing in both events are counted once. Names are matched case-insensitively with repeated spaces normalized.
- The payment QR image is selected by the resulting total using the cropped QR-only asset `public/upi-payment-qr-{amount}-code.png`.

## 11. Files relevant to this phase

- [server/src/config/events.ts](server/src/config/events.ts)
- [server/src/models/Registration.ts](server/src/models/Registration.ts)
- [server/src/models/Admin.ts](server/src/models/Admin.ts)
- [server/src/models/Counter.ts](server/src/models/Counter.ts)
- [server/src/types/registration.ts](server/src/types/registration.ts)
- [server/src/schemas/registration.ts](server/src/schemas/registration.ts)
- [src/lib/events.ts](src/lib/events.ts)
- [src/lib/registration-store.ts](src/lib/registration-store.ts)

## 12. Current contract status

The contract has been documented and aligned with the canonical backend model and the existing frontend mapping constraints. No live API route implementation was added in this phase.
