# Customer Portal Revamp: Business Requirements Document

Version 0.3 (draft) · Owner: TBD

## 1 Overview

The current portal is slow and customers complain. This document describes what the new portal will do.
See [the glossary](#glossary) for definitions.

## 2 Functional requirements

- REQ-001: The portal shall be fast and user-friendly.
- REQ-002: The system shall validate the card number and charge the customer.
- REQ-003: Invoices shall be generated as appropriate.
- REQ-004: The system shall support CSV, PDF, Excel, etc.
- REQ-005: The system shall always send a confirmation email to all customers.
- REQ-006: The system should allow customers to download invoices and must keep them for 7 years.
- REQ-007: The system shall lock the account if the user enters a wrong password 5 times.
- REQ-003: The search page shall be more intuitive than before and ideally return results instantly.
- The system shall not allow duplicate accounts.
- REQ-008: The dashboard shall refresh every 30 and it shall show recent orders.
- REQ-009: Data shall be encrypted if possible, as described in section 7.
- REQ-010: The export described in REQ-042 shall be robust.
- REQ-011: The maximum upload size shall be TBD.

## 3 Non-functional requirements

- NFR-1: The system shall be highly available and scalable.
- NFR-2: Page loads shall be faster.
- NFR-3: The application shall provide a seamless experience across various devices, browsers, operating systems and screen sizes so that customers in every region where the company operates can complete their tasks without any noticeable friction.

## 4 User stories

### Story: Save cart

As a shopper, I want to save my cart so I can buy later.

### Story: Order history

As a user I want to see, filter, sort and export my past orders and reorder items, so that I can manage purchases.

Acceptance criteria:

```gherkin
Scenario: Reorder from history
  Then the items are added to the cart
  When the customer clicks Reorder
```

### Story: Notifications

Customers get notified about stuff.
