import { RequirementItem, TraceabilityLink } from '../types/qa';

export interface RtmMetrics {
  totalRequirements: number;
  coveredRequirements: number;
  uncoveredRequirements: RequirementItem[];
  coveragePercent: number;
  totalLinks: number;
  passCount: number;
  failCount: number;
  blockedCount: number;
  notRunCount: number;
  passRatePercent: number;
  defectCount: number;
}

export function computeRtmMetrics(
  requirements: RequirementItem[],
  links: TraceabilityLink[]
): RtmMetrics {
  const totalRequirements = requirements.length;
  const coveredReqIds = new Set(links.map((l) => l.reqId));
  const uncoveredRequirements = requirements.filter((r) => !coveredReqIds.has(r.reqId));
  const coveredRequirements = totalRequirements - uncoveredRequirements.length;
  const coveragePercent =
    totalRequirements === 0 ? 0 : Math.round((coveredRequirements / totalRequirements) * 100);

  let passCount = 0;
  let failCount = 0;
  let blockedCount = 0;
  let notRunCount = 0;
  const defects = new Set<string>();

  links.forEach((link) => {
    if (link.status === 'Pass') passCount++;
    else if (link.status === 'Fail') failCount++;
    else if (link.status === 'Blocked') blockedCount++;
    else notRunCount++;

    if (link.defectId.trim()) {
      defects.add(link.defectId.trim());
    }
  });

  const executed = passCount + failCount + blockedCount;
  const passRatePercent = executed === 0 ? 0 : Math.round((passCount / executed) * 100);

  return {
    totalRequirements,
    coveredRequirements,
    uncoveredRequirements,
    coveragePercent,
    totalLinks: links.length,
    passCount,
    failCount,
    blockedCount,
    notRunCount,
    passRatePercent,
    defectCount: defects.size,
  };
}
