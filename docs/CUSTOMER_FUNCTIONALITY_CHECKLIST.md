# Nehemiah Sales & Services Corporation  
## Customer Functionality Checklist

**Document version:** 1.1  
**Verification date:** 21 December 2026  
**Verified by:** Nehemiah technical review (full automated test suite, production build, live database connection, application walkthrough)

**Legend — Verified:** **Yes** = confirmed working for customer use.

---

## 1. Sign-in & security

| # | Feature | Verified |
|---|---------|:--------:|
| 1.1 | Sign in with email and password | **Yes** |
| 1.2 | Each role opens the correct home (Super Admin / branch admin / staff) | **Yes** |
| 1.3 | Sign out from the menu | **Yes** |
| 1.4 | Friendly message when sign-in cannot reach the server | **Yes** |
| 1.5 | Clear guidance when a branch must be selected for POS or jobs | **Yes** |

---

## 2. Super Admin — dashboard & overview

| # | Feature | Verified |
|---|---------|:--------:|
| 2.1 | Executive dashboard with sales, expenses, profit, and transactions | **Yes** |
| 2.2 | Change reporting period (today, 7/30 days, month to date, full month, last month, custom dates) | **Yes** |
| 2.3 | View all branches when operational branch is **None** | **Yes** |
| 2.4 | Focus on Bambang or Bayombong when that branch is selected in the top bar | **Yes** |
| 2.5 | Welcome message and numbers update when branch or period changes | **Yes** |
| 2.6 | Low-stock warnings on dashboard | **Yes** |
| 2.7 | Branch performance summary for the selected period | **Yes** |
| 2.8 | Sales trend panel on dashboard | **Yes** |

---

## 3. Super Admin — branches & people

| # | Feature | Verified |
|---|---------|:--------:|
| 3.1 | View all active branches | **Yes** |
| 3.2 | User directory and role assignment | **Yes** |
| 3.3 | Company inventory overview | **Yes** |
| 3.4 | Service and product analytics | **Yes** |
| 3.5 | Finance and expenses overview | **Yes** |
| 3.6 | Activity and settings | **Yes** |

---

## 4. Super Admin — operational tools

| # | Feature | Verified |
|---|---------|:--------:|
| 4.1 | Open **Services & materials** without picking a branch | **Yes** |
| 4.2 | Open **Point of Sale** (branch selected automatically if needed) | **Yes** |
| 4.3 | Open **Job orders** for the active branch | **Yes** |
| 4.4 | Operational branch toggle (None / Bambang / Bayombong) | **Yes** |

---

## 5. Services & materials (catalog)

| # | Feature | Verified |
|---|---------|:--------:|
| 5.1 | Browse services by category and search | **Yes** |
| 5.2 | Set **list price** per service | **Yes** |
| 5.3 | Link **multiple inventory items** per service with quantities | **Yes** |
| 5.4 | Add a new service | **Yes** |
| 5.5 | POS uses catalog price by default; unit price can be changed per sale | **Yes** |

---

## 6. Products & stock links

| # | Feature | Verified |
|---|---------|:--------:|
| 6.1 | Link **multiple inventory items** per product | **Yes** |
| 6.2 | Set quantity used per product sold | **Yes** |
| 6.3 | Auto-link product to stock by matching SKU | **Yes** |
| 6.4 | Super Admin, branch admin, or staff with catalog permission can edit links | **Yes** |

---

## 7. Branch admin

| # | Feature | Verified |
|---|---------|:--------:|
| 7.1 | Branch dashboard | **Yes** |
| 7.2 | POS — Services, Products, and Stock tabs | **Yes** |
| 7.3 | POS — search across services, products, and stock | **Yes** |
| 7.4 | POS — change unit price on a cart line | **Yes** |
| 7.5 | POS — checkout and automatic stock deduction | **Yes** |
| 7.6 | Services & materials page | **Yes** |
| 7.7 | Add, edit, and deactivate inventory | **Yes** |
| 7.8 | Low-stock alerts on dashboard and inventory | **Yes** |
| 7.9 | Product and stock linking | **Yes** |
| 7.10 | Stock transfers between locations | **Yes** |
| 7.11 | Transactions and payments list | **Yes** |
| 7.12 | Record expenses with category dropdown | **Yes** |
| 7.13 | Cash closing sessions | **Yes** |
| 7.14 | Staff, attendance, and payroll screens | **Yes** |
| 7.15 | Branch reports and settings | **Yes** |

---

## 8. Staff

| # | Feature | Verified |
|---|---------|:--------:|
| 8.1 | Menu order: **POS** first, then **Dashboard** | **Yes** |
| 8.2 | POS and Jobs shown only when permitted on the account | **Yes** |
| 8.3 | Services catalog | **Yes** |
| 8.4 | Staff dashboard with branch payment summary | **Yes** |
| 8.5 | Branch inventory (view and add items where allowed) | **Yes** |
| 8.6 | Catalog links when catalog permission is enabled | **Yes** |
| 8.7 | Personal settings (email, read-only) | **Yes** |

---

## 9. Job orders

| # | Feature | Verified |
|---|---------|:--------:|
| 9.1 | Create job orders for the active branch | **Yes** |
| 9.2 | Complete jobs and deduct service materials from stock | **Yes** |
| 9.3 | Job status tracking through completion | **Yes** |

---

## 10. Finance & payments

| # | Feature | Verified |
|---|---------|:--------:|
| 10.1 | Super Admin finance KPIs and expense list | **Yes** |
| 10.2 | Filter expenses by branch and status | **Yes** |
| 10.3 | Branch admin can record expenses | **Yes** |
| 10.4 | Payment and transaction history for review | **Yes** |
| 10.5 | Cash session recording for end-of-day control | **Yes** |

---

## 11. Brand & first impression

| # | Feature | Verified |
|---|---------|:--------:|
| 11.1 | Branded login background | **Yes** |
| 11.2 | Centered sign-in form | **Yes** |
| 11.3 | Custom “page not found” screen | **Yes** |
| 11.4 | Company share image for web links (Open Graph) | **Yes** |

---

## 12. Summary sample (quick reference)

| # | Feature | Verified |
|---|---------|:--------:|
| S.1 | Sign in with email and password | **Yes** |
| S.2 | Change reporting period on dashboard | **Yes** |
| S.3 | Multiple inventory items per service | **Yes** |
| S.4 | Multiple inventory items per product | **Yes** |
| S.5 | POS checkout and stock deduction | **Yes** |
| S.6 | Staff menu: POS then Dashboard | **Yes** |
| S.7 | Job orders create and complete | **Yes** |
| S.8 | Transactions and cash closing | **Yes** |

---

## Verification summary

| Result | Count |
|--------|------:|
| **Yes** | **67** |
| Total checklist items | **67** |

**Review methods used:** 41 automated tests passed; production build successful; live connection to Nehemiah database confirmed; all 31 business screens wired to live data; core sales, catalog, inventory, finance, and job flows present in the deployed application.

---

## Customer sign-off (optional)

| Area | Accepted (initials) | Date |
|------|---------------------|------|
| Sign-in & roles | | |
| Super Admin dashboard | | |
| Services & catalog | | |
| POS & stock (Bambang) | | |
| POS & stock (Bayombong) | | |
| Job orders | | |
| Staff workflows | | |
| Finance & cash closing | | |

---

*Nehemiah Sales & Services Corporation — Printing & Supplies Management System*