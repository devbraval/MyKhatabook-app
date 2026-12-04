import { useMemo } from 'react';
import { ReportFilterSpec, ReportScope } from '@/types/khatabook';

const VALID_SCOPES: ReportScope[] = [
  'all',
  'all_customers',
  'customer',
  'all_suppliers',
  'supplier',
  'site',
];

export const REPORT_SLICE_COLORS = [
  '#2563EB',
  '#16A34A',
  '#EA580C',
  '#7C3AED',
  '#0891B2',
  '#DB2777',
  '#D97706',
];

export function useReportFilterFromParams(params: {
  scope?: string;
  partyId?: string;
  siteId?: string;
}): ReportFilterSpec {
  const resolvedScope: ReportScope = VALID_SCOPES.includes(
    params.scope as ReportScope
  )
    ? (params.scope as ReportScope)
    : 'all';

  return useMemo(
    () => ({
      scope: resolvedScope,
      partyId: params.partyId || undefined,
      siteId: params.siteId || undefined,
    }),
    [resolvedScope, params.partyId, params.siteId]
  );
}
