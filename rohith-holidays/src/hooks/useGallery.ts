"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Trip, TripPhoto, TripVideo } from "@/types/trip";
import { loadGalleryAlbums, type GalleryAlbum } from "@/lib/galleryAlbums";

interface GalleryItem {
  id: string;
  trip_id: string;
  trip_title: string;
  trip_slug: string;
  type: "photo" | "video";
  url: string;
  alt: string | null;
  video_platform?: "youtube" | "instagram" | "file";
  video_title?: string | null;
  album_id?: string;
  created_at: string;
}

interface TripPhotoWithTrip extends TripPhoto {
  trips: Pick<Trip, "id" | "title" | "slug">;
}

interface TripVideoWithTrip extends TripVideo {
  trips: Pick<Trip, "id" | "title" | "slug">;
}

export function useGallery() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [trips, setTrips] = useState<Pick<Trip, "id" | "title" | "slug">[]>([]);
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<string>("all");

  const fetchGallery = useCallback(async () => {
    try {
      setError(null);
      const supabase = createClient();

      const [photosRes, videosRes, tripsRes, galleryAlbums] = await Promise.all([
        supabase
          .from("trip_photos")
          .select("*, trips!inner(id, title, slug)")
          .eq("trips.status", "completed")
          .order("created_at", { ascending: false }),
        supabase
          .from("trip_videos")
          .select("*, trips!inner(id, title, slug)")
          .eq("trips.status", "completed")
          .order("created_at", { ascending: false }),
        supabase
          .from("trips")
          .select("id, title, slug")
          .eq("status", "completed")
          .order("title"),
        loadGalleryAlbums().catch((err: unknown) => {
          setError(err instanceof Error ? err.message : "Failed to fetch gallery groups");
          return [];
        }),
      ]);

      if (photosRes.error) throw photosRes.error;
      if (videosRes.error) throw videosRes.error;
      if (tripsRes.error) throw tripsRes.error;
      setAlbums(galleryAlbums);

      const photoItems: GalleryItem[] = (photosRes.data as TripPhotoWithTrip[] || []).map((p) => ({
        id: p.id,
        trip_id: p.trip_id,
        trip_title: p.trips.title,
        trip_slug: p.trips.slug,
        type: "photo" as const,
        url: p.url,
        alt: p.alt,
        created_at: p.created_at,
      }));

      const videoItems: GalleryItem[] = (videosRes.data as TripVideoWithTrip[] || []).map((v) => ({
        id: v.id,
        trip_id: v.trip_id,
        trip_title: v.trips.title,
        trip_slug: v.trips.slug,
        type: "video" as const,
        url: v.url,
        alt: v.title,
        video_platform: v.platform,
        video_title: v.title,
        created_at: v.created_at,
      }));

      const albumItems: GalleryItem[] = galleryAlbums.flatMap((album) =>
        album.media.map((media) => ({
          id: media.id,
          album_id: album.id,
          trip_id: album.id,
          trip_title: album.title,
          trip_slug: `album-${album.id}`,
          type: media.type,
          url: media.url,
          alt: media.alt,
          video_platform: media.platform,
          video_title: media.alt,
          created_at: media.createdAt,
        }))
      );
      const allItems = [...photoItems, ...videoItems, ...albumItems].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      setItems(allItems);
      setTrips(tripsRes.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch gallery");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGallery();
  }, [fetchGallery]);

  const filteredItems = selectedTrip === "all"
    ? items
    : items.filter((item) => item.trip_slug === selectedTrip);

  return {
    items: filteredItems,
    allItems: items,
    trips: [...trips, ...albums.map((album) => ({
      id: album.id, title: album.title, slug: `album-${album.id}`,
    }))],
    albums,
    loading,
    error,
    selectedTrip,
    setSelectedTrip,
    refetch: fetchGallery,
  };
}
