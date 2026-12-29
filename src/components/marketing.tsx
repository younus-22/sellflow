"use client";

import { Plus, Trash2, Wand2 } from "lucide-react";
import { useState } from "react";
import { busiestTimes } from "@/data/growth";
import { addCommentRule, addPost, deleteCommentRule, deletePost, replyToComment, saveShop } from "@/lib/data";
import { money } from "@/lib/orders";
import { adResult, matchComment, parseKeywords } from "@/lib/sales";
import { formatWhen, fromDhakaInput, toDhakaInput } from "@/lib/time";
import type { CommentRule, Post, PostComment, PostNetwork, Workspace } from "@/lib/types";
import { Card, ChannelTag, Chips, Figures, IconButton, SampleNote, useTab } from "./sales-ui";
import { Badge, Button, DataGate, EmptyState, Field, Input, ListSkeleton, PageBody, Section, Select, Tabs, Textarea, cn } from "./ui";

const TABS = ["comments", "posts", "ads"] as const;

export function MarketingPage() {
  const tab = useTab(TABS);
  return (
    <PageBody title="Marketing">
      <DataGate what="your marketing" skeleton={<ListSkeleton />}>
        {(data, now) => (
          <>
            <SampleNote>Facebook, Instagram and Meta ads are not connected. Nothing here is posted publicly.</SampleNote>
            <Tabs
              flush
              label="Marketing"
              active={tab}
              items={[
                { id: "comments", label: "Comments", href: "/marketing?tab=comments", count: data.comments.filter((c) => !c.reply).length },
                { id: "posts", label: "Posts", href: "/marketing?tab=posts" },
                { id: "ads", label: "Ads", href: "/marketing?tab=ads" },
              ]}
            />
            {tab === "comments" && <Comments data={data} now={now} />}
            {tab === "posts" && <Posts data={data} now={now} />}
            {tab === "ads" && <Ads data={data} />}
          </>
        )}
      </DataGate>
    </PageBody>
  );
}

const short = (text: string, n = 60) => (text.length > n ? `${text.slice(0, n).trimEnd()}…` : text);

// Comments -----------------------------------------------------------------

function Comments({ data, now }: { data: Workspace; now: number }) {
  const [filter, setFilter] = useState<"waiting" | "all">("waiting");
  const shown = data.comments.filter((c) => filter === "all" || !c.reply).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <Chips
        label="Filter comments"
        value={filter}
        onChange={setFilter}
        options={[
          ["waiting", "Waiting"],
          ["all", "All"],
        ]}
      />
      {shown.length ? (
        <Card className="p-0!">
          <ul className="divide-y divide-line">
            {shown.map((c) => (
              <CommentRow key={c.id} comment={c} post={data.posts.find((p) => p.id === c.postId)} now={now} />
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState>{data.comments.length ? "Every comment has a reply." : "No comments yet. Comments on your Facebook and Instagram posts appear here."}</EmptyState>
      )}
      <Rules data={data} />
    </>
  );
}

function CommentRow({ comment, post, now }: { comment: PostComment; post?: Post; now: number }) {
  const [text, setText] = useState("");
  return (
    <li className="flex flex-col gap-2 p-4 lg:px-6">
      <p className="text-sm text-muted">
        {comment.network} · {formatWhen(comment.at, now)}
        {post && ` · ${short(post.caption, 45)}`}
      </p>
      <p>
        <strong className="font-semibold">{comment.author}</strong> {comment.body}
      </p>
      {comment.reply ? (
        <div className="ml-4 rounded-xl bg-raised px-3.5 py-2.5 sm:ml-8">
          <p className="text-sm font-medium text-muted">{comment.reply.by}</p>
          <p className="wrap-anywhere">{comment.reply.body}</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <div className="min-w-52 flex-1">
            <Input aria-label={`Reply to ${comment.author}`} placeholder="Write a public reply" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <Button variant="primary" disabled={!text.trim()} onClick={() => replyToComment(comment.id, text.trim())}>
            Reply
          </Button>
        </div>
      )}
    </li>
  );
}

function Rules({ data }: { data: Workspace }) {
  const { commentRules, shop } = data;
  const [adding, setAdding] = useState(false);
  const [words, setWords] = useState("");
  const [match, setMatch] = useState<CommentRule["match"]>("contains");
  const [reply, setReply] = useState("");
  const [fallback, setFallback] = useState(shop.defaultCommentReply);
  const [trial, setTrial] = useState("");
  const keywords = parseKeywords(words);
  const hit = matchComment(trial, commentRules);
  const answer = hit?.reply ?? shop.defaultCommentReply;

  return (
    <Section
      title="Auto replies"
      action={
        !adding && (
          <Button
            onClick={() => {
              setWords("");
              setReply("");
              setAdding(true);
            }}
          >
            <Plus className="size-4" aria-hidden />
            Add rule
          </Button>
        )
      }
    >
      <p className="text-[0.9375rem] text-muted">When a comment matches a keyword, your written reply is posted. The first matching rule wins.</p>

      {adding && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl bg-raised p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
            <Field label="Keywords, separated by commas">{(p) => <Input {...p} autoFocus value={words} onChange={(e) => setWords(e.target.value)} placeholder="size, সাইজ" />}</Field>
            <Field label="Match">
              {(p) => (
                <Select {...p} value={match} onChange={(e) => setMatch(e.target.value as CommentRule["match"])}>
                  <option value="contains">Comment contains it</option>
                  <option value="exact">Comment is exactly it</option>
                </Select>
              )}
            </Field>
          </div>
          <Field label="Reply">{(p) => <Textarea {...p} rows={2} maxLength={500} value={reply} onChange={(e) => setReply(e.target.value)} />}</Field>
          <div className="flex justify-end gap-3">
            <Button onClick={() => setAdding(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!keywords.length || !reply.trim()}
              onClick={async () => {
                await addCommentRule({ keywords, match, reply: reply.trim() });
                setAdding(false);
              }}
            >
              Save rule
            </Button>
          </div>
        </div>
      )}

      <ul className="mt-3 divide-y divide-line">
        {commentRules.map((rule) => (
          <li key={rule.id} className="flex items-start gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="mb-1 flex flex-wrap items-center gap-1.5 text-sm text-muted">
                {rule.match === "exact" ? "Exactly" : "Contains"}
                {rule.keywords.map((k) => (
                  <span key={k} className="rounded-md bg-raised px-2 py-0.5 font-medium text-ink">
                    {k}
                  </span>
                ))}
              </p>
              <p className="wrap-anywhere">{rule.reply}</p>
            </div>
            <IconButton label={`Delete rule for ${rule.keywords[0]}`} onClick={() => deleteCommentRule(rule.id)}>
              <Trash2 className="size-4" aria-hidden />
            </IconButton>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-col gap-5 border-t border-line pt-4">
        <div className="flex flex-col gap-3">
          <Field label="Reply when no rule matches" hint="Leave empty to let your team answer.">
            {(p) => <Input {...p} maxLength={500} value={fallback} onChange={(e) => setFallback(e.target.value)} />}
          </Field>
          {fallback.trim() !== shop.defaultCommentReply && (
            <Button variant="primary" className="self-start" onClick={() => saveShop({ defaultCommentReply: fallback.trim() })}>
              Save reply
            </Button>
          )}
        </div>
        <div>
          <Field label="Try your rules">{(p) => <Input {...p} value={trial} placeholder="Type a comment, like: dam koto?" onChange={(e) => setTrial(e.target.value)} />}</Field>
          {trial.trim() && (
            <p aria-live="polite" className={cn("mt-2 rounded-xl px-3.5 py-2.5", answer ? "bg-good-tint text-good" : "bg-raised text-muted")}>
              {answer || "No auto reply. This comment waits for your team."}
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}

// Posts --------------------------------------------------------------------

function Posts({ data, now }: { data: Workspace; now: number }) {
  const [writing, setWriting] = useState(false);
  const scheduled = data.posts.filter((p) => p.status === "scheduled").sort((a, b) => a.at.localeCompare(b.at));
  const published = data.posts.filter((p) => p.status === "published").sort((a, b) => b.stats.sales - a.stats.sales);

  return (
    <>
      {writing ? (
        <Composer data={data} now={now} onDone={() => setWriting(false)} />
      ) : (
        <Button variant="primary" className="self-start" onClick={() => setWriting(true)}>
          <Plus className="size-4" aria-hidden />
          New post
        </Button>
      )}

      {scheduled.length > 0 && (
        <Section title="Scheduled">
          <ul className="divide-y divide-line">
            {scheduled.map((post) => (
              <li key={post.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-52 flex-1">
                  <p className="text-sm font-medium text-accent">
                    {formatWhen(post.at, now)} · {post.networks.join(" and ")}
                  </p>
                  <p className="wrap-anywhere whitespace-pre-wrap">{post.caption}</p>
                </div>
                <Button variant="danger" onClick={() => deletePost(post.id)}>
                  Cancel post
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {published.length ? (
        <Section title="Results by post">
          <p className="mb-2 text-[0.9375rem] text-muted">Best selling first. An order counts for the last post the customer commented on.</p>
          <ul className="divide-y divide-line">
            {published.map((post) => (
              <li key={post.id} className="flex flex-col gap-3 py-4 last:pb-0">
                <div>
                  <p className="font-medium wrap-anywhere whitespace-pre-wrap">{post.caption}</p>
                  <p className="text-sm text-muted">
                    {post.networks.join(" and ")} · {formatWhen(post.at, now)}
                  </p>
                </div>
                <Figures
                  items={[
                    ["Comments", post.stats.comments],
                    ["Chats", post.stats.chats],
                    ["Orders", post.stats.orders],
                    ["Sales", money(post.stats.sales)],
                  ]}
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : (
        !scheduled.length && !writing && <EmptyState>No posts yet. Write your first post to see how many chats and orders it brings.</EmptyState>
      )}
    </>
  );
}

function captionFor(productId: string, data: Workspace) {
  const product = data.products.find((p) => p.id === productId);
  if (!product) return "";
  const live = data.variants.filter((v) => v.productId === productId && v.active && v.stock !== "out_of_stock");
  const unique = (list: string[]) => [...new Set(list.filter(Boolean))].join(", ");
  return [
    product.name,
    product.description,
    live.length && `Price: ${money(Math.min(...live.map((v) => v.price)))}`,
    unique(live.map((v) => v.color)) && `Colours: ${unique(live.map((v) => v.color))}`,
    unique(live.map((v) => v.size)) && `Sizes: ${unique(live.map((v) => v.size))}`,
    "Message us to order.",
  ]
    .filter(Boolean)
    .join("\n");
}

function Composer({ data, now, onDone }: { data: Workspace; now: number; onDone: () => void }) {
  const [productId, setProductId] = useState("");
  const [caption, setCaption] = useState("");
  const [networks, setNetworks] = useState<PostNetwork[]>(["Facebook", "Instagram"]);
  const [later, setLater] = useState(false);
  const [when, setWhen] = useState(() => toDhakaInput(Math.ceil(now / 3_600_000) * 3_600_000 + 24 * 3_600_000));
  const at = fromDhakaInput(when);
  const timeError = later && !(at > now) ? "Choose a time in the future." : null;

  return (
    <Section title="New post">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Product (optional)" className="min-w-52 flex-1">
            {(p) => (
              <Select {...p} value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">No product</option>
                {data.products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button disabled={!productId} onClick={() => setCaption(captionFor(productId, data))}>
            <Wand2 className="size-4" aria-hidden />
            Fill in from product
          </Button>
        </div>
        <Field label="Caption">{(p) => <Textarea {...p} rows={5} maxLength={2000} value={caption} onChange={(e) => setCaption(e.target.value)} />}</Field>
        <fieldset className="flex flex-wrap items-center gap-x-6">
          <legend className="text-sm font-medium">Post to</legend>
          {(["Facebook", "Instagram"] as const).map((n) => (
            <label key={n} className="flex min-h-11 items-center gap-2.5">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={networks.includes(n)}
                onChange={(e) => setNetworks(e.target.checked ? [...networks, n] : networks.filter((x) => x !== n))}
              />
              {n}
            </label>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-x-6">
          <legend className="text-sm font-medium">When</legend>
          {[false, true].map((value) => (
            <label key={String(value)} className="flex min-h-11 items-center gap-2.5">
              <input type="radio" name="when" className="size-5 accent-primary" checked={later === value} onChange={() => setLater(value)} />
              {value ? "Schedule" : "Now"}
            </label>
          ))}
        </fieldset>
        {later && (
          <Field label="Date and time (Bangladesh)" error={timeError} className="sm:max-w-72">
            {(p) => <Input {...p} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />}
          </Field>
        )}
        <div className="flex justify-end gap-3">
          <Button onClick={onDone}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!caption.trim() || !networks.length || Boolean(timeError)}
            onClick={async () => {
              await addPost({
                caption: caption.trim(),
                networks,
                productId: productId || null,
                status: later ? "scheduled" : "published",
                at: new Date(later ? at : Date.now()).toISOString(),
              });
              onDone();
            }}
          >
            {later ? "Schedule post" : "Publish now"}
          </Button>
        </div>
      </div>
    </Section>
  );
}

// Ads ----------------------------------------------------------------------

const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const BLOCKS = ["12 am", "4 am", "8 am", "12 pm", "4 pm", "8 pm"];
const DAY_NAMES = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function Ads({ data }: { data: Workspace }) {
  if (!data.ads.length) return <EmptyState>No ad results yet. Campaigns that bring chats appear here.</EmptyState>;
  const sum = (key: "spend" | "orders" | "sales" | "chats") => data.ads.reduce((total, ad) => total + ad[key], 0);
  const all = { spend: sum("spend"), orders: sum("orders"), sales: sum("sales") };
  const ratio = (value: number) => `৳${value.toFixed(1)}`;
  const peak = Math.max(...busiestTimes.flat());
  const peakDay = busiestTimes.findIndex((row) => row.includes(peak));

  return (
    <>
      <Section title="All campaigns">
        <Figures
          items={[
            ["Spent", money(all.spend)],
            ["Sales", money(all.sales)],
            ["Sales per ৳1 spent", ratio(adResult(all).perTaka)],
            ["Cost per order", all.orders ? money(adResult(all).perOrder!) : "None"],
          ]}
        />
        <p className="mt-3 text-sm text-muted">You still create and change ads in Meta Ads Manager.</p>
      </Section>

      {data.ads.map((ad) => {
        const { perTaka, perOrder } = adResult(ad);
        const product = data.products.find((p) => p.id === ad.productId);
        return (
          <Card key={ad.id} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">{ad.name}</h2>
                <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                  <ChannelTag channel={ad.channel} />
                  {product && <span>For {product.name}</span>}
                </p>
              </div>
              <Badge tone={perTaka >= 1 ? "good" : "bad"}>{perTaka >= 1 ? `${ratio(perTaka)} per ৳1 spent` : "Sales below spend"}</Badge>
            </div>
            <Figures
              items={[
                ["Spent", money(ad.spend)],
                ["Chats", ad.chats],
                ["Orders", ad.orders],
                ["Sales", money(ad.sales)],
              ]}
            />
            {perOrder !== null && <p className="text-sm text-muted">Each order cost {money(perOrder)} in ads.</p>}
          </Card>
        );
      })}

      <Section title="When customers message">
        <p className="mb-4 text-[0.9375rem] text-muted">
          Last 90 days. Busiest from {BLOCKS[busiestTimes[peakDay].indexOf(peak)]} on {DAY_NAMES[peakDay]}.
        </p>
        <table className="w-full table-fixed -mx-0.5 border-separate border-spacing-1 text-[0.6875rem] sm:text-sm">
          <thead>
            <tr>
              <td className="w-9" />
              {BLOCKS.map((b) => (
                <th key={b} scope="col" className="pb-1 font-medium whitespace-nowrap text-muted">
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {busiestTimes.map((row, d) => (
              <tr key={DAYS[d]}>
                <th scope="row" className="text-left font-medium text-muted">
                  {DAYS[d]}
                </th>
                {row.map((count, b) => (
                  <td key={b} title={`${DAYS[d]} from ${BLOCKS[b]}: ${count} messages`} className="relative h-8 rounded-md transition hover:scale-105" style={{ background: `color-mix(in srgb, var(--color-primary) ${Math.round(8 + (count / peak) * 92)}%, var(--color-raised))` }}>
                    <span className="sr-only">{count} messages</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-muted">Each column covers four hours. A stronger colour means more messages.</p>
      </Section>
    </>
  );
}
