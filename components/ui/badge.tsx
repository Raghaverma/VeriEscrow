import React from 'react';
import { RiskLevel } from '@/types/campaign';

export interface BadgeProps {
  variant: 'success' | 'warning' | 'danger' | 'neutral';
  children: React.ReactNode;
}

export function Badge({ variant, children }: BadgeProps) {
  const variantStyles = {
    success: 'text-emerald-500 border-emerald-500/50 bg-emerald-500/10',
    warning: 'text-amber-400 border-amber-400/50 bg-amber-400/10',
    danger: 'text-rose-600 border-rose-600/50 bg-rose-600/10',
    neutral: 'text-slate-400 border-slate-700 bg-slate-800/50',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium uppercase tracking-wider border ${variantStyles[variant]}`}
    >
      {children}
    </span>
  );
}

export interface RiskBadgeProps {
  level: RiskLevel;
}

export function RiskBadge({ level }: RiskBadgeProps) {
  const variantMap: Record<RiskLevel, 'success' | 'warning' | 'danger'> = {
    LOW: 'success',
    MEDIUM: 'warning',
    HIGH: 'danger',
  };

  return <Badge variant={variantMap[level]}>{level} RISK</Badge>;
}
