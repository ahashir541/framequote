import type { Metadata } from "next";
import { OpenShopForm } from "@/components/shop/OpenShopForm";

export const metadata: Metadata = {
  title: "Open your frame shop",
  description: "Get your own online frame shop: your frames, your prices, your orders.",
};

export default function StartPage() {
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-10 px-gutter py-10 md:grid-cols-2">
      <div>
        <h1 className="font-display text-4xl font-semibold">Open your frame shop</h1>
        <p className="mt-3 text-lg text-muted">Your own shop page in one minute. Nobody else can see or change what is inside it.</p>
        <ul className="mt-6 flex flex-col gap-4">
          {[
            ["Your frames", "Add your own frames, borders and pictures, with photos."],
            ["Your prices", "Set every price, labour charge and discount yourself."],
            ["Your orders", "Orders come to your own admin panel, with WhatsApp updates for the customer."],
          ].map(([title, text]) => (
            <li key={title}>
              <p className="font-medium">{title}</p>
              <p className="text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </div>
      <OpenShopForm />
    </div>
  );
}
