import { ParseResult, Milestone } from '@/types/campaign';

const ETH_PATTERN = /(\d+(?:\.\d+)?)\s*ETH/i;
const MILESTONE_KEYWORDS = [
  'milestone',
  'phase',
  'stage',
  'step',
  'mvp',
  'release',
  'prototype',
  'beta',
  'alpha',
  'launch',
  'deployment',
  'testing',
  'development',
];

export function parseIntent(input: string): ParseResult {
  const sanitizedInput = input.trim();

  if (!sanitizedInput) {
    return {
      totalGoal: '0',
      milestones: [],
      detectedMilestoneCount: 0,
    };
  }

  const totalGoal = extractETHAmount(sanitizedInput);
  const detectedMilestones = detectMilestones(sanitizedInput);

  return {
    totalGoal,
    milestones: detectedMilestones,
    detectedMilestoneCount: detectedMilestones.length,
  };
}

function extractETHAmount(text: string): string {
  const match = text.match(ETH_PATTERN);

  if (match && match[1]) {
    const amount = parseFloat(match[1]);
    if (isNaN(amount) || amount <= 0) {
      return '0';
    }
    return match[1];
  }

  return '0';
}

function detectMilestones(text: string): Milestone[] {
  const lowerText = text.toLowerCase();
  const milestones: Milestone[] = [];

  // Check for explicit milestone mentions
  let milestoneCount = 0;
  for (const keyword of MILESTONE_KEYWORDS) {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    const matches = text.match(regex);
    if (matches) {
      milestoneCount += matches.length;
    }
  }

  // Check for numbered lists or bullet points
  const numberedPattern = /^\s*\d+[\.)]\s+(.+)$/gm;
  const bulletPattern = /^\s*[-*•]\s+(.+)$/gm;

  const numberedMatches = text.match(numberedPattern);
  const bulletMatches = text.match(bulletPattern);

  if (numberedMatches && numberedMatches.length > 1) {
    milestoneCount = Math.max(milestoneCount, numberedMatches.length);
  }

  if (bulletMatches && bulletMatches.length > 1) {
    milestoneCount = Math.max(milestoneCount, bulletMatches.length);
  }

  // If no milestones detected, treat as single milestone
  if (milestoneCount === 0) {
    milestoneCount = 1;
  }

  return milestones;
}

export function generateMilestoneSuggestions(
  totalGoal: string,
  detectedCount: number
): Milestone[] {
  const total = parseFloat(totalGoal);

  if (isNaN(total) || total <= 0) {
    return [];
  }

  // For single milestone detection, suggest a 2-milestone split
  if (detectedCount === 1) {
    return [
      {
        description: 'MVP / Initial Development',
        amount: (total * 0.2).toFixed(4),
      },
      {
        description: 'Stable Release / Completion',
        amount: (total * 0.8).toFixed(4),
      },
    ];
  }

  // For multiple milestones, distribute evenly
  const amountPerMilestone = total / detectedCount;
  const suggestions: Milestone[] = [];

  for (let i = 0; i < detectedCount; i++) {
    suggestions.push({
      description: `Milestone ${i + 1}`,
      amount: amountPerMilestone.toFixed(4),
    });
  }

  return suggestions;
}

export function validateMilestoneSum(milestones: Milestone[], expectedTotal: string): boolean {
  const total = parseFloat(expectedTotal);

  if (isNaN(total) || total <= 0) {
    return false;
  }

  const sum = milestones.reduce((acc, m) => {
    const amount = parseFloat(m.amount);
    return acc + (isNaN(amount) ? 0 : amount);
  }, 0);

  // Allow for small floating point errors (0.0001 ETH tolerance)
  return Math.abs(sum - total) < 0.0001;
}
