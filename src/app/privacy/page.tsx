import type { Metadata } from "next";
import Link from "next/link";
import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PublicPage title="Privacy">
      <p>
        SellFlow helps shops answer customers on Facebook Messenger, WhatsApp and Instagram and collect orders. This page explains what happens to your information when you message
        a shop that uses it.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>The messages, photos and voice messages you send to the shop, voice messages written out as text, and the replies</li>
        <li>Public comments you leave on the shop&apos;s posts</li>
        <li>Your name, phone number and delivery address, when you give them for an order</li>
        <li>The products, quantities and prices in your order</li>
        <li>Transaction IDs for advance payments, and whether your parcels were delivered or returned</li>
      </ul>
      <h2>Why we collect it</h2>
      <p>We use it to answer your questions, prepare your order, let the shop&apos;s team confirm and send it, and follow up with you about it.</p>
      <h2>Who processes it</h2>
      <p>
        Messages are processed by an AI provider outside Bangladesh to write replies. The shop&apos;s own team can also read them. Your name, phone number and address go to the courier that delivers your order.
      </p>
      <h2>How long we keep it</h2>
      <p>We keep chats and orders for [number of months], then delete them.</p>
      <h2>How to have it deleted</h2>
      <p>
        See{" "}
        <Link href="/data-deletion" className="font-semibold text-accent underline underline-offset-4">
          Data deletion
        </Link>
        , or write to [contact email].
      </p>
    </PublicPage>
  );
}
