import { SiteFrame } from "@/components/layout/SiteFrame";
import { NotFoundMessage } from "@/components/layout/NotFoundMessage";

// For an address that matches no page at all, so it needs its own header and footer.
export default function NotFound() {
  return (
    <SiteFrame>
      <NotFoundMessage />
    </SiteFrame>
  );
}
