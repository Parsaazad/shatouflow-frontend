import { getInitials } from "@/lib/constants";
import { useLiveAvatar } from "@/lib/liveAvatars";

export default function UserAvatar({ id, name, src, className = "" }) {
  const url = useLiveAvatar(id, src);
  return (
    <span className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${className}`}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : getInitials(name)}
    </span>
  );
}
