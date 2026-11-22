import { z } from "zod";
import { badRequest, route } from "../../_lib/deps";
import { parseYoutubeFeed } from "@/server/content/catalog";
import { parsePlaylistId } from "@/server/services/site-admin";

/**
 * POST { playlist: "<playlist id or youtube link>" }: fetches the public feed server-side and returns the playlist title and the 5 newest videos.
 * Only https://www.youtube.com/feeds/videos.xml is ever contacted (the id is validated first), so this cannot be used to reach other hosts.
 */
export const POST = route({ auth: "admin", permission: { feature: "settings", action: "edit" }, body: z.object({ playlist: z.string().trim().min(1).max(300) }), rateLimit: { key: "yt-test", limit: 30, windowSec: 300 } }, async ({ body }) => {
  const id = parsePlaylistId(body.playlist);
  if (!id) throw badRequest("That is not a playlist ID or playlist link. Open the playlist on YouTube and copy the part after list= in the address bar.");
  let res: Response;
  try {
    res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(8000), headers: { accept: "application/atom+xml, application/xml, text/xml" } });
  } catch {
    return { ok: false, playlistId: id, message: "Could not reach YouTube from the server. Try again in a minute.", videos: [] };
  }
  if (!res.ok) {
    return { ok: false, playlistId: id, message: res.status === 404 || res.status === 400 ? "YouTube does not know this playlist. Check the ID, and make sure the playlist is Public or Unlisted (not Private)." : `YouTube answered with status ${res.status}.`, videos: [] };
  }
  const xml = await res.text();
  const videos = parseYoutubeFeed(xml, id).sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const head = xml.split("<entry>")[0];
  const title = /<title>([\s\S]*?)<\/title>/.exec(head)?.[1]?.replace(/&amp;/g, "&").trim() ?? null;
  if (!videos.length) return { ok: false, playlistId: id, title, message: "The playlist was found but has no public videos yet.", videos: [] };
  return { ok: true, playlistId: id, title, total: videos.length, videos: videos.slice(0, 5) };
});
