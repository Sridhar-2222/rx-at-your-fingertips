# Role-Based Design System Implementation

## Status: Headers Wired ✅

SiteShell now applies role colors globally:
- **Chemist**: Teal (#17a2b8)
- **Distributor**: Orange (#ff9800)
- **Hospital**: Blue (#2196f3)
- **Patient**: Green (#4caf50)
- **Doctor**: Blue (#2196f3)

## Next: Replace ReachGrid with CleanRoleGrid

### Location: src/routes/_authenticated/pharmacy.tsx

**Lines to update:**
- Line 96: Patient home `<ReachGrid kind="patient" />`
- Line 125: Chemist home `<ReachGrid kind="chemist" />`
- Line 134: Business home `<ReachGrid kind={m.businesses?.kind} />`

### Pattern: Convert ReachGrid to CleanRoleGrid

```typescript
import { CleanRoleGrid } from "@/components/clean-role-grid";

// Before (ReachGrid):
<ReachGrid kind="chemist" />

// After (CleanRoleGrid):
const chemistItems = [
  { id: "sell", name: "Sell", icon: ShoppingCart, href: "/orders?task=sell" },
  { id: "buy", name: "Buy", icon: Package, href: "/orders?task=buy" },
  { id: "stock", name: "Stock", icon: Boxes, href: "/shop-stock" },
  // ... more items from reach-home.ts REACH_BUTTONS
];

<CleanRoleGrid role="chemist" items={chemistItems} columns={2} />
```

## Files to Update

1. **pharmacy.tsx** (src/routes/_authenticated/)
   - Replace ReachGrid with CleanRoleGrid for chemist/patient homes
   - Use role-based grid layouts from app-design-system.ts

2. **hospital-home.tsx** (src/routes/)
   - Apply CleanRoleGrid with 2×3 layout
   - Use hospital role colors

3. **All feature screens** (stock, orders, etc)
   - Replace tile layouts with CleanRoleGrid
   - Apply role colors to buttons

## Helper Functions

```typescript
import { getAppDesign, gridLayoutClass, iconSizeClass } from "@/lib/app-design-system";

const design = getAppDesign("chemist");
// Returns: { color, gridLayout, iconSize, spacing }

// Get Tailwind classes
const gridClass = gridLayoutClass(design.gridLayout); // "grid-cols-2"
const iconClass = iconSizeClass(design.iconSize);     // "w-8 h-8"
```

## Color Reference

| Role | Primary | Dark | Tailwind |
|------|---------|------|----------|
| Chemist | #17a2b8 | #0c5460 | cyan-600 |
| Distributor | #ff9800 | #e65100 | orange-600 |
| Hospital | #2196f3 | #1565c0 | blue-600 |
| Patient | #4caf50 | #2e7d32 | green-600 |
| Doctor | #9c27b0 | #6a1b9a | purple-600 |
| Admin | #f44336 | #c62828 | red-600 |

## Clean Grid Items Example

From `src/lib/reach-home.ts` REACH_BUTTONS:

```typescript
{
  id: "sell",
  name: "Sell",
  icon: ShoppingCart,
  href: "/orders?task=sell",
  comingSoon: false
}
```

## Next Steps

1. Convert pharmacy.tsx ReachGrids → CleanRoleGrid
2. Update hospital-home.tsx
3. Apply to all role-specific screens
4. Test on mobile (2×5 grid for chemist, 2×3 for others)
5. Verify color contrast (WCAG AA minimum)
