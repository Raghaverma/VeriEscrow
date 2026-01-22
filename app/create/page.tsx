'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { ConversationalInput } from '@/components/campaign/ConversationalInput';
import { ContractPreview } from '@/components/campaign/ContractPreview';
import { MilestoneEditor } from '@/components/campaign/MilestoneEditor';
import { RiskAnalyzer } from '@/components/campaign/RiskAnalyzer';
import { WalletConnection } from '@/components/campaign/WalletConnection';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { parseIntent, generateMilestoneSuggestions, validateMilestoneSum } from '@/lib/parseIntent';
import { analyzeRisk } from '@/lib/riskAnalysis';
import { prepareCreateCampaignParams, calculateTotalValue, ESCROW_ENGINE_ADDRESS, ESCROW_ENGINE_ABI } from '@/lib/contracts/escrowEngine';
import { CampaignDraft, Milestone } from '@/types/campaign';
import { Rocket, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

const DEFAULT_DISPUTE_WINDOW = 259200; // 3 days in seconds

export default function CreateCampaignPage() {
  const { isConnected } = useAccount();
  const { writeContract, data: hash, isPending: isDeploying, error: deployError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  const [description, setDescription] = useState('');
  const [draft, setDraft] = useState<CampaignDraft>({
    description: '',
    totalGoal: '0',
    disputeWindow: DEFAULT_DISPUTE_WINDOW,
    milestones: [],
    riskLevel: 'HIGH',
    warnings: [],
  });
  const [systemResponse, setSystemResponse] = useState('');
  const [hasAcknowledgedRisk, setHasAcknowledgedRisk] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleParse = useCallback(() => {
    setIsProcessing(true);

    setTimeout(() => {
      const parsed = parseIntent(description);

      const suggestions = generateMilestoneSuggestions(
        parsed.totalGoal,
        parsed.detectedMilestoneCount
      );

      const risk = analyzeRisk(
        parsed.detectedMilestoneCount,
        suggestions,
        parsed.totalGoal
      );

      let response = `Detected: ${parsed.detectedMilestoneCount} milestone${
        parsed.detectedMilestoneCount !== 1 ? 's' : ''
      }\n`;
      response += `Total Goal: ${parsed.totalGoal} ETH\n`;
      response += `Risk Classification: ${risk.riskLevel}\n\n`;

      if (risk.warnings.length > 0) {
        response += `Warnings:\n${risk.warnings.map((w) => `- ${w}`).join('\n')}\n\n`;
      }

      if (risk.suggestions.length > 0) {
        response += `Proposed Split:\n`;
        risk.suggestions.forEach((s, idx) => {
          response += `  ${idx + 1}. ${s.description} (${s.amount} ETH)\n`;
        });
      }

      setSystemResponse(response);

      setDraft({
        description,
        totalGoal: parsed.totalGoal,
        disputeWindow: DEFAULT_DISPUTE_WINDOW,
        milestones: suggestions.length > 0 ? suggestions : [],
        riskLevel: risk.riskLevel,
        warnings: risk.warnings,
      });

      setHasAcknowledgedRisk(false);
      setIsProcessing(false);
    }, 500);
  }, [description]);

  const handleMilestonesChange = (milestones: Milestone[]) => {
    const risk = analyzeRisk(milestones.length, milestones, draft.totalGoal);

    setDraft((prev) => ({
      ...prev,
      milestones,
      riskLevel: risk.riskLevel,
      warnings: risk.warnings,
    }));

    setHasAcknowledgedRisk(false);
  };

  const canDeploy = () => {
    if (!isConnected) return false;
    if (draft.milestones.length === 0) return false;
    if (!validateMilestoneSum(draft.milestones, draft.totalGoal)) return false;
    if (draft.riskLevel === 'HIGH' && !hasAcknowledgedRisk) return false;

    const total = parseFloat(draft.totalGoal);
    if (isNaN(total) || total <= 0) return false;

    return true;
  };

  const handleDeploy = async () => {
    if (!canDeploy()) return;

    try {
      const descriptions = draft.milestones.map((m) => m.description || 'Milestone');
      const amounts = draft.milestones.map((m) => m.amount);

      const params = prepareCreateCampaignParams(descriptions, amounts, draft.disputeWindow);
      const totalValue = calculateTotalValue(params.amounts);

      writeContract({
        address: ESCROW_ENGINE_ADDRESS as `0x${string}`,
        abi: ESCROW_ENGINE_ABI,
        functionName: 'createCampaign',
        args: [params.descriptionHashes, params.amounts, params.disputeWindow],
        value: totalValue,
      });
    } catch (error) {
      console.error('Error preparing deployment:', error);
    }
  };

  useEffect(() => {
    if (isConfirmed) {
      setTimeout(() => {
        setDescription('');
        setDraft({
          description: '',
          totalGoal: '0',
          disputeWindow: DEFAULT_DISPUTE_WINDOW,
          milestones: [],
          riskLevel: 'HIGH',
          warnings: [],
        });
        setSystemResponse('');
        setHasAcknowledgedRisk(false);
      }, 3000);
    }
  }, [isConfirmed]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
            CREATE CAMPAIGN
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Describe your project and let the system structure your milestones
          </p>
        </div>
        <WalletConnection />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[600px]">
        <ConversationalInput
          value={description}
          onChange={setDescription}
          onParse={handleParse}
          systemResponse={systemResponse}
          isProcessing={isProcessing}
        />
        <ContractPreview draft={draft} />
      </div>

      {draft.milestones.length > 0 && (
        <div className="space-y-6">
          <MilestoneEditor
            milestones={draft.milestones}
            totalGoal={draft.totalGoal}
            onChange={handleMilestonesChange}
          />

          {draft.warnings.length > 0 && (
            <RiskAnalyzer riskLevel={draft.riskLevel} warnings={draft.warnings} />
          )}

          {draft.riskLevel === 'HIGH' && (
            <Card className="border-amber-400/30">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="acknowledge-risk"
                  checked={hasAcknowledgedRisk}
                  onChange={(e) => setHasAcknowledgedRisk(e.target.checked)}
                  className="w-4 h-4 bg-slate-950 border border-slate-800 text-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
                <label htmlFor="acknowledge-risk" className="text-sm text-slate-300">
                  I acknowledge the high risk classification and understand the implications
                </label>
              </div>
            </Card>
          )}

          <Card>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="text-sm font-medium text-slate-400 uppercase tracking-wide">
                  Ready to Deploy
                </div>
                <div className="text-xs text-slate-500">
                  {!isConnected && 'Connect your wallet to continue'}
                  {isConnected && !validateMilestoneSum(draft.milestones, draft.totalGoal) && 'Milestone amounts must sum to total'}
                  {isConnected && validateMilestoneSum(draft.milestones, draft.totalGoal) && draft.riskLevel === 'HIGH' && !hasAcknowledgedRisk && 'Acknowledge risk to continue'}
                  {canDeploy() && 'All checks passed'}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {isDeploying && (
                  <Badge variant="warning">
                    <Loader2 className="w-3 h-3 mr-1.5 animate-spin" strokeWidth={1.5} />
                    Deploying
                  </Badge>
                )}
                {isConfirming && (
                  <Badge variant="warning">
                    <Loader2 className="w-3 h-3 mr-1.5 animate-spin" strokeWidth={1.5} />
                    Confirming
                  </Badge>
                )}
                {isConfirmed && (
                  <Badge variant="success">
                    <CheckCircle2 className="w-3 h-3 mr-1.5" strokeWidth={1.5} />
                    Deployed
                  </Badge>
                )}
                {deployError && (
                  <Badge variant="danger">
                    <XCircle className="w-3 h-3 mr-1.5" strokeWidth={1.5} />
                    Failed
                  </Badge>
                )}
                <Button
                  onClick={handleDeploy}
                  disabled={!canDeploy() || isDeploying || isConfirming}
                  variant="primary"
                  size="lg"
                >
                  <Rocket className="w-4 h-4 mr-2" strokeWidth={1.5} />
                  DEPLOY TO ESCROW
                </Button>
              </div>
            </div>
            {deployError && (
              <div className="mt-4 pt-4 border-t border-slate-800">
                <p className="text-xs text-rose-600 font-mono">{deployError.message}</p>
              </div>
            )}
            {isConfirmed && hash && (
              <div className="mt-4 pt-4 border-t border-slate-800">
                <p className="text-xs text-emerald-500 font-mono">
                  Transaction Hash: {hash}
                </p>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
