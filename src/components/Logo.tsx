// Logo Nova Crêpe en SVG : rose, mauve et bleu pastel

function Star({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  const k = r * 0.12;
  const d =
    `M${cx} ${cy - r} C${cx + k} ${cy - k} ${cx + k} ${cy - k} ${cx + r} ${cy} ` +
    `C${cx + k} ${cy + k} ${cx + k} ${cy + k} ${cx} ${cy + r} ` +
    `C${cx - k} ${cy + k} ${cx - k} ${cy + k} ${cx - r} ${cy} ` +
    `C${cx - k} ${cy - k} ${cx - k} ${cy - k} ${cx} ${cy - r}Z`;
  return <path d={d} fill={fill} />;
}

export function LogoEmblem({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="Logo Nova Crêpe">
      <defs>
        <linearGradient id="nc-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F9B4D0" />
          <stop offset="0.5" stopColor="#C9A8F0" />
          <stop offset="1" stopColor="#9CCBF5" />
        </linearGradient>
        <linearGradient id="nc-inner" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF3F9" />
          <stop offset="0.5" stopColor="#F3EEFF" />
          <stop offset="1" stopColor="#ECF5FF" />
        </linearGradient>
        <linearGradient id="nc-crepe" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F9B4D0" />
          <stop offset="1" stopColor="#C9A8F0" />
        </linearGradient>
        <linearGradient id="nc-plate" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9CCBF5" />
          <stop offset="0.5" stopColor="#DCCBF7" />
          <stop offset="1" stopColor="#9CCBF5" />
        </linearGradient>
      </defs>

      <circle cx="100" cy="100" r="96" fill="url(#nc-ring)" />
      <circle cx="100" cy="100" r="80.6" fill="url(#nc-inner)" />

      {/* assiette */}
      <ellipse cx="100" cy="155.7" rx="57.6" ry="12" fill="url(#nc-plate)" />
      <ellipse cx="100" cy="155.7" rx="42" ry="7.7" fill="none" stroke="#fff" strokeWidth="1.5" />

      {/* crêpe pliée en quatre */}
      <path d="M100 152.8 L42.4 95.2 C55.8 56.8 144.2 56.8 157.6 95.2 Z" fill="url(#nc-crepe)" />
      <path d="M100 152.8 L100 66.4 L157.6 95.2 Z" fill="#8F72D8" opacity="0.28" />
      <line x1="100" y1="149.9" x2="100" y2="70.2" stroke="#fff" strokeWidth="2.9" strokeLinecap="round" />

      {/* petits fruits */}
      <circle cx="72.2" cy="69.3" r="8.2" fill="#F48FB1" />
      <circle cx="100" cy="60.6" r="8.6" fill="#B89AEB" />
      <circle cx="127.8" cy="69.3" r="8.2" fill="#7DB9F2" />
      <circle cx="69.8" cy="66.4" r="2" fill="#fff" opacity="0.65" />
      <circle cx="97.6" cy="57.7" r="2.1" fill="#fff" opacity="0.65" />
      <circle cx="125.4" cy="66.4" r="2" fill="#fff" opacity="0.65" />

      {/* étoiles « nova » */}
      <Star cx={138.4} cy={51} r={19.2} fill="#6BAEF0" />
      <Star cx={52} cy={54.9} r={10.6} fill="#B59AEB" />
      <Star cx={159.5} cy={83.7} r={6.7} fill="#F48FB1" />
    </svg>
  );
}

export function NovaLogo({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <LogoEmblem size={size} />
      <p className="text-3xl font-bold">
        <span className="text-[#7B5EC9]">Nova</span> <span className="text-[#E0508C]">Crêpe</span>
      </p>
    </div>
  );
}