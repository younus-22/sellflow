"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { fallbackAnswer, sampleAnswers } from "@/data/test-answers";
import { notify } from "@/lib/data";
import { money, variantName } from "@/lib/orders";
import type { Workspace } from "@/lib/types";
import { Badge, Button, DataGate, DetailSkeleton, Field, PageBody, StockBadge, Switch, Textarea, cn } from "./ui";

interface Turn {
  question: string;
  real: boolean;
  reply: string;
  skus: string[];
  blockedReason?: string;
}

function answer(question: string) {
  const text = question.toLowerCase();
  return sampleAnswers.find((sample) => sample.keywords.some((word) => text.includes(word))) ?? fallbackAnswer;
}

export function TestChatPage() {
  return (
    <PageBody title="Test chat">
      <DataGate what="the test chat" skeleton={<DetailSkeleton />}>
        {(data) => <TestChat data={data} />}
      </DataGate>
    </PageBody>
  );
}

function TestChat({ data }: { data: Workspace }) {
  const [text, setText] = useState("");
  const [real, setReal] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);

  function ask(question: string) {
    const { reply, skus, blockedReason } = answer(question);
    setTurns([{ question, real, reply, skus, blockedReason }, ...turns]);
    setText("");
  }

  return (
    <>
      <p className="max-w-[65ch] text-muted">
        <span className="font-semibold text-waiting">Sample answers.</span> The AI is not connected yet, so this page replies with prepared text.
      </p>

      <form
        className="rounded-xl border border-line bg-surface p-4 lg:p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) ask(text.trim());
        }}
      >
        <Field label="Customer's message">
          {(props) => <Textarea {...props} rows={2} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Switch label="Real customer" checked={real} onChange={setReal} />
          <Button type="submit" variant="primary" disabled={!text.trim()}>
            Get answer
          </Button>
        </div>
        {real && (
          <p className="mt-2 text-sm text-muted">
            Copy the answer back to Messenger yourself. Once the AI is connected, orders from these chats will go to To review.
          </p>
        )}
      </form>

      {turns.length === 0 && (
        <div>
          <h2 className="mb-2 font-semibold">Try a question</h2>
          <div className="flex flex-wrap gap-2">
            {sampleAnswers.map((sample) => (
              <Button key={sample.question} className="h-auto py-2 text-left font-medium whitespace-normal" onClick={() => ask(sample.question)}>
                {sample.question}
              </Button>
            ))}
          </div>
        </div>
      )}

      <ol className="flex flex-col gap-4" aria-live="polite">
        {turns.map((turn, index) => (
          <Answer key={turns.length - index} turn={turn} data={data} />
        ))}
      </ol>
    </>
  );
}

function Answer({ turn, data }: { turn: Turn; data: Workspace }) {
  const [copied, setCopied] = useState(false);
  const used = data.variants.filter((v) => turn.skus.includes(v.sku));

  async function copy() {
    try {
      await navigator.clipboard.writeText(turn.reply);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify("Could not copy. Select the text and copy it yourself.");
    }
  }

  return (
    <li className="grid overflow-hidden rounded-xl border border-line bg-surface md:grid-cols-[1fr_17rem]">
      <div className="flex flex-col gap-3 p-4 lg:p-5">
        <div>
          <p className="mb-1 flex items-center gap-2 text-sm text-muted">
            Customer {turn.real && <Badge tone="brand">Real customer</Badge>}
          </p>
          <p className="wrap-anywhere">{turn.question}</p>
        </div>
        <div>
          <p className="mb-1 text-sm text-muted">Sample answer</p>
          <p className="leading-relaxed font-medium">{turn.reply}</p>
        </div>
        <Button className="self-start" onClick={copy}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Copied" : "Copy answer"}
        </Button>
      </div>
      <div className={cn("border-t border-line p-4 md:border-t-0 md:border-l lg:p-5", turn.blockedReason && "bg-bad-tint/40")}>
        <h3 className="mb-2 font-semibold">{turn.blockedReason ? "Answer blocked" : "Products used"}</h3>
        {turn.blockedReason && <p className="text-[0.9375rem]">{turn.blockedReason} The handover message is shown instead.</p>}
        {!turn.blockedReason && used.length === 0 && <p className="text-[0.9375rem] text-muted">None. This answer uses the shop settings.</p>}
        {used.map((variant) => (
          <div key={variant.id}>
            <p className="font-medium">{variantName(variant, data.products)}</p>
            <p className="mt-1 flex items-center gap-2 tabular-nums">
              {money(variant.price)} <StockBadge stock={variant.stock} />
            </p>
          </div>
        ))}
      </div>
    </li>
  );
}
