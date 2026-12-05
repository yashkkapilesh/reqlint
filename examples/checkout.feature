Feature: Guest checkout
  As a guest shopper
  I want to check out without creating an account
  So that I can buy quickly

  Background:
    Given the shop has 3 products in stock
    When the guest opens the shop

  Scenario: Pay with a saved address
    Given a guest with items in the cart
    When the guest enters a delivery address
    Then the order summary shows the delivery fee
    When the guest pays by card
    Then the order is confirmed fast

  Scenario: Missing outcome
    Given a guest with an empty cart
    When the guest opens the checkout page

  Scenario: Address lookup
    And the guest enters a postcode
    When the guest selects an address
    Then the address fields are filled in
