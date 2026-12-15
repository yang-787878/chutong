import { riskRules, severityMeta } from '../data/rules.js';

const ORDER = { high: 0, medium: 1, low: 2 };

export function getApplicableRules(project) {
  const storageType = project?.storageType || 'none';
  return riskRules.filter((rule) => {
    if (rule.scope === 'all') return true;
    if (rule.scope === 'shared') return storageType === 'shared';
    if (rule.scope === 'self') return storageType === 'self';
    return false;
  });
}

/**
 * 对项目进行风险体检。
 * 答案含义：yes=已确认/符合；no=否；unsure=不确定。
 * “不确定”按风险项处理，提示团队继续核实。
 */
export function evaluateRisk(project, answers) {
  const applicable = getApplicableRules(project);
  const triggered = [];
  const missing = [];

  for (const rule of applicable) {
    let answer = answers?.[rule.id];
    if (!['yes', 'no', 'unsure'].includes(answer)) {
      missing.push(rule.id);
      answer = 'unsure';
    }

    if (answer === 'no' || answer === 'unsure') {
      triggered.push({
        ...rule,
        answer,
        uncertain: answer === 'unsure'
      });
    }
  }

  triggered.sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);

  const maxPoints = applicable.reduce((sum, rule) => sum + severityMeta[rule.severity].weight, 0);
  const riskPoints = triggered.reduce((sum, rule) => sum + severityMeta[rule.severity].weight, 0);
  const riskScore = maxPoints > 0 ? Math.round((riskPoints / maxPoints) * 100) : 0;

  const counts = {
    high: triggered.filter((item) => item.severity === 'high').length,
    medium: triggered.filter((item) => item.severity === 'medium').length,
    low: triggered.filter((item) => item.severity === 'low').length
  };

  let level = '低';
  if (counts.high > 0) level = '高';
  else if (counts.medium > 0) level = '中';

  const evidence = [];
  for (const item of triggered) {
    if (item.evidence && !evidence.includes(item.evidence)) evidence.push(item.evidence);
  }

  return {
    project,
    applicableCount: applicable.length,
    answeredCount: applicable.length - missing.length,
    missing,
    triggered,
    topActions: triggered.slice(0, 3),
    counts,
    riskPoints,
    maxPoints,
    riskScore,
    level,
    evidence,
    generatedAt: new Date().toISOString()
  };
}

export function severityLabel(severity) {
  return severityMeta[severity]?.label || severity;
}
