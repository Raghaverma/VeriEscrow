'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { RiskBadge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { RiskLevel } from '@/types/campaign';

export interface RiskAnalyzerProps {
  riskLevel: RiskLevel;
  warnings: string[];
}

export function RiskAnalyzer({ riskLevel, warnings }: RiskAnalyzerProps) {
  if (warnings.length === 0) {
    return null;
  }

  return (
    <Card className="border-amber-400/30">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Risk Classification</CardTitle>
          <RiskBadge level={riskLevel} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {warnings.map((warning, index) => (
            <div key={index} className="flex gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <p className="text-sm text-slate-300 leading-relaxed">{warning}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
