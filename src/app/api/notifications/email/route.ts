import { NextRequest, NextResponse } from "next/server";
import { appConfig } from "@/config/appConfig";
import {
  getOwnerNotificationEmail,
  sendEmailMessage,
  sendOrderConfirmationEmails,
} from "@/lib/orderFinalizer";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type: "seller_payout_updated" | "order_placed";
      seller?: {
        id: string;
        storeName: string;
        ownerName: string;
        phone: string;
        email: string;
        orderNotificationEmail?: string;
        upiId?: string;
        bankAccount?: string;
        ifscCode?: string;
      };
      order?: {
        id: string;
        customerName: string;
        customerPhone: string;
        customerEmail?: string;
        total: number;
        paymentMethod: string;
        paymentStatus?: string;
        address: {
          houseFlat: string;
          streetArea: string;
          town: string;
          district: string;
          pincode: string;
        };
        items: Array<{
          sellerId: string;
          title: string;
          variantLabel: string;
          quantity: number;
          price: number;
        }>;
      };
      payouts?: Array<{
        sellerId: string;
        sellerName: string;
        grossAmount: number;
        commissionPct: number;
        platformCommission: number;
        deliveryFee: number;
        netSellerPayout: number;
      }>;
      sellerContacts?: Array<{
        sellerId: string;
        storeName: string;
        notificationEmail: string;
      }>;
    };

    const ownerEmail = getOwnerNotificationEmail();

    if (body.type === "seller_payout_updated" && body.seller) {
      const s = body.seller;
      const subject = `[${appConfig.appName}] Seller Payout Account Updated: ${s.storeName}`;
      const text = [
        `Seller: ${s.storeName} (${s.ownerName})`,
        `Phone: ${s.phone} | Registered Email: ${s.email}`,
        `Order Notification Email: ${s.orderNotificationEmail || s.email}`,
        `UPI ID: ${s.upiId || "Not set"}`,
        `Bank Account: ${s.bankAccount || "Not set"}`,
        `IFSC: ${s.ifscCode || "Not set"}`,
      ].join("\n");
      const html = `
        <h2>Seller Payout Details Updated</h2>
        <p><strong>Store:</strong> ${s.storeName} (${s.ownerName})</p>
        <p><strong>Phone:</strong> ${s.phone} • <strong>Email:</strong> ${s.email}</p>
        <p><strong>Order Notification Email:</strong> ${s.orderNotificationEmail || s.email}</p>
        <hr />
        <p><strong>UPI ID:</strong> ${s.upiId || "Not set"}</p>
        <p><strong>Bank Account:</strong> ${s.bankAccount || "Not set"}</p>
        <p><strong>IFSC Code:</strong> ${s.ifscCode || "Not set"}</p>
      `;
      const res = await sendEmailMessage({ to: ownerEmail, subject, html, text });
      return NextResponse.json({
        ok: true,
        results: [{ recipient: "OWNER_EMAIL", provider: res.provider, sent: res.sent, error: res.error }],
      });
    }

    if (body.type === "order_placed" && body.order) {
      const out = await sendOrderConfirmationEmails({
        orders: [
          {
            ...body.order,
            paymentStatus: body.order.paymentStatus || "Pending",
          },
        ],
        payouts: body.payouts,
        sellerContacts: body.sellerContacts,
      });
      return NextResponse.json({ ok: true, results: out.results });
    }

    return NextResponse.json({ ok: false, error: "Unsupported notification type" }, { status: 400 });
  } catch (err) {
    console.error("[ORDER_EMAIL_ERROR][ROUTE]", err);
    return NextResponse.json({ ok: false, error: "Notification failed" }, { status: 500 });
  }
}
