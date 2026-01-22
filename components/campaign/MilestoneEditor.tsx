'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { Milestone } from '@/types/campaign';

export interface MilestoneEditorProps {
  milestones: Milestone[];
  totalGoal: string;
  onChange: (milestones: Milestone[]) => void;
}

export function MilestoneEditor({ milestones, totalGoal, onChange }: MilestoneEditorProps) {
  const handleAdd = () => {
    const currentSum = milestones.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
    const total = parseFloat(totalGoal) || 0;
    const remaining = Math.max(0, total - currentSum);

    onChange([
      ...milestones,
      {
        description: '',
        amount: remaining.toFixed(4),
      },
    ]);
  };

  const handleRemove = (index: number) => {
    if (milestones.length === 1) {
      return;
    }
    onChange(milestones.filter((_, i) => i !== index));
  };

  const handleUpdate = (index: number, field: keyof Milestone, value: string) => {
    const updated = [...milestones];
    updated[index] = { ...updated[index], [field]: value } as Milestone;
    onChange(updated);
  };

  const calculateSum = () => {
    return milestones.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
  };

  const sum = calculateSum();
  const total = parseFloat(totalGoal) || 0;
  const isValidSum = Math.abs(sum - total) < 0.0001;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Milestone Configuration</CardTitle>
          <Button onClick={handleAdd} variant="ghost" size="sm">
            <Plus className="w-4 h-4 mr-1.5" strokeWidth={1.5} />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {milestones.map((milestone, index) => (
            <div key={index} className="border border-slate-800 p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-3">
                  <div className="text-xs text-slate-500 uppercase tracking-wider">
                    Milestone {index + 1}
                  </div>
                  <Input
                    value={milestone.description}
                    onChange={(e) => handleUpdate(index, 'description', e.target.value)}
                    placeholder="Milestone description"
                    className="font-sans"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  />
                  <Input
                    value={milestone.amount}
                    onChange={(e) => handleUpdate(index, 'amount', e.target.value)}
                    placeholder="0.0000"
                    type="text"
                    className="font-mono"
                  />
                </div>
                <Button
                  onClick={() => handleRemove(index)}
                  variant="danger"
                  size="sm"
                  disabled={milestones.length === 1}
                  className="mt-6"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          ))}

          <div className="border-t border-slate-800 pt-4 mt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400 uppercase tracking-wide">Total Allocated</span>
              <span className={`font-mono ${isValidSum ? 'text-emerald-500' : 'text-amber-400'}`}>
                {sum.toFixed(4)} / {total.toFixed(4)} ETH
              </span>
            </div>
            {!isValidSum && (
              <div className="flex items-center gap-2 mt-3 text-xs text-amber-400">
                <AlertCircle className="w-4 h-4" strokeWidth={1.5} />
                <span>Milestone amounts must sum to total goal</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
