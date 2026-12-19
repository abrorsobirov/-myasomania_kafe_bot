import { getMenu, getSettings, isOpenNow, publicSettings } from '../lib/data.js';
import { handle, send } from '../lib/http.js';

export default handle(async (req, res) => {
  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
  send(
    res,
    200,
    { menu, settings: publicSettings(settings), open: isOpenNow(settings), now: Date.now() },
    { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=60' }
  );
});
