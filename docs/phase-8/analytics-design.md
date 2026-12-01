# Phase 8 — Social analytics dashboard

## Scope

The dashboard aggregates normalized metrics returned by connected mock-provider accounts. It presents account count, combined audience (followers/subscribers), mean engagement rate across accounts that report it, and reported content counts. It also displays per-account metric detail.

## Refresh behavior

The user explicitly triggers a fetch-all operation. The dashboard fetches metrics for each connected account and updates the displayed snapshot. It does not schedule refreshes or imply live data.

## Aggregation rules

- Combined audience sums followers and subscribers values across account fixtures.
- Average engagement rate is an arithmetic mean of account-level fixtures that expose engagementRate; missing values are excluded.
- Content count sums fixture posts and videos.
- Metric details preserve each provider's normalized metric names and values.
- Metrics are point-in-time mock snapshots, not historical series. The UI does not calculate trends, growth, deltas, date-range comparisons, or predictions.

## Limitations

- Metrics are deterministic mock data.
- No live APIs or OAuth integration.
- No historical chart, date selector, export, campaign-level drilldown, or comparative period analysis.
- Chart visualizations are account-level comparisons, not time-series charts.
