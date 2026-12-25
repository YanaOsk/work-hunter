import { randomBytes } from "crypto";
import { sql } from "./db";
import { findPurchasable, isProductId, LIBRARY_PRODUCT, type PlanId } from "./plans";
import { getBuyerByOrder, accessUrl } from "./library";
import { grantProduct } from "./credits";
import { saveSubscription } from "./subscriptions";
import { findReceiptForOrder } from "./morning";
import { sendPurchaseConfirmationEmail, sendAdminPurchaseNotificationEmail, sendLibraryAccessEmail } from "./email";

export interface PaymentOrder {
  orderId: string;
  userEmail: string;
  userName: string;
  /** A subscription plan id or a one-time product id. */
  plan: string;
  amount: number;
  status: "pending" | "paid";
}

async function ensureTable() {
  const db = sql();
  await db`
    CREATE TABLE IF NOT EXISTS payment_orders (
      order_id    TEXT PRIMARY KEY,
      user_email  TEXT NOT NULL,
      user_name   TEXT NOT NULL DEFAULT '',
      plan        TEXT NOT NULL,
      amount      NUMERIC NOT NULL,
      status      TEXT NOT NULL DEFAULT 'pending',
      receipt_id  TEXT,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      paid_at     TIMESTAMPTZ
    )
  `;
  return db;
}

export function newOrderId(): string {
  return "WH-" + randomBytes(5).toString("hex").toUpperCase();
}

export async function createOrder(userEmail: string, userName: string, plan: string): Promise<PaymentOrder> {
  const item = findPurchasable(plan);
  if (!item || item.price <= 0) throw new Error("Unknown plan or product: " + plan);
  const db = await ensureTable();
  const orderId = newOrderId();
  const amount = item.price;
  await db`
    INSERT INTO payment_orders (order_id, user_email, user_name, plan, amount)
    VALUES (${orderId}, ${userEmail.toLowerCase()}, ${userName}, ${plan}, ${amount})
  `;
  return { orderId, userEmail: userEmail.toLowerCase(), userName, plan, amount, status: "pending" };
}

export async function getOrder(orderId: string): Promise<PaymentOrder | null> {
  if (!/^WH-[A-F0-9]{10}$/.test(orderId)) return null;
  const db = await ensureTable();
  const rows = await db`
    SELECT order_id, user_email, user_name, plan, amount, status
    FROM payment_orders WHERE order_id = ${orderId}
  `;
  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    orderId: r.order_id,
    userEmail: r.user_email,
    userName: r.user_name,
    plan: r.plan,
    amount: Number(r.amount),
    status: r.status,
  };
}

/**
 * מאמת מול Morning שהתשלום התקבל, ורק אז פותח את המנוי.
 * הסימון כ"שולם" אטומי (UPDATE ... WHERE status='pending'), כך שגם אם ההתראה
 * של Morning ודף ההצלחה מגיעים יחד — המנוי והמיילים יוצאים פעם אחת בלבד.
 */
export async function verifyAndActivate(orderId: string): Promise<"paid" | "pending" | "not-found"> {
  const order = await getOrder(orderId);
  if (!order) return "not-found";
  if (order.status === "paid") return "paid";

  const receipt = await findReceiptForOrder(order.orderId, order.amount);
  if (!receipt) return "pending";

  const db = sql();
  const claimed = await db`
    UPDATE payment_orders
    SET status = 'paid', paid_at = now(), receipt_id = ${String(receipt.id ?? "")}
    WHERE order_id = ${order.orderId} AND status = 'pending'
    RETURNING order_id
  `;
  if (claimed.length === 0) return "paid"; // מישהו אחר כבר עיבד

  const plan = findPurchasable(order.plan);
  if (!plan) return "paid";

  if (order.plan === LIBRARY_PRODUCT.id) {
    const buyer = await getBuyerByOrder(order.orderId);
    await Promise.allSettled([
      buyer ? sendLibraryAccessEmail(buyer.email, buyer.name, accessUrl(buyer.token)) : Promise.resolve(),
      sendAdminPurchaseNotificationEmail(
        order.userName || order.userEmail,
        `${order.userEmail}${buyer?.phone ? ` · ${buyer.phone}` : ""}`,
        order.plan,
        plan.nameHe,
        plan.displayPrice,
      ),
    ]);
    return "paid";
  }

  if (isProductId(order.plan)) {
    await grantProduct(order.userEmail, order.plan);
  } else {
    await saveSubscription(order.userEmail, order.userName, order.plan as PlanId);
  }

  const expiryDate = plan.renewalDays ? new Date(Date.now() + plan.renewalDays * 24 * 3600 * 1000) : null;
  const priceStr = `${plan.displayPrice}${plan.per ? ` ${plan.per}` : ""}`;
  await Promise.allSettled([
    sendPurchaseConfirmationEmail(order.userEmail, order.userName, plan, expiryDate),
    sendAdminPurchaseNotificationEmail(
      order.userName || order.userEmail,
      order.userEmail,
      order.plan,
      plan.nameHe,
      priceStr,
    ),
  ]);
  return "paid";
}
