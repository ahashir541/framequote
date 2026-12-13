import { ShopLink } from "@/components/shop/ShopContext";
import { buttonClasses } from "@/components/ui/Button";

export function NotFoundMessage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-gutter py-section text-center">
      <p className="font-display text-7xl font-semibold text-primary">404</p>
      <h1 className="font-display text-3xl font-semibold">This frame is empty</h1>
      <p className="text-muted">The page you are looking for does not exist or has moved.</p>
      <ShopLink href="/" className={buttonClasses("primary", "lg")}>Back to home</ShopLink>
    </div>
  );
}
