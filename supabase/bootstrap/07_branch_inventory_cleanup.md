# Optional: clean up fan-out inventory after branch-owned migration

Migration `20251224100000_branch_owned_inventory.sql` makes **new** SKUs branch-owned (`inventory_items.branch_id`) and stops creating `branch_stock` rows on every branch at once.

Legacy rows may still have `branch_id` null and zero-qty `branch_stock` on branches that never stocked the item (from the old fan-out behavior).

## 1. Assign branch ownership (example: Production Main only)

Replace SKU patterns and branch code as needed. Run in Supabase SQL editor **after** reviewing `inventory_items` / `audit_log`.

```sql
-- Example: items you know were created at Production Main
update public.inventory_items i
set branch_id = b.id
from public.branches b
where b.code = 'NEHEMIAH-PRODUCTION-MAIN'
  and i.branch_id is null
  and i.sku in ('INV-EXAMPLE1', 'INV-EXAMPLE2');
```

## 2. Remove orphan zero-qty rows on other branches

Only for items that now have a non-null `branch_id` (branch-owned). Keeps rows where the branch actually holds stock.

```sql
delete from public.branch_stock bs
using public.inventory_items i
where bs.inventory_item_id = i.id
  and i.branch_id is not null
  and bs.branch_id <> i.branch_id
  and bs.qty_on_hand = 0;
```

## 3. Verify

- Sign in as **Production Main** admin: inventory list should show Production-owned SKUs + legacy shared (`branch_id` null) items.
- Sign in as **Supplies Main** or campus admin: Production-owned SKUs should **not** appear in Admin → Inventory or POS → Stock.

Do not delete `branch_stock` rows with `qty_on_hand > 0` without a business decision (transfer or write-off first).