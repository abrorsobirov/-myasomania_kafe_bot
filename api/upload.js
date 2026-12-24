// Direct (client) upload of videos to Vercel Blob for staff. Files go straight
// from the phone to the Blob store, so large videos do not pass through this function.
import { handleUpload } from '@vercel/blob/client';
import { getStaff, roleOf, userFromReq, getCodes } from '../lib/data.js';
import { readBody, send } from '../lib/http.js';
import { sessionRole } from '../lib/session.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const body = await readBody(req);
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const user = userFromReq(req);
        const role = roleOf(await getStaff(), user?.id) || sessionRole(req, await getCodes());
        if (!role) throw new Error('forbidden');
        if (!/^media\//.test(pathname)) throw new Error('bad path');
        return {
          allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v', 'image/jpeg', 'image/png', 'image/webp'],
          maximumSizeInBytes: 80 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    send(res, 200, result);
  } catch (e) {
    send(res, 400, { error: String(e?.message || e) });
  }
}
