"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { STORAGE_BUCKETS, IMAGE_MAX_WIDTH, IMAGE_QUALITY, IMAGE_FORMAT } from "@/lib/constants";
import { createAlbumId, createMediaName, type AlbumMedia, type GalleryAlbum } from "@/lib/galleryAlbums";
import { toast } from "@/components/ui/Toast";

interface Props {
  albums: GalleryAlbum[];
  tripTitles: string[];
  onChange: () => Promise<void>;
}

async function compressPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, IMAGE_MAX_WIDTH / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Could not process image.")),
      `image/${IMAGE_FORMAT}`, IMAGE_QUALITY / 100
    ));
  } finally {
    bitmap.close();
  }
}

export function GalleryAlbumManager({ albums, tripTitles, onChange }: Props) {
  const [drafts, setDrafts] = useState<GalleryAlbum[]>([]);
  const [selected, setSelected] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [availableTitles, setAvailableTitles] = useState<string[]>([]);
  const groups = [...albums, ...drafts.filter((draft) => !albums.some((album) => album.id === draft.id))];
  const album = groups.find((item) => item.id === selected);

  useEffect(() => {
    let active = true;
    void createClient().from("trips").select("title").order("title").then(({ data }) => {
      if (active && data) setAvailableTitles(data.map((trip) => trip.title));
    });
    return () => { active = false; };
  }, []);

  function reportError(error: unknown) {
    toast({ title: "Gallery update failed", message: error instanceof Error ? error.message : "Please try again.", type: "error" });
  }

  function createAlbum() {
    const name = title.trim();
    if (!name) return;
    if (new TextEncoder().encode(name).length > 100) {
      reportError(new Error("Please use a shorter title (up to 100 bytes)."));
      return;
    }
    const next = { id: createAlbumId(name), title: name, media: [] };
    setDrafts((prev) => [...prev, next]);
    setSelected(next.id);
    setTitle("");
  }

  async function upload(files: FileList | null) {
    if (!files?.length || !album) return;
    setBusy(true);
    const supabase = createClient();
    let count = 0;
    try {
      for (const file of Array.from(files)) {
        const type = file.type.startsWith("image/") ? "photo" : file.type.startsWith("video/") ? "video" : null;
        if (!type) throw new Error(`Unsupported file: ${file.name}`);
        if (type === "video" && !["video/mp4", "video/webm"].includes(file.type)) {
          throw new Error("Please use MP4 or WebM videos.");
        }
        const bucket = type === "photo" ? STORAGE_BUCKETS.TRIP_PHOTOS : STORAGE_BUCKETS.HERO_VIDEOS;
        const extension = type === "photo" ? IMAGE_FORMAT : file.type === "video/webm" ? "webm" : "mp4";
        const path = `gallery/${album.id}/${createMediaName(file.name.replace(/\.[^/.]+$/, ""), extension)}`;
        const body = type === "photo" ? await compressPhoto(file) : file;
        const { error } = await supabase.storage.from(bucket).upload(path, body, {
          contentType: type === "photo" ? `image/${IMAGE_FORMAT}` : file.type,
          upsert: false,
        });
        if (error) throw new Error(error.message);
        count++;
      }
    } catch (error) { reportError(error); }
    finally {
      if (count) {
        await onChange();
        toast({ title: "Media uploaded", message: `${count} file(s) added.`, type: "success" });
      }
      setBusy(false);
    }
  }

  async function removeMedia(item: AlbumMedia) {
    if (!confirm("Remove this media from the gallery?")) return;
    setBusy(true);
    try {
      const { error } = await createClient().storage.from(item.storageBucket).remove([item.storagePath]);
      if (error) throw new Error(error.message);
      await onChange();
    } catch (error) { reportError(error); }
    finally { setBusy(false); }
  }

  return (
    <section className="bg-white rounded-2xl shadow-card p-4 sm:p-6 space-y-5">
      <div>
        <h2 className="font-heading font-semibold text-heading-md text-neutral-900">Gallery groups</h2>
        <p className="text-body-sm text-neutral-500 mt-1">Create a titled group and add multiple photos or videos without selecting a completed trip.</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <input aria-label="New trip or gallery title" list="gallery-trip-titles" value={title}
          onChange={(event) => setTitle(event.target.value)} placeholder="Enter or choose a trip title"
          className="flex-1 rounded-xl border border-neutral-200 px-4 py-3" />
        <datalist id="gallery-trip-titles">{Array.from(new Set(availableTitles.length ? availableTitles : tripTitles)).map((name) => <option key={name} value={name} />)}</datalist>
        <button type="button" disabled={busy || !title.trim()} onClick={createAlbum}
          className="rounded-xl bg-primary-700 px-4 py-3 text-white disabled:opacity-50">Create group</button>
      </div>
      <label className="block text-body-sm font-medium">Select gallery group
        <select value={selected} disabled={busy} onChange={(event) => setSelected(event.target.value)}
          className="mt-2 block w-full rounded-xl border border-neutral-200 bg-white px-4 py-3">
          <option value="">Choose a group</option>
          {groups.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </label>
      {album && <div className="space-y-4 border-t border-neutral-100 pt-4">
        <div className="flex flex-wrap gap-3 items-center">
          <label className="cursor-pointer rounded-xl bg-primary-700 px-4 py-3 text-white">
            Upload photos / videos
            <input type="file" multiple accept="image/*,video/mp4,video/webm" disabled={busy} className="sr-only"
              onChange={(event) => { void upload(event.target.files); event.target.value = ""; }} />
          </label>
          {busy && <span role="status">Updating gallery…</span>}
        </div>
        {!album.media.length && <p className="text-body-sm text-neutral-500">Upload at least one file to save this group.</p>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {album.media.map((item) => <div key={item.id} className="overflow-hidden rounded-xl border border-neutral-200">
            {item.type === "photo" ? <img src={item.url} alt={item.alt || ""} className="aspect-video w-full object-cover" />
              : <video src={item.url} controls preload="metadata" className="aspect-video w-full" />}
            <div className="flex items-center justify-between gap-2 p-3">
              <span className="truncate">{item.alt || item.type}</span>
              <button type="button" disabled={busy} onClick={() => void removeMedia(item)} className="text-red-600">Remove</button>
            </div>
          </div>)}
        </div>
      </div>}
    </section>
  );
}
