"use client";
import Link from "next/link";
import { useState, type ComponentProps } from "react";
export default function IntentLink(props: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      {...props}
      prefetch={intent}
      onMouseEnter={(e) => {
        setIntent(true);
        props.onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        setIntent(true);
        props.onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setIntent(true);
        props.onTouchStart?.(e);
      }}
    />
  );
}
