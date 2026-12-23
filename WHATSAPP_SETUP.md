# WhatsApp Click-to-Chat Setup & Testing (`WHATSAPP_SETUP.md`)

Tapy Store uses **manual WhatsApp Click-to-Chat** links (`https://wa.me/...`). No Meta Developer account, WhatsApp Cloud API tokens, webhooks, or paid messaging providers are required.

## 1. Two Distinct WhatsApp Flows
1. **Buyer → Store (`+91 8073287188` / `918073287188`):**
   - Triggered from `checkout.html` when the buyer clicks **Place Order via WhatsApp** after `create_order_atomic` saves the order as `PENDING_APPROVAL` and `AWAITING_PAYMENT`.
   - Builds the structured multiline draft (`*TAPY STORE — NEW ORDER REQUEST*`, Order ID, IST Date/Time, Customer & Address, Itemized Products/Variants/Prices, Summary, Notes) using `encodeURIComponent()`.
   - Opens WhatsApp directly. The buyer reviews the draft and manually presses **Send**.
   - Returning to `checkout.html` shows the saved pending order with **Open WhatsApp Again**, **Copy Order Details**, **View My Orders**, and **Continue Shopping**.
2. **Admin → Customer (`admin.html` → Order Requests / WhatsApp Actions):**
   - Uses the customer's validated international mobile/WhatsApp number (`91XXXXXXXXXX`) and opens a polite follow-up draft containing Order ID and Order Amount.
   - Admin independently confirms actual payment receipt before clicking **Payment Received & Approve**.

## 2. Long Cart Fallback
If a cart has many items and the encoded `wa.me` URL exceeds `7000` characters, `buildBuyerWhatsAppURL()` automatically opens a short draft containing the saved `Order ID` and `Total payable`, while the **Copy Order Details** button (with manual textarea selection fallback) provides the full itemized breakdown.

## 3. Safe Verification Without Sending Live Messages
- Inspect generated URLs and decoded drafts directly in browser DevTools or via the automated test suite (`tests/marketplace-workflow.test.mjs`).
- Remember: opening a `wa.me` link never confirms delivery or payment. Only the administrator clicking **Payment Received & Approve** confirms an order.
