import type { ReactNode } from "react";
import { ProfileStateProvider } from "@/lib/profile-state";

export const metadata = {
  title: "Haqdaar.ai",
  description: "Voice + text eligibility matcher for Indian government welfare schemes",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ProfileStateProvider>{children}</ProfileStateProvider>
      </body>
    </html>
  );
}
