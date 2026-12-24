"use client";

import { useSearchParams } from "next/navigation";
import CheckoutPage from "@/components/checkout/CheckoutPage";

export default function CheckoutPageInner() {
  const params = useSearchParams();
  const planId = params.get("plan") ?? "free";
  const returnTo = params.get("returnTo") ?? undefined;
  const orderId = params.get("order") ?? undefined;
  const failed = params.get("failed") === "1";
  return <CheckoutPage planId={planId} returnTo={returnTo} orderId={orderId} failed={failed} />;
}
