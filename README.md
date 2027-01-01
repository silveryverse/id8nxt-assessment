# Assessment

Run `npm start` with Node.js 22 and open http://127.0.0.1:3000. No dependencies or install step. Run `npm test` for cleaning, metric, threshold and regression checks.

## Morning review

Start with Search. For October 24–30 its error rate reached 2.70% versus 0.84% the previous week. Median daily P95 rose from 264 to 1,102 ms. Choose Investigate and switch to Latency to see when the slowdown began. The data cannot establish the cause.

The week selector moves both seven-day windows together to keep weekday mixes comparable. The chart shows history through that date. Search in the table only narrows visible rows. The service selector filters the entire view.

## Calculations

GET `/api/dashboard?service=search&end=2026-10-30` accepts optional service and end date. The default covers all services through the latest date. The bundled October snapshot has every calendar date and at most one retained row per service per day.

- Error rate divides summed errors by summed requests. Changes are in percentage points.
- Latency takes the median of available service-day P95 readings, giving each equal weight. A combined request-level percentile would require more detailed distributions.
- Spend sums known amounts in cents. Partial comparisons can reflect missing observations, including the missing gateway day in the previous week.
- Each service triggers an alert if its error rate at least doubles and rises by at least 0.5 percentage points, or median daily P95 rises by at least 50% and 100 ms. Each metric requires five usable days per week. These heuristics limit noise from small baselines. Stable only means no threshold crossed.

## Data decisions

The [provided JSON](https://hiring.id8devhub.com/datasets/service-usage.json) stays unchanged. On load, metrics.js sorts dates and retains 239 of 241 records.

- Removed an exact payments-api duplicate on October 12.
- Excluded Payments-API on October 19. A legitimate payments record already exists. Its unusual counterpart resembles the missing web-gateway entry in traffic and latency, but the label cannot be verified. Left a gap.
- Treated Search's negative October 9 cost as unknown pending confirmation of a credit. Kept other fields.
- Skipped missing media-resize and auth-api latency readings on October 5 and 15 respectively. No zero filling.

## Scope

Codex helped inspect the dataset, implement the API and interface, and test the calculations. The revised plan prioritized a service-specific alert and explicit handling of the ambiguous row. The app uses a fixed snapshot and paired weeks. With more history I would compare each weekday against a rolling baseline to catch changes sooner.
