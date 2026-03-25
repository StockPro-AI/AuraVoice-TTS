import React, { useEffect, useState } from 'react';
import { getCostData, COST_PER_1M_CHARS, BUDGET_LIMIT, CostData } from '../store/costStore';
import { AlertCircle, Activity } from 'lucide-react';

export function CostDashboard() {
  const [data, setData] = useState<CostData>({ chars: 0, requests: 0 });

  useEffect(() => {
    setData(getCostData());
    const handleUpdate = () => setData(getCostData());
    window.addEventListener('cost_updated', handleUpdate);
    return () => window.removeEventListener('cost_updated', handleUpdate);
  }, []);

  const estimatedCost = (data.chars / 1000000) * COST_PER_1M_CHARS;
  const budgetPercentage = (estimatedCost / BUDGET_LIMIT) * 100;
  const isWarning = budgetPercentage >= 80;

  return (
    <div className="glass-panel p-4 rounded-xl flex flex-col gap-2 min-w-[250px]">
      <div className="flex items-center gap-2 mb-2">
        <Activity className="w-4 h-4 text-[#FFD700]" />
        <h3 className="text-sm font-semibold gold-text uppercase tracking-wider">Kostenübersicht</h3>
      </div>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-[var(--text-muted)] text-xs">Zeichen</p>
          <p className="font-mono">{data.chars.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-[var(--text-muted)] text-xs">Anfragen</p>
          <p className="font-mono">{data.requests.toLocaleString()}</p>
        </div>
      </div>
      <div className="mt-2 pt-2 border-t border-[var(--color-glass-border)]">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-[var(--text-muted)] text-xs">Geschätzte Kosten</p>
            <p className="font-mono text-lg">${estimatedCost.toFixed(4)}</p>
          </div>
          {isWarning && (
            <div className="flex items-center gap-1 text-red-400 text-xs bg-red-400/10 px-2 py-1 rounded">
              <AlertCircle className="w-3 h-3" />
              <span>80%+ Budget</span>
            </div>
          )}
        </div>
        <div className="w-full bg-black/50 h-1.5 rounded-full mt-2 overflow-hidden">
          <div
            className={`h-full rounded-full ${isWarning ? 'bg-red-500' : 'bg-[#FFD700]'}`}
            style={{ width: `${Math.min(budgetPercentage, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
