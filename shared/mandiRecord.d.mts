export type NormalizedMandiRecord = {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string | null;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
};

export function normalizeMandiRecord(record: unknown): NormalizedMandiRecord | null;
