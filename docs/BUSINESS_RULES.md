# Nehemiah business rules (defaults — owner sign-off recommended)

| Topic | Default implementation |
| --- | --- |
| Inventory cost | Weighted average (not yet in schema — base_price list only) |
| Job reserve | Reserve at job accept — **not implemented** (deduct on complete only) |
| Job consume | `complete_job_order` deducts service recipe × job units |
| POS stock | `checkout_order` deducts via `products.inventory_item_id` + service recipes; blocks if insufficient |
| Product link | `link_product_inventory` / `sync_product_inventory_by_sku` (`can_manage_catalog`) |
| Catalog access | Owner, branch admin, or staff with `permissions.catalog` |
| Service recipes | `service_consumables` + `replace_service_consumables` (owner) |
| Revenue recognition | Order `completed` on checkout RPC |
| Refunds | Reversal payment row — **RPC pending** |
| Payroll | Owner-only `post_payroll_run`; branch admin drafts only |
| Cash closing | Cash sessions recorded; reconciliation RPC **pending** |
| Checkout | `checkout_order` with idempotency key; no duplicate charge on retry |
| Branch scope | RLS + app passes `branch_id` on operational routes |

Signed-off by owner: _pending_