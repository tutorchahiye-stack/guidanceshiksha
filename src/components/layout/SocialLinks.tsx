import { Icon } from "@/components/ui/Icon";

const ICONS: Record<string, string> = { facebook: "fb", instagram: "ig", linkedin: "in", youtube: "yt", medium: "book" };

export function SocialLinks({ social, className = "soc" }: { social: { name: string; url: string }[]; className?: string }) {
  if (!social.length) return null;
  return (
    <div className={className}>
      {social.map((s) => (
        <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
          <Icon n={ICONS[s.name.toLowerCase()] ?? "chat"} />
        </a>
      ))}
    </div>
  );
}
