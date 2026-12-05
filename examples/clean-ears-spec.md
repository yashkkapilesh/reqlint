# Payments Service: Software Requirements Specification

This specification uses EARS patterns. Every PAY item below is mandatory.

## 1 Scope

The payments service authorises card payments for the web shop and issues refunds.

## 2 Functional requirements

- PAY-001: The payments service shall authorise card payments in EUR, GBP and USD.
- PAY-002: When the shopper submits a payment, the payments service shall send an authorisation request to the card processor.
- PAY-003: When the card processor approves a payment, the payments service shall record the authorisation code on the order.
- PAY-004: If the card processor declines a payment, then the payments service shall display the decline reason to the shopper.
- PAY-005: If the card processor does not respond within 10 seconds, then the payments service shall cancel the authorisation request.
- PAY-006: While the card processor is unavailable, the payments service shall queue refund requests for up to 24 hours.
- PAY-007: Where the shop has 3-D Secure enabled, the payments service shall redirect the shopper to the issuer challenge page.
- PAY-008: When a support agent approves a refund, the payments service shall return the refund amount to the original card.

## 3 Performance requirements

- PAY-101: The payments service shall return an authorisation result within 2 seconds at the 95th percentile for 200 concurrent payments.
- PAY-102: The payments service shall process 50 authorisation requests per second.

## 4 User stories

### Story PAY-201: Refund a payment

As a support agent, I want to refund a captured payment, so that I can resolve a customer complaint in one call.

Acceptance criteria:

```gherkin
Scenario: Full refund
  Given a captured payment of 40.00 EUR
  When the support agent refunds 40.00 EUR
  Then the payment status changes to "Refunded" within 5 seconds
  And the shopper receives a refund confirmation email within 10 minutes
```

Traceability: PAY-201 is implemented by PAY-008.
