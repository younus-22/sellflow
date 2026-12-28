# SellFlow dashboard

Dashboard for a night-time Messenger sales assistant, with sample data.

Live preview: https://younus-22.github.io/sellflow/

 There is no backend yet: login is visual only, and changes disappear when you reload.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Put in your own content

| What | File |
| --- | --- |
| Shop name, hours, delivery charges, policies | `src/data/shop.ts` |
| Products, prices, stock | `src/data/products.ts` |
| Orders | `src/data/orders.ts` |
| Chats | `src/data/conversations.ts` |
| Test chat answers | `src/data/test-answers.ts` |
| Colours | `src/app/globals.css` |
| Logo | `src/components/logo.tsx` and `src/app/icon.svg` |

Every page reads and changes data through `src/lib/data.ts`. The backend will replace the code in that file.

## See other states

Add one of these to a page address, for example `/orders?preview=empty`: `loading`, `empty`, `error`, `banners`.

## Update the live preview

```bash
npm run publish:pages
```

This builds the static version and pushes it to the `gh-pages` branch.

## Check it

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
