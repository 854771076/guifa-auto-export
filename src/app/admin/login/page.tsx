"use client";
import { useAdminBrand } from "@/components/admin-brand";
import { useState, Suspense } from "react";
import { browserDb } from "@/lib/supabase";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
function LoginContent() {
  const site = useAdminBrand();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const params = useSearchParams();
  const error = params.get("error");
  return (
    <div className="login-page">
      <div className="login-art">
        <span className="eyebrow">{site.siteName} · OPERATIONS</span>
        <h1>
          连接世界，
          <br />
          从每一辆好车开始。
        </h1>
        <p>车辆、内容与客户，在同一个工作台有序运转。</p>
        <p className="login-security">
          <ShieldCheck size={20} /> Google 安全登录 · 独立管理员权限
        </p>
      </div>
      <div className="login-wrap">
        <div className="login-card">
          <span className="eyebrow">
            {site.shortName || site.siteName} ADMIN
          </span>
          <h2>欢迎回来</h2>
          <p>使用已获授权的 Google 账号登录，管理车辆、内容和客户询盘。</p>
          {(message || error) && (
            <p className="error" role="alert">
              {message ||
                (error === "not_admin"
                  ? "该 Google 账号没有本站管理员权限，请切换已授权账号。"
                  : "Google 登录未完成，请重新尝试。")}
            </p>
          )}
          <button
            className="button full google-login"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMessage("");
              try {
                const { error } = await browserDb().auth.signInWithOAuth({
                  provider: "google",
                  options: {
                    redirectTo: location.origin + "/auth/callback",
                    queryParams: { prompt: "select_account" },
                  },
                });
                if (error) throw error;
              } catch (e) {
                setMessage(e instanceof Error ? e.message : "登录失败，请重试");
                setBusy(false);
              }
            }}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4zM12 22c2.7 0 5-.9 6.6-2.4L15.4 17c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22zM6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9zM12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.9 5.5l3.3 2.6A6 6 0 0 1 12 6z"
              />
            </svg>
            {busy ? "正在前往 Google…" : "使用 Google 登录"}
            <ArrowRight size={17} />
          </button>
          <p className="login-hint">
            仅限已授权管理员。本站已停用账号密码、邮件链接及密码找回登录。
          </p>
          <Link href="/">返回网站</Link>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={<div className="login-page" aria-busy="true" />}>
      <LoginContent />
    </Suspense>
  );
}
