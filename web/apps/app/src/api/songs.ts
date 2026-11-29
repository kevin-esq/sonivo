import { ApiError, apiRequest, apiUpload } from './http'
import type { ResourceSummary } from './resources'

export type SongOriginKind = 'original' | 'cover' | 'other'

export type SongListItem = {
  id: string
  title: string
  attribution: string | null
  genre: string | null
  album: string | null
  releaseYear: number | null
  hasCoverImage: boolean
  originKind: SongOriginKind
  version: number
  createdAt: string
  updatedAt: string
  tags: string[]
  isFavorite: boolean
}

export type SongDetail = SongListItem & {
  rightsNotes: string | null
  arrangementCount: number
}

export function songCoverImageUrl(groupId: string, songId: string, version?: number): string {
  const path = `/api/v1/groups/${encodeURIComponent(groupId)}/songs/${encodeURIComponent(songId)}/cover`
  return version == null ? path : `${path}?v=${version}`
}

export function uploadSongCoverImage(groupId: string, songId: string, file: File, expectedVersion: number): Promise<SongDetail> {
  return apiUpload<SongDetail>(`${songCoverImageUrl(groupId, songId)}?expectedVersion=${expectedVersion}`, file)
}

export function removeSongCoverImage(groupId: string, songId: string, expectedVersion: number): Promise<SongDetail> {
  return apiRequest<SongDetail>(songCoverImageUrl(groupId, songId), {
    method: 'DELETE',
    body: { expectedVersion },
  })
}

export type SongCatalogPage = {
  items: Array<SongListItem & { arrangementCount: number }>
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  availableTags: string[]
}

export async function searchSongs(
  groupId: string,
  input: { query: string; tag: string; favoritesOnly: boolean; sort: string; sortDirection: 'asc' | 'desc'; page: number; pageSize: number },
): Promise<SongCatalogPage> {
  const params = new URLSearchParams({
    q: input.query,
    tag: input.tag,
    favoritesOnly: String(input.favoritesOnly),
    sort: input.sort,
    sortDirection: input.sortDirection,
    page: String(input.page),
    pageSize: String(input.pageSize),
  })
  return apiRequest<SongCatalogPage>(`/api/v1/groups/${encodeURIComponent(groupId)}/songs?${params}`)
}

export async function setSongFavorite(groupId: string, songId: string, favorite: boolean): Promise<void> {
  await apiRequest<void>(
    `/api/v1/groups/${encodeURIComponent(groupId)}/songs/${encodeURIComponent(songId)}/favorite`,
    { method: favorite ? 'PUT' : 'DELETE' },
  )
}

export type ArrangementListItem = {
  id: string
  songId: string
  label: string
  defaultKey: string | null
  defaultBpm: number | null
  version: number
  createdAt: string
  updatedAt: string
  isDefault: boolean
}

export async function setDefaultArrangement(
  groupId: string, songId: string, arrangementId: string, expectedVersion: number,
): Promise<SongDetail> {
  return apiRequest<SongDetail>(`/api/v1/groups/${encodeURIComponent(groupId)}/songs/${encodeURIComponent(songId)}/default-arrangement`, {
    method: 'PUT',
    body: { arrangementId, expectedVersion },
  })
}

export type ArrangementDetail = ArrangementListItem & {
  lyrics: string | null
  chords: string | null
  structure: string | null
  notes: string | null
  /** ADR-0031: JSON array of `{ lineIndex, atMs }` or null when unset. */
  chordTimingJson: string | null
  /** Versioned harmony editor state; separate from the ChordPro lyric sheet. */
  harmonyJson: string | null
  resources: ResourceSummary[]
}

export async function listSongs(groupId: string): Promise<SongListItem[]> {
  return apiRequest<SongListItem[]>(`/api/v1/groups/${groupId}/songs`)
}

export async function createSong(
  groupId: string,
  input: {
    title: string
    originKind: SongOriginKind
    attribution?: string | null
    genre?: string | null
    album?: string | null
    releaseYear?: number | null
    rightsNotes?: string | null
    tags?: string[]
  },
): Promise<SongDetail> {
  return apiRequest<SongDetail>(`/api/v1/groups/${groupId}/songs`, {
    method: 'POST',
    body: input,
  })
}

export async function getSong(groupId: string, songId: string): Promise<SongDetail> {
  return apiRequest<SongDetail>(`/api/v1/groups/${groupId}/songs/${songId}`)
}

export async function updateSong(
  groupId: string,
  songId: string,
  input: {
    expectedVersion: number
    title?: string | null
    originKind?: SongOriginKind | null
    attribution?: string | null
    genre?: string | null
    album?: string | null
    releaseYear?: number | null
    clearReleaseYear?: boolean
    rightsNotes?: string | null
    tags?: string[]
  },
): Promise<SongDetail> {
  return apiRequest<SongDetail>(`/api/v1/groups/${groupId}/songs/${songId}`, {
    method: 'PATCH',
    body: input,
  })
}

export async function deleteSong(
  groupId: string,
  songId: string,
  expectedVersion: number,
): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/songs/${songId}`, {
    method: 'DELETE',
    body: { expectedVersion },
  })
}

export async function listArrangements(
  groupId: string,
  songId: string,
): Promise<ArrangementListItem[]> {
  return apiRequest<ArrangementListItem[]>(
    `/api/v1/groups/${groupId}/songs/${songId}/arrangements`,
  )
}

export async function createArrangement(
  groupId: string,
  songId: string,
  input: {
    label: string
    defaultKey?: string | null
    defaultBpm?: number | null
    lyrics?: string | null
    chords?: string | null
    structure?: string | null
    notes?: string | null
    harmonyJson?: string | null
  },
): Promise<ArrangementDetail> {
  return apiRequest<ArrangementDetail>(
    `/api/v1/groups/${groupId}/songs/${songId}/arrangements`,
    { method: 'POST', body: input },
  )
}

export async function getArrangement(
  groupId: string,
  arrangementId: string,
): Promise<ArrangementDetail> {
  return apiRequest<ArrangementDetail>(
    `/api/v1/groups/${groupId}/arrangements/${arrangementId}`,
  )
}

export async function convertChordSheetToChordPro(
  groupId: string,
  arrangementId: string,
  text: string,
): Promise<string> {
  const result = await apiRequest<{ chords: string }>(
    `/api/v1/groups/${groupId}/arrangements/${arrangementId}/chordpro/convert`,
    { method: 'POST', body: { text } },
  )
  return result.chords
}

export type LrcPreview = {
  encoding: string
  format?: string
  wordCount?: number
  lyrics: string
  chordTimingJson: string | null
  markCount: number
  metadata: {
    title: string | null
    artist: string | null
    album: string | null
    by: string | null
    offsetMs: number
  }
  warnings: string[]
  errors: Array<{ line: number; reason: string }>
}

export type LyricsLookupCandidate = { source: string; recordId: number; title: string; artist: string; album: string | null; duration: number; content: string }

export function lookupArrangementLyrics(groupId: string, arrangementId: string, input: { title: string; artist?: string; album?: string }): Promise<LyricsLookupCandidate[]> {
  return apiRequest<LyricsLookupCandidate[]>(`/api/v1/groups/${groupId}/arrangements/${arrangementId}/lyrics/lookup`, { method: 'POST', body: input })
}

/** Preview only: the API never persists on import (ADR-0050). */
export async function importArrangementLrc(
  groupId: string,
  arrangementId: string,
  input: { content?: string; contentBase64?: string; offsetMs?: number },
): Promise<LrcPreview> {
  return apiRequest<LrcPreview>(
    `/api/v1/groups/${groupId}/arrangements/${arrangementId}/lyrics/import-lrc`,
    { method: 'POST', body: input },
  )
}

/** Returns the raw .lrc text (plain text, not JSON). */
export async function exportArrangementLrc(
  groupId: string,
  arrangementId: string,
): Promise<string> {
  const response = await fetch(
    `/api/v1/groups/${groupId}/arrangements/${arrangementId}/lyrics/export.lrc`,
    { credentials: 'include' },
  )
  if (!response.ok) {
    throw new ApiError(`export failed (${response.status})`, response.status)
  }
  return response.text()
}

export async function exportArrangementLyricsDocument(groupId: string, arrangementId: string, format: 'ttml' | 'cho'): Promise<string> {
  const response = await fetch(`/api/v1/groups/${groupId}/arrangements/${arrangementId}/lyrics/export.${format}`, { credentials: 'include' })
  if (!response.ok) throw new ApiError(`Lyrics export failed (${response.status})`, response.status)
  return response.text()
}

export async function updateArrangement(
  groupId: string,
  arrangementId: string,
  input: {
    expectedVersion: number
    label?: string | null
    defaultKey?: string | null
    defaultBpm?: number | null
    lyrics?: string | null
    chords?: string | null
    structure?: string | null
    notes?: string | null
    /** null omits; "" / "[]" clears; valid JSON array replaces (T-SYNC-01). */
    chordTimingJson?: string | null
    /** Versioned harmony editor state; null omits and an empty string clears. */
    harmonyJson?: string | null
  },
): Promise<ArrangementDetail> {
  return apiRequest<ArrangementDetail>(
    `/api/v1/groups/${groupId}/arrangements/${arrangementId}`,
    { method: 'PATCH', body: input },
  )
}

export async function deleteArrangement(
  groupId: string,
  arrangementId: string,
  expectedVersion: number,
): Promise<void> {
  await apiRequest<void>(`/api/v1/groups/${groupId}/arrangements/${arrangementId}`, {
    method: 'DELETE',
    body: { expectedVersion },
  })
}
