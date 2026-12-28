import { OrderPane } from "@/components/order-detail";
import { sampleOrders } from "@/data/orders";

// The static build needs to know every address in advance.
export function generateStaticParams() {
  return sampleOrders(0).map(({ id }) => ({ id }));
}

export default function Page() {
  return <OrderPane />;
}
