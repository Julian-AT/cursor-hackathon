import { TRACKS } from "@/components/sites/verity/Tracks";

interface TrackArt {
  src: string;
  frames: number;
  fps: number;
  label: string;
}

/** The homepage Tracks section's frame sheet for a track, or null for a track it doesn't know. */
export function trackArt(track: string): TrackArt | null {
  const found = TRACKS.find((entry) => entry.title === track);
  return found ? { src: found.art, frames: found.frames, fps: found.fps, label: found.artLabel } : null;
}
