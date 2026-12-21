# Malu-Gang-E-Shop Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity Integrity**: `Order.buyerUid`, `SellRequest.sellerUid`, and `UserProfile.uid` must strictly equal `request.auth.uid` on create and remain immutable on update.
2. **Email Verification Gate**: All authenticated writes and admin privilege checks strictly require `request.auth.token.email_verified == true`.
3. **Price & Total Integrity**: On `Order` creation, `unitPrice` must equal the referenced active `Listing.price`, `totalAmount` must equal `unitPrice * quantity`, `quantity` must be between `1` and `100`, and `status` must start as `'pending'`.
4. **PII Isolation**: `orders`, `sellRequests`, and `users` store emails/phones and may only be read (`get` and `list`) by the owning user or a verified admin.
5. **No Self-Assigned Roles**: `users/{userId}` forbids any `role`/`isAdmin` shadow keys via `hasOnly()`. Only verified admin `arnob6785@gmail.com` or UIDs in `/admins/{uid}` satisfy `isAdmin()`.
6. **Terminal State Locking**: Once an `Order` reaches `delivered` or `cancelled`, or a `SellRequest` reaches `rejected` or `listed`, only `isAdmin()` may modify it.
7. **Server Timestamps**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.

## 2. The "Dirty Dozen" Malicious Payloads

1. **Identity Spoofing (Order)**: Authenticated user creates an `order` with `buyerUid: "victim_uid"`.
2. **Price Tampering (Order)**: Buyer creates an `order` for a $500 listing with `unitPrice: 1, totalAmount: 1`.
3. **Math Mismatch (Order)**: Buyer sends `unitPrice: 50, quantity: 2, totalAmount: 10`.
4. **Status Shortcutting (Order)**: Buyer creates an `order` with `status: "delivered"`.
5. **Ghost Field / Shadow Update (User)**: User updates `/users/{uid}` with `{ isAdmin: true }`.
6. **Email Spoofing (Admin)**: Attacker token has `email: "arnob6785@gmail.com"` with `email_verified: false`.
7. **PII Blanket Read (Orders)**: Non-admin buyer calls `list` on `/orders` without filtering `buyerUid == request.auth.uid`.
8. **Cross-User Sell Request Read**: User A reads User B's `/sellRequests/{reqB}` containing `sellerPhone`.
9. **Orphan Order Creation**: Buyer creates an order with non-existent `listingId: "ghost_listing_999"`.
10. **ID Poisoning**: Attacker writes to `/listings/` with a 500-char ID or invalid characters (`$bad!id`).
11. **Timestamp Forgery**: User submits `createdAt` set to a past year instead of `request.time`.
12. **Array / String Exhaustion**: Attacker creates a listing or order with a 50,000-character `description` or 200-item `highlights` array.
