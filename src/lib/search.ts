/**
 * Canlı arama önerileri — istemci (`SearchBox`) ve `/api/search` uç noktası
 * aynı şekli paylaşır. Bu dosya sunucuya özgü hiçbir şey içermez.
 */

export type SuggestionKind = "player" | "team" | "tournament" | "match";

export interface SearchSuggestion {
  id: string;
  label: string;
  /** Alt satır: takım etiketi, turnuva adı veya maç saati. */
  hint?: string;
  href: string;
  photoUrl?: string;
  logoUrl?: string;
}

export interface SuggestionGroup {
  kind: SuggestionKind;
  title: string;
  items: SearchSuggestion[];
}

export interface SearchResponse {
  query: string;
  total: number;
  groups: SuggestionGroup[];
}
