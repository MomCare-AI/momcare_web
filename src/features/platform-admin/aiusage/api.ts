import { platformRequest, query } from "../api";
import type { AiUsage, AiUsageFilters } from "./types";

export const aiUsageApi = {
  get: (f: AiUsageFilters) =>
    platformRequest<AiUsage>(
      `/ai-usage/${query({
        from: f.from,
        to: f.to,
        organization: f.organization,
        feature: f.feature,
        model: f.model.trim(),
        group_by: f.group_by,
      })}`
    ),
};
