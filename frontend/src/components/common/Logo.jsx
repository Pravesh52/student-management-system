// CampusFlow logo (inline SVG, taaki ID card PNG/PDF me bhi bina dikkat aaye)
export default function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="CampusFlow logo">
      <defs>
        <linearGradient id="cf-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f4bd6" /><stop offset="1" stopColor="#6f86ff" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#cf-logo-g)" />
      <path d="M32 14 10 25l22 11 22-11z" fill="#fff" />
      <path d="M18 31v9c0 3 6.5 7 14 7s14-4 14-7v-9l-14 7z" fill="#fff" opacity=".85" />
      <path d="M52 27v14" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="52" cy="44" r="3" fill="#ffd166" />
    </svg>
  );
}
