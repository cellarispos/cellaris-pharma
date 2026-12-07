import React, { useState } from "react";
import { formatMoney, rupees, type Paisa } from "@shared/core/money";
import type { PaymentInput } from "@shared/contracts/ledger";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Field } from "../ui/Field";
import { Segmented } from "../ui/Segmented";
import { friendlyError } from "../../services/api";

type Method = PaymentInput["method"];
const METHODS: ReadonlyArray<{ value: Method; label: string }> = [
  { value: "cash", label: "Cash" }, { value: "bank", label: "Bank" }, { value: "cheque", label: "Cheque" }, { value: "easypaisa", label: "Easypaisa" }, { value: "jazzcash", label: "JazzCash" }
];

interface PaymentDialogProps {
  readonly title: string;
  readonly partyId: string;
  readonly balance: Paisa;
  readonly suggested: Paisa;
  readonly confirmLabel: string;
  readonly onSubmit: (input: PaymentInput) => Promise<unknown>;
  readonly onClose: () => void;
}

export const PaymentDialog: React.FC<PaymentDialogProps> = ({ title, partyId, balance, suggested, confirmLabel, onSubmit, onClose }) => {
  const [amount, setAmount] = useState(suggested ? String(suggested / 100) : "");
  const [method, setMethod] = useState<Method>("cash");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const paisa = rupees(Number(amount) || 0);

  const save = async () => {
    if (paisa <= 0) { setError("Enter an amount."); return; }
    if (paisa > balance) { setError(`That is more than the balance of ${formatMoney(balance)}.`); return; }
    setIsSaving(true);
    try { await onSubmit({ partyId, amount: paisa, method, note: note.trim() }); }
    catch (e) { setError(friendlyError(e)); setIsSaving(false); }
  };

  return (
    <Dialog title={title} subtitle={`Balance ${formatMoney(balance)}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={isSaving}>{isSaving ? "Saving…" : confirmLabel}</Button></>}>
      <Field label="Amount (Rs)" error={error} hint={paisa > 0 && paisa <= balance ? `Balance after: ${formatMoney(balance - paisa)}` : undefined}>
        {(id, note) => <input id={id} aria-describedby={note} className="input input-lg num" inputMode="decimal" value={amount} onChange={(e) => { setError(null); setAmount(e.target.value.replace(/[^\d.]/g, "")); }} />}
      </Field>
      <Segmented label="Paid by" value={method} onChange={setMethod} options={METHODS} />
      <Field label="Note (optional)">{(id) => <input id={id} className="input" value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder={method === "cheque" ? "Cheque number" : "Reference"} />}</Field>
    </Dialog>
  );
};
