import type { Role, Viewer } from '../api/types';

export const ROLE_LABEL: Record<Role, string> = {
  consultant: '招商顾问',
  supervisor: '招商主管',
  center_owner: '会所负责人',
};

export const ROLE_VIEWER: Record<Role, Viewer> = {
  consultant: { role: 'consultant', userId: 'u-linlan', name: '林岚' },
  supervisor: { role: 'supervisor', userId: 'u-zhoumu', name: '周慕' },
  center_owner: { role: 'center_owner', userId: 'u-suchen', name: '苏辰' },
};

export const ROLE_ORDER: Role[] = ['consultant', 'supervisor', 'center_owner'];

export function viewerForRole(role: Role): Viewer {
  return ROLE_VIEWER[role];
}

/** 作废仅主管与会所负责人可见；顾问在任何状态下都不可见。 */
export function canVoidContract(role: Role): boolean {
  return role === 'supervisor' || role === 'center_owner';
}

export const VOIDABLE_STATUSES = ['draft', 'signing', 'signed'] as const;
