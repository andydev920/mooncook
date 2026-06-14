"use client";

import { XProvider } from "@ant-design/x";
import jaJP from "antd/locale/ja_JP";
import { theme as antdTheme } from "antd";

/**
 * App-root config for Ant Design X + antd.
 * XProvider supersedes antd's ConfigProvider and also configures X components.
 * X ships no ja_JP locale (only en/zh), so we use antd's ja_JP — all user-facing
 * copy is authored in Japanese anyway.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <XProvider
      locale={jaJP}
      theme={{
        algorithm: antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: "#e8623d",
          colorInfo: "#e8623d",
          borderRadius: 12,
          fontSize: 15,
          fontFamily:
            "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, 'Hiragino Sans', sans-serif",
        },
      }}
    >
      {children}
    </XProvider>
  );
}
