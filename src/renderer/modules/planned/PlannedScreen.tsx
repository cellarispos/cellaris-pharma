import React from "react";
import { navEntry, type ScreenKey } from "../../app/shell/nav-config";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";

/** Screens designed but not built yet in this phase: shows what each will do, from the feature plan. */
const PLAN: Partial<Record<ScreenKey, { summary: string; features: readonly string[] }>> = {
  returns: { summary: "Take back from customers and send back to distributors.", features: ["Find the bill by number, scan or customer", "Return to the same batch; refund cash or reduce baki", "Distributor return note from the Expiry screen", "Credit note posts to the supplier ledger"] },
  adjust: { summary: "Count a rack and fix the difference with a reason.", features: ["Count by rack, shelf vs system", "Reasons: damaged, expired, lost, found", "Owner approval above a set value", "Every change goes to the batch movement log"] },
  reorder: { summary: "What to buy, from whom, based on sales and stock.", features: ["Days of cover from the last 30 days of sales", "Cheapest distributor per medicine", "One order per distributor, sent on WhatsApp"] },
  suppliers: { summary: "What you owe each distributor, and when.", features: ["Ledger: bills, payments, return credits", "Due dates from credit terms", "Rate compare across distributors", "Print statement"] },
  customers: { summary: "Customer baki (credit) with reminders.", features: ["Balance and oldest unpaid bill", "Receive payment, partial or full", "WhatsApp reminder text", "Credit limit warnings at the counter"] },
  reports: { summary: "Sales, profit, stock and money in one place.", features: ["Daily and monthly sales, by salesman", "Profit by medicine and company", "Stock value at cost and printed price", "Export as XLSX"] },
  records: { summary: "Prescription and controlled-medicine records.", features: ["Rx register with doctor and slip number", "Controlled medicines register (Form-style)", "Drug licence and renewal reminders"] },
  import: { summary: "Bring medicines and opening stock in from Excel or old software.", features: ["Column matching with preview", "Duplicate brand and salt detection", "Opening stock by batch and expiry"] },
  settings: { summary: "Store profile, staff, printing and backup.", features: ["Store name, licence no., receipt footer", "Staff with PINs and roles", "Thermal printer and label printer", "Daily backup to USB or cloud"] }
};

export const PlannedScreen: React.FC<{ readonly screen: ScreenKey }> = ({ screen }) => {
  const entry = navEntry(screen);
  const plan = PLAN[screen];
  return (
    <div className="screen">
      <PageHeader title={entry.label} summary={plan?.summary} actions={<Badge tone={entry.phase === "MVP" ? "info" : "neutral"}>{entry.phase === "MVP" ? "MVP · next sprint" : entry.phase}</Badge>} />
      <Card title="Planned for this screen" subtitle="The design is final; the screen is built in the next step.">
        <div className="list">
          {(plan?.features ?? []).map((f) => (
            <div key={f} className="list-row"><span className="initials"><Icon name="check" size={16} /></span><span className="grow">{f}</span></div>
          ))}
        </div>
      </Card>
    </div>
  );
};
