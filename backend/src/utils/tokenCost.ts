interface TokenCostInput {
  model: string;
  width: number;
  height: number;
  steps: number;
  count: number;
}

const COST_TABLE: Record<string, Record<string, number>> = {
  openai: {
    '512x512': 10,
    '1024x1024': 15,
    '2048x2048': 20,
  },
  stability: {
    '512x512': 10,
    '1024x1024': 15,
    '2048x2048': 20,
  },
  replicate: {
    '512x512': 10,
    '1024x1024': 15,
    '2048x2048': 20,
  },
   gemini: {
    '512x512': 10,
    '1024x1024': 15,
    '2048x2048': 20,
  },
};

export function calculateTokenCost(input: TokenCostInput): number {
  const { model, width, height, steps, count } = input;
  const sizeKey = `${width}x${height}`;

  const modelCosts = COST_TABLE[model];
  if (!modelCosts) {
    // Unknown model — use first model's costs as fallback
    const firstModel = Object.values(COST_TABLE)[0];
    const baseCost = firstModel[sizeKey] ?? Object.values(firstModel)[0];
    let cost = baseCost;
    if (steps > 50) cost *= 1.5;
    cost *= count;
    return Math.round(cost);
  }

  let baseCost = modelCosts[sizeKey] ?? Object.values(modelCosts)[0];

  if (steps > 50) {
    baseCost *= 1.5;
  }

  baseCost *= count;

  return Math.round(baseCost);
}
