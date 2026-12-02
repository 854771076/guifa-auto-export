import { Phone, Mail, Globe, Send } from "lucide-react";
type Props = { size?: number };
export function SocialIcon({ kind, size = 18 }: Props & { kind: string }) {
  const props = { size };
  switch (kind) {
    case "whatsapp":
      return <WhatsApp {...props} />;
    case "facebook":
      return <Facebook {...props} />;
    case "instagram":
      return <Instagram {...props} />;
    case "tiktok":
      return <TikTok {...props} />;
    case "phone":
      return <Phone {...props} />;
    case "email":
      return <Mail {...props} />;
    case "youtube":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M21.6 6.2c-.3-1.1-1.1-1.9-2.2-2.1C17.5 3.6 12 3.6 12 3.6s-5.5 0-7.4.5C3.5 4.3 2.7 5.1 2.4 6.2 2 8.1 2 12 2 12s0 3.9.4 5.8c.3 1.1 1.1 1.9 2.2 2.1 1.9.5 7.4.5 7.4.5s5.5 0 7.4-.5c1.1-.2 1.9-1 2.2-2.1C22 15.9 22 12 22 12s0-3.9-.4-5.8zM10 16V8l6 4z" />
        </svg>
      );
    case "telegram":
      return <Send {...props} />;
    case "linkedin":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M4 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM2 9h4v13H2zm7 0h4v1.8C14 9.3 15.2 9 17 9c3.5 0 5 2.3 5 6v7h-4v-7c0-1.8-.6-3-2.4-3-1.9 0-2.6 1.3-2.6 3v7H9z" />
        </svg>
      );
    case "x":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.4L5.5 22H2.3l8.3-9.5L2.8 2h6.5l4.4 6.7zM17.9 20h1.8L8.2 4H6.3z" />
        </svg>
      );
    case "wechat":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M9 3C4.6 3 1 5.9 1 9.5c0 2 1.1 3.8 2.9 5l-.7 2.6 3-1.5c.9.3 1.8.4 2.8.4h.4a6.2 6.2 0 0 1-.4-2c0-3.6 3.2-6.5 7.1-6.5h.4C15.4 4.9 12.5 3 9 3zm-2.5 4a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm5 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM17 9c-3.3 0-6 2.2-6 5s2.7 5 6 5c.8 0 1.5-.1 2.2-.3l2.3 1.2-.5-2c1.3-.9 2-2.3 2-3.9 0-2.8-2.7-5-6-5zm-2 3a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6zm4 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z" />
        </svg>
      );
    default:
      return <Globe {...props} />;
  }
}
export function TikTok({ size = 18 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M14 2h3c.3 2.6 1.8 4.2 4 4.6v3.1a8.4 8.4 0 0 1-4-1.3V16a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3z" />
    </svg>
  );
}
export function WhatsApp({ size = 18 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.5L3 21l1.5-4.7a8.5 8.5 0 1 1 16-4.5z" />
      <path
        d="m8 7 1.5 3-1 1c1 2 2 3 4 4l1-1 3 1.5c-.5 2-2 2.5-4 1.5-3-1.5-5.5-4-7-7C4.5 8 5 6.5 7 6z"
        transform="translate(1 0) scale(.9)"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Facebook({ size = 18 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13.5 22v-9h3l.5-3h-3.5V8c0-.9.3-1.5 1.6-1.5H17V3.8c-.8-.1-1.7-.3-2.6-.3-2.6 0-4.4 1.6-4.4 4.5v2H7v3h3v9z" />
    </svg>
  );
}
export function Instagram({ size = 18 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.7" cy="6.5" r=".8" fill="currentColor" stroke="none" />
    </svg>
  );
}
