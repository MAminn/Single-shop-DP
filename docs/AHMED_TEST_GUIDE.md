# SYNT — Test Guide for Ahmed

Written for: Ahmed, who will test every change from the client's task list. No coding needed.

**How to use this guide:** go through the sections in order. Each one says where to go, what to do and what you should see. If what you see is different, write down the section number, what you did, and a screenshot. Send that to Saif.

## Before you start

- Test on a **test copy** of the site (a local or staging copy), not on syntperfumes.com, because some steps create, delete and cancel orders.
- You need two accounts: an **admin** account and a normal customer (you can just shop as a guest).
- Keep Bosta and email in **test mode**. Never use the real Bosta key while testing. If a step needs Bosta, ask Saif.
- Dashboard address: `/dashboard`. The pages below are written as addresses you can paste after the site name.

---

## 1. Cart page (the new "reward ladder" design)

**Setup:** in the dashboard, make sure there are these offers active: "Buy 2 Get 1", a "Buy 5 for 2,100" style offer, and a Free Shipping offer.

1. Go to the shop and add **3 perfumes** to the cart, then open `/cart`.
2. Check the top: the title says **Your cart** with a small pill, **3 bottles**.
3. Check the dark bar under the title: a progress line with milestones (free shipping, free bottle, an amount off). A message says how many more bottles unlock the next reward.
4. Check the row of small perfume chips in that bar. Tap the **+** on one. It should be added to the cart.
5. One of the 3 items should be free. Check that it shows a green tag **Free with Buy 2 Get 1** and the price **Free**.
6. Check **Order Summary**:
   - Subtotal.
   - One separate line for each offer, with the amount taken off (for example Buy 2 Get 1 −650). Nothing hidden behind a tap.
   - **Shipping: FREE** on its own line.
   - **Total**: the original total is crossed out in red, and the real total is next to it.
   - A green box: **You are saving …**.
7. Under the checkout button, check the line "Cash on delivery or pay online" and the five badges (Cash on delivery, Visa, Mastercard, Meeza, Apple Pay).
8. On a phone-size window: check the bottom bar shows the total and a Checkout button.

**Known to check by eye:** spacing and colors. Compare the page with the design the client sent and tell Saif about anything that looks different.

## 2. Excluding products from an offer

1. Go to `/dashboard/offers` and create (or edit) an offer.
2. Find the option to **exclude products**. Pick a few from the searchable list (type part of a name). You should not need to type product IDs.
3. Save. Put one excluded product and two normal ones in the cart.
4. **Expected:** the excluded product does not count toward the offer and gets no discount.
5. Delete the exclusion list, save, and check the product counts again.

## 3. Order archive (deleted orders)

1. Go to `/dashboard/orders`. Delete a **test** order. A confirmation should appear first (see section 4).
2. The order disappears from the list.
3. Click **Deleted orders** (or go to `/dashboard/orders/archive`). Your deleted order should be there.
4. Open it and check that you can see its details.
5. **Restore** it. It should come back in `/dashboard/orders` with the same data and status.

## 4. "Are you sure?" before every delete

In the dashboard, click delete on each of these, **cancel** the confirmation, and check nothing is deleted. Then confirm once on a test item and check it is deleted:

These four were changed on purpose:

- Products (`/dashboard/products`)
- Fonts (typography)
- Custom pixel events
- Subscribers (`/dashboard/settings`)

Then also try delete on offers, categories, promo codes, reviews, users and orders. Those were not all checked, so they are the likely place to find a missing confirmation.

Tell Saif about **any delete button that deletes at once without asking**.

## 5. Drag to reorder products

1. Go to `/dashboard/products/order`.
2. Drag a product to a new position. Save if there is a save button.
3. Open the shop page. The new order should show there.
4. Check there is no typed "Sort Order" box anymore for this.

## 6. Analytics: choose any days

1. Go to `/dashboard/admin/analytics`.
2. Find **Orders by date**. Try the quick ranges (for example last 7 days) and then pick a custom start and end date.
3. Check the number of orders and the revenue. Compare them with the orders list for the same days.
4. Try a range with no orders. It should show zero, not an error.

## 7. Viewer account (can look, can't change)

1. Go to `/dashboard/users` and create a user with the role **viewer**.
2. Log in as that user.
3. **Expected:** they can open the dashboard and look at orders, products and analytics.
4. **Expected:** they cannot add, edit or delete anything. Try: change an order status, edit a product, delete a product, change settings. All of these should be blocked (a message, or the buttons are missing).
5. Log out and log back in as admin to check admin can still do everything.

## 8. Testimonials with a customer photo

1. Go to `/dashboard/admin/homepage`, find **Testimonials**.
2. Upload a customer photo for one testimonial and save.
3. Open the homepage. The photo should show large at the top of the card, with the review text and the name below it.
4. A testimonial with no photo should still look normal.

## 9. Niche Perfumes homepage section

1. Go to `/dashboard/admin/homepage`, find **Niche Perfumes**.
2. Turn it on. Change the **title** and **subtitle**. Pick a few products by hand.
3. Open the homepage. Check the section shows your title, subtitle, the products you picked (in the order you picked) and a **View all** button.
4. Turn it off. The section should disappear from the homepage.

## 10. Low-stock warning

1. Go to `/dashboard/settings` and find the **low stock** setting. Set the number (for example 5) and save.
2. Edit a product so its stock is **below** that number but above zero.
3. Open `/dashboard`. You should see a warning about that product running low (not only "sold out").
4. Set its stock to 0. It should now show as sold out. Put the stock back afterwards.

## 11. New product page

Open any perfume page and check each part:

- Bottle photo with the **New** badge and a heart button.
- "For him / For her · 55 ml", the name, "Inspired by …", price with the old price crossed out, and **In stock**.
- Four small boxes: Lasts, Intensity, Concentration, Wear it. (They fill from the product's fragrance information. If a box is empty, the information is missing in the dashboard for that product.)
- A quantity box with the note about adding a 2nd bottle for free shipping, plus **Add to cart** and **Buy now**.
- The three trust notes: Cash on delivery, 14-day returns, ships in 2–5 days.
- **How it smells**: top, middle and base notes in coloured bands, next to **The story**.
- **Details** tabs: Shipping, Returns, Ingredients, Layering. Click each tab.
- **Questions**: tap each question to open its answer.
- What customers say (reviews).
- Scroll down: a bar with the name, price and Add to cart sticks to the bottom.
- **No footer** at the bottom of this page.

Also check on a phone-size window. The text for Shipping, Returns and the questions is edited in `/dashboard/settings`.

## 12. No footer on checkout

Open `/checkout` with something in the cart. There should be no footer. The footer should still show on the normal pages like the homepage.

## 13. Bosta statuses reaching the dashboard

This one needs Saif, because it needs the Bosta dashboard.

1. Saif must first register the webhook in Bosta (the address of the site's Bosta webhook, with the secret key set in the server settings).
2. Send a test order to Bosta from the order page.
3. In Bosta, move the shipment: picked up, out for delivery, delivered (and in another test: returned).
4. **Expected:** the order status in our dashboard changes by itself within a minute or so, without anyone clicking.
5. If it does not change, tell Saif the order number and the Bosta tracking number.

## 14. Pixel: each purchase counted once

1. Place **one** test order paying online and **one** cash-on-delivery order.
2. Go to `/dashboard/admin/pixels/events`. Filter by **Purchases**.
3. **Expected:** each order has **one** purchase row. An online-paid order shows it right after payment. A COD order shows it after you **confirm** the order in the dashboard.
4. Reload the order confirmation page a few times. No extra purchase rows should appear.
5. In Meta Events Manager, open **Test events** and repeat. Each order should show **one** Purchase.
6. After about 2 days, Saif will recheck "Deduplication" for the Purchase event in Meta.

---

## Report format

For each problem, send: the section number, what you clicked, what you expected, what happened, and a screenshot. Mark things as **works**, **wrong**, or **couldn't test**.
