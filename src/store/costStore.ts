export const COST_PER_1M_CHARS = 15.00; // $15 per 1M characters
export const BUDGET_LIMIT = 5.00; // $5 budget

export interface CostData {
  chars: number;
  requests: number;
}

export function getCostData(): CostData {
  try {
    const data = localStorage.getItem('tts_cost_data');
    if (data) return JSON.parse(data);
  } catch (e) {
    console.error("Failed to parse cost data", e);
  }
  return { chars: 0, requests: 0 };
}

export function addCostData(chars: number): CostData {
  const data = getCostData();
  data.chars += chars;
  data.requests += 1;
  localStorage.setItem('tts_cost_data', JSON.stringify(data));
  window.dispatchEvent(new Event('cost_updated'));
  return data;
}
