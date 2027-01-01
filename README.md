# Assessment

If I had ten minutes to check all eight services, I'd start with Search.

From Oct 24 to 30, Search handled about as much traffic as the week before. Yet its error rate rose from **0.84% to 2.70%**. Its median daily P95 went from **264 ms to 1,102 ms**.

Click **Investigate**, then **Latency**. You can see the rise start around Oct 21. That's where I'd start looking through the logs.

## Run the app

You'll need Node.js 22. There's nothing else to install. From the project folder, run this command.

```sh
npm start
```

Open [the dashboard](http://127.0.0.1:3000). To run the tests, use `npm test` in a second terminal.

## Read the dashboard

Pick a service to update the whole page. To find a row without changing the chart or totals, use the search box above the table.

Choose **Week ending** to move back in time. The cards compare that week with the one before it. Traffic drops on weekends, so I chose full weeks to keep the same mix of days. The chart shows each day from Oct 1 through the date you pick.

- **Error rate** shows the share of requests that failed. I add up all errors and divide by all requests. This gives busy days more weight. The change is in percentage points (pp).
- **Median daily P95** shows the middle value when you sort the daily P95 readings. Each service gets one reading per day. The source lacks the raw request times needed to work out a single P95 for all traffic.
- **Reported spend** adds up known costs in cents and shows the sum in dollars. A **Partial** label means at least one value is missing from either week. Check the data notes before you draw conclusions from the change.

## When does a service get flagged?

I compare each service with its own past week. That way, a slow but steady service like Reports won't set off an alert just because it takes longer than the rest.

Either rule can trigger an alert. Each needs at least five days of data in both weeks.

| Metric | What sets off an alert |
| --- | --- |
| Error rate | At least twice the prior rate and up at least 0.5 percentage points |
| Median daily P95 | Up at least 50% and at least 100 ms |

The second check in each rule keeps small jumps from setting off alerts. **Stable** means neither rule fired. A service can still be slow.

## What I did with the data

I kept the [source file](https://hiring.id8devhub.com/datasets/service-usage.json) intact. On startup, [metrics.js](metrics.js) sorts the rows by date and keeps 239 of 241.

| Date | What I found and how I handled it |
| --- | --- |
| Oct 5 and 15 | `media-resize` and `auth-api` each lack a P95 reading. I left those gaps blank and kept the rest of each row. |
| Oct 9 | Search shows a cost of −$130.28. It could be a credit, so I left it out of spend until I can confirm it. |
| Oct 12 | The same `payments-api` row appears twice. I counted it once. |
| Oct 19 | There's a valid `payments-api` row and a second one named `Payments-API`. The second looks like the missing `web-gateway` row. I left it out because I can't verify which service it belongs to. |

That last gap matters. The week of Oct 17–23 has just six days of gateway costs. It makes the next week's rise in spend look larger than it may be.

## Check the results

The [tests](metrics.test.js) cover the data fixes, the math, and the exact points where alerts kick in. They also check that Search is the only service flagged in the last week.

To see the figures behind the page, open [the API](http://127.0.0.1:3000/api/dashboard). You can also [check Search for the week ending Oct 30](http://127.0.0.1:3000/api/dashboard?service=search&end=2026-10-30). Both filters are optional.

## What I'd change

I used Codex to check the data, build the page and API, and test the results. I kept the scope to one month of data and two weeks per comparison.

With more history, I'd compare each day with the same day of the week over the past month. That could help catch a slowdown before it shows up in a full week's figures.
