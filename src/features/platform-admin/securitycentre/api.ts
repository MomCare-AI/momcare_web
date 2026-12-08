import { platformRequest, query } from "../api";
import type {
  AuthEventFilters,
  AuthEventsPage,
  IpRule,
  IpRuleInput,
  IpRules,
  IpStatus,
  SecurityOverview,
} from "./types";

export const securityApi = {
  overview: () => platformRequest<SecurityOverview>("/security/overview/"),

  events: (f: AuthEventFilters) =>
    platformRequest<AuthEventsPage>(
      `/security/auth-events/${query({
        kind: f.kind,
        from: f.from,
        to: f.to,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  rules: () => platformRequest<IpRules>("/security/ip-rules/"),

  addRule: (input: IpRuleInput) =>
    platformRequest<IpRule & { status: IpStatus }>("/security/ip-rules/", {
      method: "POST",
      body: input,
    }),

  /** Rules are switched off, never deleted. */
  updateRule: (id: string, input: Partial<IpRuleInput>) =>
    platformRequest<IpRule & { status: IpStatus }>(
      `/security/ip-rules/${id}/`,
      {
        method: "PATCH",
        body: input,
      }
    ),
};
