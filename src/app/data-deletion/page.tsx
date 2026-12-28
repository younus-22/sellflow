import type { Metadata } from "next";
import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = { title: "Data deletion" };

export default function DataDeletionPage() {
  return (
    <PublicPage title="Data deletion">
      <p>You can ask for your chat and order information to be deleted at any time.</p>
      <h2>How to ask</h2>
      <ol>
        <li>Message the shop on Messenger, or write to [contact email].</li>
        <li>Say that you want your data deleted, and give the name you used in the chat.</li>
        <li>The shop owner deletes your chat and orders within [number of days].</li>
      </ol>
      <h2>What is deleted</h2>
      <p>Your messages, name, phone number, address and orders in SellFlow are deleted. This cannot be undone.</p>
      <h2>What is not deleted</h2>
      <p>Messages in your own Messenger account stay there until you delete them in Messenger.</p>
    </PublicPage>
  );
}
