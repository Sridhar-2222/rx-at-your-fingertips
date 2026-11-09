import { describe, expect, test } from "bun:test";
import { strToU8, zipSync } from "fflate";
import { collect, fixMetaText, onByDefault, parseCsv, parseInstagramHtml, parseInstagramJson, parseYoutubeHistory, parseYoutubePlaylist, parseYoutubeSubscriptions, playlistName, readExportFiles, readZipLists, toSaved, wanted } from "./social-import";

// Synthetic exports only (made-up accounts and ids), in the shapes Instagram and Google Takeout use.
const IG_SAVED = { saved_saved_media: [
  { title: "cooking_with_ravi", string_map_data: { "Saved on": { href: "https://www.instagram.com/reel/C1aaaa/", timestamp: 1730000000 } } },
  { title: "health_tips", string_map_data: { "Saved on": { href: "https://www.instagram.com/p/C2bbbb/", timestamp: 1731000000 } } },
] };
const IG_LIKED = { likes_media_likes: [
  { title: "travel_te", string_list_data: [{ href: "https://www.instagram.com/p/C3cccc/", value: "👍", timestamp: 1729000000 }] },
] };
const IG_COLLECTIONS = { saved_saved_collections: [
  { title: "Collection", string_map_data: { Name: { value: "Recipes" }, "Creation Time": { timestamp: 1720000000 } } },
  { title: "chef_a", string_map_data: { Name: { value: "chef_a", href: "https://www.instagram.com/p/C4dddd/" }, "Added Time": { timestamp: 1721000000 } } },
  { title: "Collection", string_map_data: { Name: { value: "CafÃ© ideas" } } },
  { title: "chef_b", string_map_data: { Name: { value: "chef_b", href: "https://www.instagram.com/reel/C5eeee/" } } },
] };
// 2025-style layout with label_values.
const IG_NEW = [{ media: [], label_values: [{ label: "URL", value: "https://www.instagram.com/p/C6ffff/", href: "https://www.instagram.com/p/C6ffff/" }, { label: "Owner", value: "newstyle" }], timestamp: 1732000000, title: "newstyle" }];

const YT_OLD = "Playlist Id,Channel Id,Time Created,Time Updated,Title,Description,Visibility\nPLx,UCx,2024-01-01 00:00:00 UTC,2024-02-01 00:00:00 UTC,Cooking,,Private\n\nVideo Id,Time Added\nabcdefghijk,2024-01-02 10:00:00 UTC\nbcdefghijkl,2024-01-03 10:00:00 UTC\n";
const YT_NEW = "Video ID,Playlist Video Creation Timestamp\nlmnopqrstuv,2025-03-01T10:00:00+00:00\nabcdefghijk,2025-03-02T10:00:00+00:00\n";
const YT_SUBS = "Channel Id,Channel Url,Channel Title\nUC1,http://www.youtube.com/channel/UC1,\"Dr. Health, Telugu\"\nUC2,http://www.youtube.com/channel/UC2,Kitchen\n";
const YT_HISTORY = JSON.stringify([
  { header: "YouTube", title: "Watched Diabetes diet in Telugu", titleUrl: "https://www.youtube.com/watch?v=lmnopqrstuv", subtitles: [{ name: "Dr. Health, Telugu", url: "https://www.youtube.com/channel/UC1" }], time: "2025-03-05T10:00:00.000Z" },
  { header: "YouTube", title: "Watched Some ad", titleUrl: "https://www.youtube.com/watch?v=adadadadada", details: [{ name: "From Google Ads" }], time: "2025-03-05T09:00:00.000Z" },
  { header: "YouTube", title: "Watched a video that has been removed", time: "2025-03-04T09:00:00.000Z" },
  { header: "YouTube Music", title: "Watched Song", titleUrl: "https://music.youtube.com/watch?v=musicmusic1", time: "2025-03-03T09:00:00.000Z" },
]);

describe("Instagram", () => {
  test("saved posts: link, owner and date", () => {
    const x = parseInstagramJson("your_instagram_activity/saved/saved_posts.json", IG_SAVED);
    expect(x.map((i) => [i.url, i.title, i.group])).toEqual([
      ["https://www.instagram.com/reel/C1aaaa/", "Reel by @cooking_with_ravi", "Instagram saved"],
      ["https://www.instagram.com/p/C2bbbb/", "Post by @health_tips", "Instagram saved"],
    ]);
    expect(x[0]!.at).toBe(1730000000 * 1000);
  });
  test("liked posts", () => {
    expect(parseInstagramJson("likes/liked_posts.json", IG_LIKED)).toMatchObject([{ url: "https://www.instagram.com/p/C3cccc/", title: "Post by @travel_te", group: "Instagram liked" }]);
  });
  test("collections keep their names (Meta's broken accents fixed)", () => {
    const x = parseInstagramJson("saved/saved_collections.json", IG_COLLECTIONS);
    expect(x.map((i) => i.group)).toEqual(["Instagram collection: Recipes", "Instagram collection: Café ideas"]);
    expect(fixMetaText("CafÃ©")).toBe("Café");
    expect(fixMetaText("plain café")).toBe("plain café");
  });
  test("the newer label_values layout", () => {
    expect(parseInstagramJson("your_instagram_activity/saved/saved_posts.json", IG_NEW)).toMatchObject([{ url: "https://www.instagram.com/p/C6ffff/", title: "Post by @newstyle" }]);
  });
  test("other Instagram files (followers, messages…) are not read", () => {
    expect(parseInstagramJson("connections/followers.json", IG_SAVED)).toEqual([]);
    expect(wanted("your_instagram_activity/messages/inbox/x/message_1.json")).toBe(false);
  });
  test("HTML export", () => {
    const html = '<div><a href="https://www.instagram.com/p/C7gggg/?img_index=1&amp;x=2">link</a></div>';
    expect(parseInstagramHtml("saved/saved_posts.html", html)).toMatchObject([{ url: "https://www.instagram.com/p/C7gggg/?img_index=1&x=2", group: "Instagram saved" }]);
  });
});

describe("YouTube (Google Takeout)", () => {
  test("CSV with quotes and commas", () => {
    expect(parseCsv('a,"b, c","d ""q"""\n1,2,3')).toEqual([["a", "b, c", 'd "q"'], ["1", "2", "3"]]);
  });
  test("playlist names from both layouts", () => {
    expect(playlistName("Takeout/YouTube and YouTube Music/playlists/Liked videos-videos.csv")).toBe("Liked videos");
    expect(playlistName("playlists/Cooking.csv")).toBe("Cooking");
  });
  test("old playlist layout (metadata, blank line, Video Id rows)", () => {
    const x = parseYoutubePlaylist("playlists/Cooking.csv", YT_OLD);
    expect(x.map((i) => i.url)).toEqual(["https://www.youtube.com/watch?v=abcdefghijk", "https://www.youtube.com/watch?v=bcdefghijkl"]);
    expect(x[0]).toMatchObject({ group: "YouTube playlist: Cooking", title: "YouTube video (Cooking)" });
    expect(x[0]!.at).toBe(Date.parse("2024-01-02 10:00:00 UTC"));
  });
  test("new layout; Liked videos is its own group; titles come from watch history", () => {
    const titles = new Map([["lmnopqrstuv", "Diabetes diet in Telugu"]]);
    const x = parseYoutubePlaylist("playlists/Liked videos-videos.csv", YT_NEW, titles);
    expect(x[0]).toMatchObject({ group: "YouTube liked", title: "Diabetes diet in Telugu" });
    expect(parseYoutubePlaylist("playlists/playlists.csv", "Playlist ID,Title\nPL1,Cooking\n")).toEqual([]);
  });
  test("subscriptions", () => {
    expect(parseYoutubeSubscriptions(YT_SUBS)).toEqual([
      { url: "https://www.youtube.com/channel/UC1", title: "Dr. Health, Telugu", group: "YouTube subscriptions", source: "YouTube", at: null },
      { url: "https://www.youtube.com/channel/UC2", title: "Kitchen", group: "YouTube subscriptions", source: "YouTube", at: null },
    ]);
  });
  test("watch history: ads and removed videos left out; YouTube Music kept", () => {
    const x = parseYoutubeHistory("history/watch-history.json", YT_HISTORY);
    expect(x.map((i) => i.title)).toEqual(["Diabetes diet in Telugu · Dr. Health, Telugu", "Song"]);
    expect(parseYoutubeHistory("history/watch-history.html", '<a href="https://www.youtube.com/watch?v=htmlhtml123">Tom &amp; Jerry</a>')[0]!.title).toBe("Tom & Jerry");
  });
});

describe("whole exports", () => {
  test("one zip: list files read, a big video inside skipped without unpacking", async () => {
    const zip = zipSync({
      "your_instagram_activity/saved/saved_posts.json": strToU8(JSON.stringify(IG_SAVED)),
      "your_instagram_activity/likes/liked_posts.json": strToU8(JSON.stringify(IG_LIKED)),
      "media/posts/202501/big.mp4": new Uint8Array(8 * 1024 * 1024),
      "Takeout/YouTube and YouTube Music/playlists/Liked videos-videos.csv": strToU8(YT_NEW),
      "Takeout/YouTube and YouTube Music/subscriptions/subscriptions.csv": strToU8(YT_SUBS),
      "Takeout/YouTube and YouTube Music/history/watch-history.json": strToU8(YT_HISTORY),
    }, { level: 1 });
    const { entries } = await readZipLists(new Blob([zip]));
    expect(entries.map((e) => e.path).sort()).toEqual([
      "Takeout/YouTube and YouTube Music/history/watch-history.json",
      "Takeout/YouTube and YouTube Music/playlists/Liked videos-videos.csv",
      "Takeout/YouTube and YouTube Music/subscriptions/subscriptions.csv",
      "your_instagram_activity/likes/liked_posts.json",
      "your_instagram_activity/saved/saved_posts.json",
    ]);
    const found = collect(entries);
    expect(found.groups.map((g) => [g.group, g.count])).toEqual([
      ["Instagram saved", 2], ["Instagram liked", 1],
      ["YouTube liked", 2], ["YouTube subscriptions", 2], ["YouTube watch history", 1],
    ]);
    // lmnopqrstuv is in both Liked and history: kept once, in Liked, with its title from history.
    expect(found.items.filter((i) => i.url.endsWith("lmnopqrstuv"))).toHaveLength(1);
  });
  test("a list file over the size limit is left out and counted", async () => {
    const zip = zipSync({ "saved/saved_posts.json": strToU8(JSON.stringify(IG_SAVED)) });
    const r = await readZipLists(new Blob([zip]), { entryBytes: 10, totalBytes: 100 });
    expect([r.entries.length, r.skippedBig]).toEqual([0, 1]);
  });
  test("loose files chosen without the zip are recognised by name", async () => {
    const r = await readExportFiles([
      new File([JSON.stringify(IG_SAVED)], "saved_posts.json"),
      new File([YT_OLD], "Cooking.csv"),
      new File([YT_SUBS], "subscriptions.csv"),
      new File([YT_HISTORY], "watch-history.json"),
      new File(["x"], "notes.txt"),
    ]);
    expect(r.entries.map((e) => e.path)).toEqual(["saved_posts.json", "playlists/Cooking.csv", "subscriptions/subscriptions.csv", "history/watch-history.json"]);
    expect(collect(r.entries).items.length).toBe(2 + 2 + 2 + 2);
  });
  test("not an export: nothing found", async () => {
    const r = await readExportFiles([new File([zipSync({ "a.jpg": new Uint8Array([1]) })], "photos.zip"), new File(["junk"], "bad.zip")]);
    expect(collect(r.entries).items).toEqual([]);
  });
});

describe("saving", () => {
  const found = collect([
    { path: "saved/saved_posts.json", text: JSON.stringify(IG_SAVED) },
    { path: "history/watch-history.json", text: YT_HISTORY },
  ]);
  test("watch history is off by default; others on", () => {
    expect(onByDefault("YouTube watch history")).toBe(false);
    expect(onByDefault("Instagram saved")).toBe(true);
  });
  test("rows: newest first, already-saved skipped, note says where it came from and when", () => {
    const r = toSaved(found.items, new Set(["Instagram saved"]), new Set(["https://www.instagram.com/p/C2bbbb/"]), "Recipes", 100);
    expect(r.rows).toEqual([{ url: "https://www.instagram.com/reel/C1aaaa/", title: "Reel by @cooking_with_ravi", note: "Instagram saved · 2024-10-27", category: "Recipes", source: "Instagram" }]);
    expect(r.duplicates).toBe(1);
  });
  test("never more than the room left under 10 000", () => {
    const r = toSaved(found.items, new Set(["Instagram saved", "YouTube watch history"]), new Set(), "Other", 2);
    expect([r.rows.length, r.overLimit]).toEqual([2, 2]);
    expect(toSaved(found.items, new Set(["Instagram saved"]), new Set(), "Other", 0).rows).toEqual([]);
  });
});
