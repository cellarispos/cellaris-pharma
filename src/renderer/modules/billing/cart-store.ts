import { create } from "zustand";
import type { PaymentMethod } from "@shared/contracts/sale";
import type { Medicine } from "@shared/contracts/medicine";
import { defaultUnitLevel, type CartLine } from "./cart-math";

const MAX_DISCOUNT = 100;

interface CartState {
  readonly lines: readonly CartLine[];
  readonly customerId: string | null;
  readonly payment: PaymentMethod;
  readonly tendered: number;
  readonly prescriptionRef: string;
  add: (medicine: Medicine) => void;
  setQuantity: (medicineId: string, quantity: number) => void;
  setUnit: (medicineId: string, unitLevel: number) => void;
  setDiscount: (medicineId: string, percent: number) => void;
  remove: (medicineId: string) => void;
  setPayment: (payment: PaymentMethod) => void;
  setTendered: (paisa: number) => void;
  setCustomer: (customerId: string | null) => void;
  setPrescriptionRef: (ref: string) => void;
  clear: () => void;
}

const EMPTY = { lines: [], customerId: null, payment: "cash" as PaymentMethod, tendered: 0, prescriptionRef: "" };

const update = (lines: readonly CartLine[], id: string, patch: Partial<CartLine>) => lines.map((l) => (l.medicineId === id ? { ...l, ...patch } : l));

export const useCart = create<CartState>((set) => ({
  ...EMPTY,
  add: (medicine) => set((s) => {
    const existing = s.lines.find((l) => l.medicineId === medicine.id);
    if (existing) return { lines: update(s.lines, medicine.id, { quantity: existing.quantity + 1 }) };
    return { lines: [...s.lines, { medicineId: medicine.id, unitLevel: defaultUnitLevel(medicine), quantity: 1, discountPercent: 0 }] };
  }),
  setQuantity: (id, quantity) => set((s) => ({ lines: update(s.lines, id, { quantity: Math.max(1, Math.floor(quantity) || 1) }) })),
  setUnit: (id, unitLevel) => set((s) => ({ lines: update(s.lines, id, { unitLevel }) })),
  setDiscount: (id, percent) => set((s) => ({ lines: update(s.lines, id, { discountPercent: Math.min(MAX_DISCOUNT, Math.max(0, percent || 0)) }) })),
  remove: (id) => set((s) => ({ lines: s.lines.filter((l) => l.medicineId !== id) })),
  setPayment: (payment) => set({ payment }),
  setTendered: (tendered) => set({ tendered: Math.max(0, tendered) }),
  setCustomer: (customerId) => set({ customerId }),
  setPrescriptionRef: (prescriptionRef) => set({ prescriptionRef }),
  clear: () => set(EMPTY)
}));
