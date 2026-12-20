// Plays direct video files (.mp4/.webm) and embeds YouTube, Vimeo and Loom links.
function embedUrl(u) {
  let m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/); if (m) return "https://www.youtube.com/embed/" + m[1];
  m = u.match(/vimeo\.com\/(\d+)/); if (m) return "https://player.vimeo.com/video/" + m[1];
  m = u.match(/loom\.com\/share\/(\w+)/); if (m) return "https://www.loom.com/embed/" + m[1];
  return null;
}
export default function Video({ url }) {
  if (!url) return null; // no video yet: show nothing
  const e = embedUrl(url);
  if (e) return <iframe className="vid" src={e} allowFullScreen title="Video" />;
  return <video className="vid" controls preload="metadata" src={url} />;
}
