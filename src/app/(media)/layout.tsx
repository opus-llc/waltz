import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { NoticeBar } from "@/components/NoticeBar";

export default function MediaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <NoticeBar />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
