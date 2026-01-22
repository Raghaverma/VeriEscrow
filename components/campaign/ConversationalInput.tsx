'use client';

import React, { useState, useEffect } from 'react';
import { Textarea } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { MessageSquare, Zap } from 'lucide-react';

export interface ConversationalInputProps {
  value: string;
  onChange: (value: string) => void;
  onParse: () => void;
  systemResponse?: string;
  isProcessing?: boolean;
}

export function ConversationalInput({
  value,
  onChange,
  onParse,
  systemResponse,
  isProcessing,
}: ConversationalInputProps) {
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    if (value.trim().length > 0) {
      setHasInteracted(true);
    }
  }, [value]);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-emerald-500" strokeWidth={1.5} />
          <CardTitle>Campaign Description</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-4">
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Describe your campaign in natural language. Example: I need 5 ETH to build a decentralized file storage CLI with encrypted chunks and peer-to-peer sync."
          className="flex-1 min-h-[200px] font-sans"
          style={{ fontFamily: 'Inter, sans-serif' }}
        />

        <div className="flex justify-between items-center">
          <div className="text-xs text-slate-500 uppercase tracking-wider">
            {value.length} characters
          </div>
          <Button
            onClick={onParse}
            disabled={!value.trim() || isProcessing}
            variant="primary"
            size="md"
          >
            <Zap className="w-4 h-4 mr-2" strokeWidth={1.5} />
            {isProcessing ? 'Processing...' : 'Parse Intent'}
          </Button>
        </div>

        {systemResponse && hasInteracted && (
          <div className="border-t border-slate-800 pt-4 mt-2">
            <div className="text-xs text-slate-400 uppercase tracking-wider mb-2">
              System Analysis
            </div>
            <div className="bg-slate-900 border border-slate-800 p-4">
              <pre className="text-sm text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                {systemResponse}
              </pre>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
