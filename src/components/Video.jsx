// Plays direct video files (.mp4/.webm) and embeds YouTube, Vimeo and Loom links.
function embedUrl(u) {
  let m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/); if (m) return "https://www.youtube.com/embed/" + m[1];
  m = u.match(/vimeo\.com\/(\d+)/); if (m) return "https://player.vimeo.com/video/" + m[1];
  m = u.match(/loom\.com\/share\/(\w+)/); if (m) return "https://www.loom.com/embed/" + m[1];
  return null;
}
const PlayIcon = () => (
  <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
    <circle cx="24" cy="24" r="23" /><path d="M20 16l12 8-12 8z" />
  </svg>
);
export default function Video({ url }) {
  if (!url) return (
    <div className="novid"><PlayIcon /><b>Video coming soon</b><div className="muted">Your written guide is ready below.</div></div>
  );
  const e = embedUrl(url);
  if (e) return <iframe className="vid" src={e} allowFullScreen title="Video" />;
  return <video className="vid" controls preload="metadata" src={url} />;
}
