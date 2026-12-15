// 简化收益测算（演示版）
// 注意：未考虑融资、税收、衰减、限电、交易规则、需量电费等复杂因素，
// 结果仅用于产品原型演示和初步沟通，不构成投资建议。

export function annuityFactor(rate, years) {
  if (!Number.isFinite(rate) || years <= 0) return 0;
  if (Math.abs(rate) < 1e-9) return years;
  return (1 - Math.pow(1 + rate, -years)) / rate;
}

export function calculateIRR(initial, annualCashFlow, years) {
  if (!(initial > 0) || !(annualCashFlow > 0) || !(years > 0)) return null;
  const npvAt = (rate) => -initial + annualCashFlow * annuityFactor(rate, years);
  if (npvAt(0) <= 0) return null;

  let low = 0;
  let high = 1;
  if (npvAt(high) > 0) high = 10;
  if (npvAt(high) > 0) return null;

  for (let i = 0; i < 100; i += 1) {
    const mid = (low + high) / 2;
    if (npvAt(mid) > 0) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function numberOrZero(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function calculateScenario(input, storageType) {
  const pvCapacity = numberOrZero(input.pvCapacity);
  const pvHours = numberOrZero(input.pvHours);
  const selfRatio = Math.min(1, Math.max(0, numberOrZero(input.selfRatio)));
  const retailPrice = numberOrZero(input.retailPrice);
  const exportPrice = numberOrZero(input.exportPrice);
  const pvCapexPerW = numberOrZero(input.pvCapexPerW);
  const pvOmRate = numberOrZero(input.pvOmRate);
  const life = Math.max(1, numberOrZero(input.life));
  const discountRate = numberOrZero(input.discountRate);
  const storageCapacity = numberOrZero(input.storageCapacity);
  const storageCapexPerKwh = numberOrZero(input.storageCapexPerKwh);
  const storageOmRate = numberOrZero(input.storageOmRate);
  const cycles = numberOrZero(input.cycles);
  const efficiency = Math.min(1, Math.max(0, numberOrZero(input.efficiency)));
  const sharedFee = numberOrZero(input.sharedFee);

  const pvGeneration = pvCapacity * pvHours;
  const selfUse = pvGeneration * selfRatio;
  const exportKwh = pvGeneration - selfUse;
  const savings = selfUse * retailPrice;
  const exportRevenue = exportKwh * exportPrice;
  const pvCapex = pvCapacity * pvCapexPerW * 1000;
  const pvOm = pvCapex * pvOmRate;
  const storageCapex = storageCapacity * storageCapexPerKwh;
  const throughput = storageCapacity * cycles * efficiency;
  const spread = retailPrice - exportPrice;

  let storageNet = 0;
  if (storageType === 'self') {
    storageNet = throughput * spread - storageCapex * storageOmRate;
  } else if (storageType === 'shared') {
    storageNet = throughput * (spread - sharedFee);
  }

  const initialInvestment = pvCapex + (storageType === 'self' ? storageCapex : 0);
  const annualCashFlow = savings + exportRevenue + storageNet - pvOm;
  const npv = -initialInvestment + annualCashFlow * annuityFactor(discountRate, life);
  const payback = annualCashFlow > 0 ? initialInvestment / annualCashFlow : null;
  const irr = calculateIRR(initialInvestment, annualCashFlow, life);

  return {
    storageType,
    pvGeneration,
    selfUse,
    exportKwh,
    savings,
    exportRevenue,
    pvCapex,
    pvOm,
    storageCapex,
    throughput,
    spread,
    storageNet,
    initialInvestment,
    annualCashFlow,
    selfRatio,
    npv,
    payback,
    irr,
    life,
    discountRate
  };
}

export function calculateAllScenarios(input) {
  return {
    none: calculateScenario(input, 'none'),
    self: calculateScenario(input, 'self'),
    shared: calculateScenario(input, 'shared')
  };
}

export function bestScenario(scenarios) {
  return ['none', 'self', 'shared'].reduce((best, key) => {
    if (!best || scenarios[key].npv > scenarios[best].npv) return key;
    return best;
  }, null);
}
