/** One finalist as the pitch deck shows it; plain data so the server page can hand it to the client deck. */
export interface PitchFinalist {
  id: string;
  name: string;
  pitch: string | null;
  /** Full track title, or null when the team picked none. */
  track: string | null;
  /** GitHub logins, submitter first. */
  members: string[];
}
