import type { Metadata } from "next";
import { OrdersLayout } from "@/components/orders-list";

export const metadata: Metadata = { title: "Orders" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OrdersLayout>{children}</OrdersLayout>;
}
