'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { FileCode2 } from 'lucide-react';
import { CampaignDraft } from '@/types/campaign';

export interface ContractPreviewProps {
  draft: CampaignDraft;
}

export function ContractPreview({ draft }: ContractPreviewProps) {
  const contractStructure = {
    totalGoal: `${draft.totalGoal} ETH`,
    disputeWindow: `${draft.disputeWindow}s (${Math.floor(draft.disputeWindow / 86400)}d)`,
    milestones: draft.milestones.map((m, idx) => ({
      id: idx,
      description: m.description || `Milestone ${idx + 1}`,
      amount: `${m.amount} ETH`,
    })),
  };

  const jsonString = JSON.stringify(contractStructure, null, 2);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileCode2 className="w-4 h-4 text-emerald-500" strokeWidth={1.5} />
          <CardTitle>Contract Preview</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="bg-slate-900 border border-slate-800 h-full overflow-auto">
          <pre className="p-4 text-sm text-emerald-400 font-mono leading-relaxed">
            {jsonString}
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
