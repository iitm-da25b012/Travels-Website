import { createClient } from "@/lib/supabase/client";
import { STORAGE_BUCKETS } from "@/lib/constants";

export interface AlbumMedia {
  id: string;
  type: "photo" | "video";
  url: string;
  alt: string | null;
  platform?: "file";
  storageBucket: string;
  storagePath: string;
  createdAt: string;
}

export interface GalleryAlbum {
  id: string;
  title: string;
  media: AlbumMedia[];
}

function encodeText(value: string) {
  const bytes = new TextEncoder().encode(value);
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeText(value: string) {
  try {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  } catch { return ""; }
}

export function createAlbumId(title: string) {
  return `${encodeText(title)}.${crypto.randomUUID()}`;
}

export function createMediaName(title: string, extension: string) {
  let shortened = title;
  while (new TextEncoder().encode(shortened).length > 90) shortened = shortened.slice(0, -1);
  return `${crypto.randomUUID()}.${encodeText(shortened)}.${extension}`;
}

async function listAll(bucket: string, path: string) {
  const storage = createClient().storage.from(bucket);
  const entries: Awaited<ReturnType<typeof storage.list>>["data"] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await storage.list(path, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(error.message);
    entries.push(...(data || []));
    if (!data || data.length < 100) return entries;
  }
}

export async function loadGalleryAlbums(): Promise<GalleryAlbum[]> {
  const buckets = [
    { name: STORAGE_BUCKETS.TRIP_PHOTOS, type: "photo" as const },
    { name: STORAGE_BUCKETS.HERO_VIDEOS, type: "video" as const },
  ];
  const albums = new Map<string, GalleryAlbum>();
  await Promise.all(buckets.map(async ({ name, type }) => {
    const folders = await listAll(name, "gallery");
    await Promise.all(folders.filter((entry) => !entry.id && entry.name.includes(".")).map(async (folder) => {
      const id = folder.name;
      const title = decodeText(id.split(".")[0]);
      if (!title) return;
      const files = await listAll(name, `gallery/${id}`);
      const album = albums.get(id) || { id, title, media: [] };
      for (const file of files) {
        if (!file.id) continue;
        const path = `gallery/${id}/${file.name}`;
        const { data } = createClient().storage.from(name).getPublicUrl(path);
        const stem = file.name.replace(/\.[^.]+$/, "");
        album.media.push({
          id: `${name}/${path}`, type, url: data.publicUrl,
          alt: decodeText(stem.split(".")[1] || "") || null,
          ...(type === "video" ? { platform: "file" as const } : {}),
          storageBucket: name, storagePath: path,
          createdAt: file.created_at || new Date(0).toISOString(),
        });
      }
      albums.set(id, album);
    }));
  }));
  return Array.from(albums.values()).sort((a, b) => a.title.localeCompare(b.title));
}
