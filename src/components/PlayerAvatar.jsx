import { ownersData } from "../data/owners";

const byName = Object.fromEntries(ownersData.map((o) => [o.nombre, o]));

export function playerAvatarUrl(name) {
  return byName[name]?.avatar || null;
}

export default function PlayerAvatar({ name, size = 32, ring = "", className = "" }) {
  const url = playerAvatarUrl(name);
  const style = { width: size, height: size };
  if (url) {
    return <img src={url} alt={name} title={name} style={style} className={`rounded-full object-cover shrink-0 ${ring} ${className}`} />;
  }
  return (
    <span title={name} style={{ ...style, fontSize: Math.round(size * 0.38) }}
      className={`rounded-full bg-gray-200 text-gray-500 font-bold flex items-center justify-center shrink-0 ${ring} ${className}`}>
      {(name || "?").slice(0, 1).toUpperCase()}
    </span>
  );
}
