export const COST_PER_1M_CHARS = 15.00; // $15 per 1M characters
export const BUDGET_LIMIT = 5.00; // $5 budget

export interface CostData {
  chars: number;
  requests: number;
  estimatedCost: number;
}

export async function fetchCostData(): Promise<CostData> {
  try {
    const res = await fetch('/api/costs');
    if (!res.ok) throw new Error('Failed to fetch costs');
    return await res.json();
  } catch (e) {
    console.error("Failed to fetch cost data", e);
    return { chars: 0, requests: 0, estimatedCost: 0 };
  }
}
