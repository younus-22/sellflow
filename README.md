# SellFlow

**Turn conversations into sales.**

SellFlow is a dashboard for shops that sell through Facebook Messenger. Customers often write at night, when the shop is closed. SellFlow is designed to have an AI assistant answer them and collect their orders. In the morning, the shop's team checks each order and confirms it.

**[Open the live preview](https://younus-22.github.io/sellflow/)**. Leave the email and password empty, choose Owner or Moderator, then press **Log in**.

> **This is a preview.** The screens work, but all shops, customers, orders and chats are made up. Messenger, the AI, real accounts and the database are not connected yet. Changes disappear when you reload the page.

![Orders screen in the light theme](screenshots/orders-light.png)

## How it will work

This is the full flow once Messenger and the AI are connected. The preview shows it with sample data.

1. A customer asks about a product on Messenger.
2. The AI answers with the shop's own prices, stock and policies.
3. The customer agrees to buy, and the AI collects their name, phone number and address.
4. The order appears under **To review**.
5. A person checks it, then confirms or rejects it. The AI never confirms an order.

If the AI should not answer, for example when someone asks for a refund, it hands the chat to a person.

## What is in the app

| Screen | What it is for |
| --- | --- |
| **Orders** | Check, edit, confirm or reject orders. It warns you if a price or stock changed after the customer said yes. |
| **Inbox** | Read chats, send replies, check the AI's drafts, or take over from the AI. |
| **Products** | See and change prices and stock, or import them from a CSV file. |
| **Test chat** | Try a customer question and see the answer. It uses prepared answers for now. |
| **Settings** | Choose how the AI replies, and set opening hours, delivery charges and shop policies. |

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
- [ ] Real accounts and a database
- [ ] Facebook Messenger connection
- [ ] AI replies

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
| Test chat answers | `src/data/test-answers.ts` |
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

```bash
npm run publish:pages
```

This builds the static version and pushes it to the `gh-pages` branch.
