"use client";

import { useState } from "react";
import { compareInventory, readInventory } from "@/lib/csv";
import type { InventoryRow, RowError } from "@/lib/csv";
import { importInventory } from "@/lib/data";
import { money } from "@/lib/orders";
import type { Variant } from "@/lib/types";
import { Button, Section, StockBadge, buttonClass, cn } from "./ui";

const STEPS = ["Choose file", "Check preview", "Confirm"];

export function ImportInventory({ variants, onDone }: { variants: Variant[]; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [errors, setErrors] = useState<RowError[]>([]);
  const counts = compareInventory(rows, variants);

  async function choose(file: File | undefined) {
    if (!file) return;
    const result = readInventory(await file.text());
    setFileName(file.name);
    setRows(result.rows);
    setErrors(result.errors);
    setStep(1);
  }

  return (
    <>
      <ol className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
        {STEPS.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined} className={cn(index === step ? "font-semibold text-accent" : "text-muted")}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <Section title="Choose your inventory file">
          <p className="max-w-[65ch] text-muted">
            Use a CSV file with one row for each size and colour. Nothing changes until you confirm in step 3.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className={cn(buttonClass("primary"), "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent")}>
              Choose CSV file
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
            </label>
            <a href={`${process.env.NEXT_PUBLIC_BASE_PATH}/sample-inventory.csv`} download className={buttonClass()}>
              Download a sample file
            </a>
            <Button variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          </div>
        </Section>
      )}

      {step === 1 && errors.length > 0 && (
        <Section title={`${errors.length} ${errors.length === 1 ? "problem" : "problems"} in ${fileName}`}>
          <p className="text-muted">Nothing was imported. Fix these rows in the file, then choose it again.</p>
          <ul className="mt-3 divide-y divide-line">
            {errors.map((error, index) => (
              <li key={index} className="flex gap-4 py-2.5">
                <span className="w-16 shrink-0 font-semibold text-bad tabular-nums">Row {error.row}</span>
                <span className="min-w-0 wrap-anywhere">{error.message}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-end gap-3">
            <Button onClick={onDone}>Cancel</Button>
            <Button variant="primary" onClick={() => setStep(0)}>
              Choose again
            </Button>
          </div>
        </Section>
      )}

      {step === 1 && errors.length === 0 && (
        <Section title={`${rows.length} rows ready in ${fileName}`}>
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.sku} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-medium">{[row.productName, row.color, row.size].filter(Boolean).join(", ")}</p>
                  <p className="text-sm text-muted">{row.sku}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                  <span className="font-semibold tabular-nums">{money(row.price)}</span>
                  <StockBadge stock={row.stock} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-end gap-3">
            <Button onClick={() => setStep(0)}>Choose another file</Button>
            <Button variant="primary" onClick={() => setStep(2)}>
              Continue
            </Button>
          </div>
        </Section>
      )}

      {step === 2 && (
        <Section title="Import these changes?">
          <ul className="flex flex-col gap-1.5">
            <li>New sizes and colours: {counts.added}</li>
            <li>Updated: {counts.updated}</li>
            {counts.deactivated > 0 && (
              <li className="font-medium text-waiting">
                Missing from the file, will be turned off: {counts.deactivated}. Past orders keep them.
              </li>
            )}
          </ul>
          <div className="mt-5 flex justify-end gap-3">
            <Button onClick={() => setStep(1)}>Back</Button>
            <Button
              variant="primary"
              onClick={async () => {
                await importInventory(rows);
                onDone();
              }}
            >
              Import products
            </Button>
          </div>
        </Section>
      )}
    </>
  );
}
