import { RiskAnalysisResult, RiskLevel, Milestone } from '@/types/campaign';

export function analyzeRisk(
  milestoneCount: number,
  milestones: Milestone[],
  totalGoal: string
): RiskAnalysisResult {
  const warnings: string[] = [];
  let riskLevel: RiskLevel = 'LOW';
  const suggestions: Milestone[] = [];

  const total = parseFloat(totalGoal);

  if (isNaN(total) || total <= 0) {
    return {
      riskLevel: 'HIGH',
      warnings: ['Invalid total goal amount.'],
      suggestions: [],
    };
  }

  // Single milestone = HIGH RISK
  if (milestoneCount === 1) {
    riskLevel = 'HIGH';
    warnings.push('Single-milestone campaigns show 60% lower completion trust.');
    warnings.push('Consider splitting into multiple verifiable stages.');

    // Suggest a split
    suggestions.push(
      {
        description: 'MVP / Initial Development',
        amount: (total * 0.2).toFixed(4),
      },
      {
        description: 'Stable Release / Completion',
        amount: (total * 0.8).toFixed(4),
      }
    );
  }

  // Less than 2 milestones = HIGH RISK
  if (milestoneCount > 0 && milestoneCount < 2) {
    riskLevel = 'HIGH';
    if (!warnings.includes('Single-milestone campaigns show 60% lower completion trust.')) {
      warnings.push('Campaigns with fewer than 2 milestones have higher default rates.');
    }
  }

  // Check amount distribution if milestones are defined
  if (milestones.length > 0) {
    const amounts = milestones.map(m => parseFloat(m.amount)).filter(a => !isNaN(a));

    if (amounts.length > 0) {
      const maxAmount = Math.max(...amounts);
      const sum = amounts.reduce((acc, val) => acc + val, 0);

      // If any milestone is more than 70% of total, it's MEDIUM risk
      if (sum > 0 && (maxAmount / sum) > 0.7) {
        riskLevel = riskLevel === 'HIGH' ? 'HIGH' : 'MEDIUM';
        warnings.push('Large concentration of funds in single milestone detected.');
        warnings.push('Consider more balanced distribution across milestones.');
      }
    }
  }

  // Good distribution = LOW RISK
  if (milestoneCount >= 3 && riskLevel !== 'HIGH') {
    riskLevel = 'LOW';
  }

  return {
    riskLevel,
    warnings,
    suggestions,
  };
}
