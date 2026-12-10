import { LinkKind } from '../calendar/events/event.model';

export type { LinkKind };
export type StatusCategory = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'CANCELED';
export type Priority = 'NONE' | 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface LinearLabel {
  readonly id: string;
  readonly name: string;
}

export interface LinearItemLink {
  readonly provider: 'LINEAR';
  readonly kind: LinkKind;
  readonly externalId: string;
}

/** An open Linear issue, project or initiative as the API returns it. */
export interface LinearItem {
  readonly link: LinearItemLink;
  readonly title: string;
  readonly url: string;
  readonly statusName: string;
  readonly statusCategory: StatusCategory;
  readonly priority: Priority;
  /** ISO `YYYY-MM-DD`. */
  readonly dueDate: string | null;
  /** Effort points; for projects and initiatives the sum over their issues. */
  readonly estimate: number | null;
  readonly assignee: string | null;
  readonly project: string | null;
  readonly labels: readonly LinearLabel[];
  readonly initiatives: readonly string[];
}

export interface LinearItemsResponse {
  readonly items: readonly LinearItem[];
  /** True when the API hit its page cap, so the list is partial. */
  readonly truncated: boolean;
}
