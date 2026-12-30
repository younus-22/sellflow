# SellFlow

**Turn conversations into sales.**

SellFlow is a dashboard for shops that sell through Facebook Messenger, WhatsApp and Instagram. Customers often write at night, when the shop is closed. SellFlow is designed to have an AI assistant answer them and collect their orders. In the morning, the shop's team checks each order and confirms it.

**[Open the live preview](https://sellflow-amber-beta.vercel.app)**. Leave the email and password empty, choose Owner or Moderator, then press **Log in**.

> **This is a preview.** Shops, customers, orders and chats are sample data. Test chat can answer a question and scan a product photo. Messenger, WhatsApp, Instagram, couriers and real accounts are not connected yet. Changes disappear when you reload the page.

![Orders screen in the light theme](screenshots/orders-light.png)

## How it will work

This is the full flow once the messaging apps and the AI are connected. The preview shows it with sample data.

1. A customer asks about a product in a chat. They can type, send a photo or leave a voice message.
2. The AI answers with the shop's own prices, stock and policies.
3. The customer agrees to buy, and the AI collects their name, phone number and address.
4. The order appears under **To review**.
5. A person checks it, then confirms or rejects it. The AI never confirms an order.
6. The team books a courier and follows the parcel.

If the AI should not answer, for example when someone asks for a refund, it hands the chat to a person.

## What is in the app

| Screen | What it is for |
| --- | --- |
| **Orders** | Check, edit, confirm or reject orders. It warns you if a price or stock changed after the customer said yes. You can also agree a lower price, apply an offer or ask for an advance. |
| **Inbox** | Read chats from every channel in one place, including photo matches and voice transcripts. Send replies, check the AI's drafts, or take over from the AI. |
| **Follow-ups** | See who to contact today, send a prepared message or call, and record the result. |
| **Delivery** | Book one or many parcels with a courier and follow their progress. |
| **Customers** | See each customer's order history and how often they return parcels. |
| **Products** | See and change prices and stock, set a lowest price for bargaining, or import products from a CSV file. |
| **Offers** | Create discounts and free delivery deals. |
| **Marketing** | Reply to comments, set auto replies, schedule posts and compare ad results. |
| **Test chat** | Try a customer question, or attach a photo. The answer uses this shop's prices and stock, then looks for similar items on 1688. |
| **Settings** | Choose how the AI replies, and set opening hours, delivery charges, advance payments, channels and shop policies. |

The app works on phones and computers, shows messages in Bangla, Banglish and English, and has light, dark and system themes.

![Inbox screen in the dark theme](screenshots/inbox-dark.png)

### Who can do what

- **Owner:** everything.
- **Moderator:** everything except opening Settings and deleting customer data.

### How the AI can reply

- **AI off:** messages are saved, and the AI writes nothing.
- **Drafts only:** the AI writes a draft, and a person checks and sends it.
- **Night replies:** the AI replies by itself while the shop is closed, and only writes drafts during opening hours.

## What is done and what is next

- [x] All screens, with sample data
- [x] Light, dark and system themes
- [x] Test chat answers and photo scan
- [ ] Real accounts and a database
- [ ] Messenger, WhatsApp and Instagram connections
- [ ] Courier connections
- [ ] AI replies in the inbox

## For developers

Built with Next.js, React, TypeScript and Tailwind CSS.

### Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Put in your own content

| What | File |
| --- | --- |
| Shop name, hours, delivery charges, policies | `src/data/shop.ts` |
| Products, prices, stock | `src/data/products.ts` |
| Orders | `src/data/orders.ts` |
| Chats | `src/data/conversations.ts` |
| Customer history, offers, follow-ups, posts, comments and ads | `src/data/growth.ts` |
| Test chat questions | `src/data/test-answers.ts` |
| Colours, light and dark | `src/app/globals.css` |
| Logo | `src/components/logo.tsx` and `src/app/icon.svg` |

Every page reads and changes data through `src/lib/data.ts`. The backend will replace the code in that file.

### See other states

Add one of these to a page address, for example `/orders?preview=empty`: `loading`, `empty`, `error`, `banners`.

### Check it

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

### Update the live preview

The live preview is the Vercel site. Pushing to `main` updates it.

```bash
npm run publish:pages
```

This builds the static copy and pushes it to the `gh-pages` branch. That copy cannot answer Test chat, because photo search runs on the server.
