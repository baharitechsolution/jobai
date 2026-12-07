import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  highlight?: boolean;
}

export function StatCard({ 
  title, 
  value, 
  icon, 
  trend, 
  trendValue,
  highlight = false,
}: StatCardProps) {
  return (
    <div className={`bg-white dark:bg-slate-950 p-3 sm:p-4 rounded-xl border ${highlight ? 'border-blue-500 dark:border-blue-500 ring-1 ring-blue-500/20' : 'border-slate-200 dark:border-slate-800'} flex items-start sm:items-center justify-between gap-2 shadow-sm hover:shadow-md transition-shadow min-w-0 overflow-hidden`}>
      <div className="flex flex-col gap-1 min-w-0 flex-1">
        <h3 className={`text-[10px] sm:text-[11px] font-semibold ${highlight ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500'} uppercase tracking-wider leading-tight`}>{title}</h3>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 mt-0.5">
          <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-none">{value}</div>
          
          {trend === 'up' && (
            <span className="inline-flex items-center text-[10px] sm:text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded-md max-w-full">
              <TrendingUp size={11} className="mr-0.5 shrink-0" />
              <span className="truncate">{trendValue}</span>
            </span>
          )}
          {trend === 'down' && (
            <span className="inline-flex items-center text-[10px] sm:text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-1.5 py-0.5 rounded-md max-w-full">
              <TrendingDown size={11} className="mr-0.5 shrink-0" />
              <span className="truncate">{trendValue}</span>
            </span>
          )}
          {trend === 'neutral' && (
            <span className="inline-flex items-center text-[10px] sm:text-[11px] font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md max-w-full">
              <Minus size={11} className="mr-0.5 shrink-0" />
              <span className="truncate">{trendValue}</span>
            </span>
          )}
        </div>
      </div>
      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg ${highlight ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 border-blue-100 dark:border-blue-800/50' : 'bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400 border-slate-100 dark:border-slate-800'} border flex items-center justify-center shrink-0`}>
        {icon}
      </div>
    </div>
  );
}
