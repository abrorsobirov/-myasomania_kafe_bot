// Daily report trigger. Called every 15 minutes by .github/workflows/daily-report.yml (and once a
// day by Vercel Cron as a backup). Safe to call by anyone: the report for a day is sent only once,
// and only after the cafe has closed for that day.
import { sendDueReport } from '../lib/report.js';
import { handle, send } from '../lib/http.js';

export default handle(async (req, res) => {
  const r = await sendDueReport();
  send(res, 200, r, { 'Cache-Control': 'no-store' });
});
