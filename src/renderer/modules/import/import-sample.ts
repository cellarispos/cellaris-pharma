/** What an export from typical old pharmacy software looks like; used until the desktop app reads real files. */
export const SAMPLE_FILE_NAME = "old-software-stock.xlsx";
export const SAMPLE_HEADERS = ["Item Name", "Generic", "Mfg", "Packing", "T.P", "Net Rate", "Batch No", "Exp. Date", "Qty", "Rack", "Remarks"] as const;
export const SAMPLE_ROWS: readonly (readonly string[])[] = [
  ["Augmentin 625mg", "Amoxicillin + Clavulanic acid", "GSK", "10x6", "2280", "1905", "AG2455", "06/2027", "120", "A3", ""],
  ["Panadol 500mg", "Paracetamol", "GSK", "20x10", "440", "360", "PN4471", "08/2027", "200", "B1", "fast"],
  ["Arinac Forte", "Ibuprofen + Pseudoephedrine", "Abbott", "10x10", "380", "310", "AF1102", "03/2028", "100", "B2", ""],
  ["Calpol Syrup 120ml", "Paracetamol", "GSK", "btl", "420", "352", "CP0930", "10/2027", "36", "C2", ""],
  ["Augmentin 625mg", "Amoxicillin + Clavulanic acid", "GSK", "10x6", "2280", "1905", "AG2391", "12/2026", "240", "A3", "duplicate brand"],
  ["Brufen 400mg", "Ibuprofen", "Abbott", "10x10", "", "", "BR7720", "09/2027", "60", "B2", "price missing"]
];
