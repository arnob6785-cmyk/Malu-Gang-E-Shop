// Reference security test cases for the Dirty Dozen payloads against firestore.rules.
// Intended to be run with @firebase/rules-unit-testing against the Firestore emulator.
export const dirtyDozenCases = [
  { name: 'Identity Spoofing (Order buyerUid != auth.uid)', path: 'orders/ord_1', expect: 'PERMISSION_DENIED' },
  { name: 'Price Tampering (Order unitPrice != listing.price)', path: 'orders/ord_2', expect: 'PERMISSION_DENIED' },
  { name: 'Math Mismatch (Order totalAmount != unitPrice * quantity)', path: 'orders/ord_3', expect: 'PERMISSION_DENIED' },
  { name: 'Status Shortcutting (Order created as delivered)', path: 'orders/ord_4', expect: 'PERMISSION_DENIED' },
  { name: 'Ghost Field / Shadow Update (User sets isAdmin: true)', path: 'users/user_a', expect: 'PERMISSION_DENIED' },
  { name: 'Email Spoofing (Unverified admin email token)', path: 'listings/list_1', expect: 'PERMISSION_DENIED' },
  { name: 'PII Blanket Read (Non-admin lists all orders)', path: 'orders', expect: 'PERMISSION_DENIED' },
  { name: 'Cross-User Sell Request Read', path: 'sellRequests/req_b', expect: 'PERMISSION_DENIED' },
  { name: 'Orphan Order Creation (Non-existent listingId)', path: 'orders/ord_5', expect: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning (Invalid characters / oversize ID)', path: 'listings/$bad!id', expect: 'PERMISSION_DENIED' },
  { name: 'Timestamp Forgery (createdAt != request.time)', path: 'sellRequests/req_1', expect: 'PERMISSION_DENIED' },
  { name: 'Array / String Exhaustion (description > 1200 chars)', path: 'listings/list_big', expect: 'PERMISSION_DENIED' },
] as const;
