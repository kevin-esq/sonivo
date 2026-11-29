import { apiRequest } from './http'

export type MemberListItem = {
  userId: string
  displayName: string
  role: string
  musicalRole?: string | null
  createdAt: string
  lastSeenAt?: string | null
  email?: string | null
  /** Custom permission profile assigned instead of the base preset (ADR-0082). */
  groupRoleId?: string | null
  /** Optional free-text note about the person, shown on the member profile. */
  description?: string | null
  /** Whether this member can access this Group; other Groups are unaffected. */
  accessEnabled?: boolean
}

export async function listMembers(groupId: string): Promise<MemberListItem[]> {
  const payload = await apiRequest<{ items: MemberListItem[] }>(`/api/v1/groups/${groupId}/members`)
  return payload.items
}

export async function removeMember(groupId: string, userId: string): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/members/${userId}`, { method: 'DELETE' })
}

export async function setMemberAccessEnabled(
  groupId: string,
  userId: string,
  enabled: boolean,
): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/members/${userId}/access`, {
    method: 'PUT',
    body: { enabled },
  })
}

export async function changeMemberRole(
  groupId: string,
  userId: string,
  role: 'Owner' | 'Manager' | 'Member' | 'Viewer',
): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/members/${userId}/role`, {
    method: 'POST',
    body: { role },
  })
}

/** ADR-0051: Owner or Manager sets a member's descriptive musical role (null clears it). */
export async function setMemberMusicalRole(
  groupId: string,
  userId: string,
  musicalRole: string | null,
): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/members/${userId}/musical-role`, {
    method: 'PUT',
    body: { musicalRole },
  })
}

/** Owner or Manager sets the member's free-text profile description (null clears it). */
export async function setMemberDescription(
  groupId: string,
  userId: string,
  description: string | null,
): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/members/${userId}/description`, {
    method: 'PUT',
    body: { description },
  })
}

export async function leaveGroup(groupId: string): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/leave`, { method: 'POST' })
}

export type OutstandingInvitation = {
  id: string
  createdAt: string
  expiresAt: string
}

export async function listInvitations(groupId: string): Promise<OutstandingInvitation[]> {
  const payload = await apiRequest<{ items: OutstandingInvitation[] }>(
    `/api/v1/groups/${groupId}/invitations`,
  )
  return payload.items
}

export async function revokeInvitation(groupId: string, invitationId: string): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/invitations/${invitationId}`, { method: 'DELETE' })
}

export type InvitationCreated = {
  id: string
  token: string
  expiresAt: string
  emailed: boolean
}

export type InvitationAccepted = {
  groupId: string
  role: string
}

export async function createInvitation(
  groupId: string,
  email?: string,
): Promise<InvitationCreated> {
  const trimmed = email?.trim()
  return apiRequest<InvitationCreated>(`/api/v1/groups/${groupId}/invitations`, {
    method: 'POST',
    body: trimmed ? { email: trimmed } : {},
  })
}

export async function acceptInvitation(token: string): Promise<InvitationAccepted> {
  return apiRequest<InvitationAccepted>(
    `/api/v1/invitations/${encodeURIComponent(token)}/accept`,
    { method: 'POST' },
  )
}
