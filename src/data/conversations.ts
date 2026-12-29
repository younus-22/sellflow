import { duringLastNight } from "@/lib/time";
import type { Conversation, Message, MsgAuthor } from "@/lib/types";

// Sample chats. The customers and messages are invented.
export function sampleConversations(now: number): Conversation[] {
  const night = (time: string) => duringLastNight(now, time);
  const ago = (minutes: number) => now - minutes * 60_000;

  let count = 0;
  const msg = (author: MsgAuthor, at: number, body: string, extra: Partial<Message> = {}): Message => ({
    id: `m${++count}`,
    author,
    status: author === "customer" ? "received" : "sent",
    kind: "text",
    body,
    attachments: [],
    error: null,
    sentAt: new Date(at).toISOString(),
    ...extra,
  });

  const chat = (id: string, customerName: string, messages: Message[], extra: Partial<Conversation> = {}): Conversation => ({
    id,
    channel: "messenger",
    customerName,
    state: "ai",
    handoverReason: null,
    aiPausedUntil: null,
    lastCustomerMessageAt: messages.filter((m) => m.author === "customer").at(-1)!.sentAt,
    messages,
    ...extra,
  });

  return [
    chat("c1", "Nusrat Jahan", [
      msg("customer", night("23:31"), "Meher block heel black 38 ache? Dam koto?"),
      msg("ai", night("23:31"), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Ji, Meher Block Heel black 38 stock e ache. Dam 1450 taka. Order korte chaile nam ar phone number ta din."),
      msg("customer", night("23:34"), "1300 te dewa jabe?"),
      msg("ai", night("23:34"), "Apnar kotha ta team ke janiye dibo. Order er jonno nam, phone ar full address ta din please."),
      msg("customer", night("23:39"), "Nusrat Jahan, 01700000104, House 12, Road 5, Dhanmondi, Dhaka"),
      msg("ai", night("23:39"), "Order summary\nMeher Block Heel, Black, 38 × 1: ৳1,450\nDelivery (Dhaka): ৳80\nTotal: ৳1,530\n\nShob thik thakle \"yes\" likhun.", { kind: "order_summary" }),
      msg("customer", night("23:42"), "yes"),
      msg("system", night("23:42"), "Dhonnobad! Apnar order ta peyechi. Amader team confirm korbe.", { kind: "order_received" }),
    ]),
    chat("c2", "Tania Akter", [
      msg("customer", night("00:12"), "Do you have the Jhum flat sandal in tan, size 37? I need 2 pairs."),
      msg("ai", night("00:12"), "Hello! I am the automated assistant of Nodi Footwear. Yes, Jhum Flat Sandal in Tan, 37 is in stock at 990 taka each. May I have your name and phone number?"),
      msg("customer", night("00:20"), "Tania Akter 01700000105. Also add the red nagra 37. Flat 4B, Lake View, Uttara Sector 7, Dhaka"),
      msg("ai", night("00:21"), "Order summary\nJhum Flat Sandal, Tan, 37 × 2: ৳1,980\nDhansiri Nagra, Red, 37 × 1: ৳1,250\nDelivery (Dhaka): ৳80\nTotal: ৳3,310\n\nReply yes if everything is correct.", { kind: "order_summary" }),
      msg("customer", night("00:26"), "Yes, correct"),
      msg("system", night("00:26"), "Thank you! We received your order. Our team will confirm it.", { kind: "order_received" }),
    ]),
    chat("c3", "সাব্বির হোসেন", [
      msg("customer", night("00:58"), "রূপা লোফার ব্রাউন ৩৯ আছে?"),
      msg("ai", night("00:58"), "আসসালামু আলাইকুম! আমি নদী ফুটওয়্যারের স্বয়ংক্রিয় সহকারী। রূপা লোফার ব্রাউন ৩৯ প্রি-অর্ডারে পাওয়া যাবে, সময় লাগবে ১৮ থেকে ২২ কর্মদিবস। দাম ১৮৯০ টাকা।"),
      msg("customer", night("01:04"), "১৭০০ রাখা যায়? নাম সাব্বির হোসেন, ০১৭০০০০০১০৬, বাসা ৭, স্টেশন রোড, কুমিল্লা"),
      msg("ai", night("01:05"), "অর্ডারের বিবরণ\nRupa Loafer, Brown, 39 × 1: ৳1,890\nপ্রি-অর্ডার: 18 to 22 working days\nডেলিভারি (ঢাকার বাইরে): ৳130\nমোট: ৳2,020\n\nসব ঠিক থাকলে \"হ্যাঁ\" লিখুন।", { kind: "order_summary" }),
      msg("customer", night("01:15"), "হ্যাঁ"),
      msg("system", night("01:15"), "ধন্যবাদ! আপনার অর্ডারটি পেয়েছি। আমাদের টিম নিশ্চিত করবে।", { kind: "order_received" }),
    ]),
    chat(
      "c4",
      "Farhana Rahman",
      [
        msg("customer", night("22:47"), "Ami goto soptahe ekta heel niyechilam, strap chhire geche. Taka ferot chai."),
        msg("system", night("22:47"), "Dhonnobad! Apnar message ta amader team ke janiye rekhechi. Khola hole amra reply debo. Apnar phone number ta dile amra call korte parbo.", { kind: "handover" }),
        msg("customer", night("22:51"), "01700000114. Kalke call diben please"),
      ],
      { state: "needs_human", handoverReason: "Asked for a refund" },
    ),
    chat(
      "c5",
      "Imran Kabir",
      [
        msg("customer", night("02:08"), "", { attachments: ["Photo"] }),
        msg("ai", night("02:08"), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Chobi ta peyechi. Product er nam ba code ta bolben please?"),
        msg("customer", night("02:10"), "Nam jani na, chobi dekhe bolen"),
      ],
      { state: "needs_human", handoverReason: "Sent a photo and does not know the product name" },
    ),
    chat("c6", "Mim Chowdhury", [
      msg("customer", ago(18), "Party heel gold 38 er dam koto? Dhaka r baire delivery koto?"),
      msg("ai", ago(17), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Shopno Party Heel gold 38 er dam 2450 taka. Dhaka r baire delivery 130 taka. Stock ta amader team confirm korbe.", { status: "draft" }),
    ]),
    chat("c7", "Rafiq Islam", [
      msg("customer", ago(41), "White sneaker 41 lagbe"),
      msg("ai", ago(38), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Tista Sneaker white 41 er dam 2150 taka. Order er jonno nam, phone ar address din please."),
      msg("customer", ago(26), "Rafiq Islam, 01700000107, Shop 3, New Market Road, Rajshahi"),
      msg("ai", ago(25), "Order summary\nTista Sneaker, White, 41 × 1: ৳2,150\nDelivery (Dhaka r baire): ৳130\nTotal: ৳2,280\n\nShob thik thakle \"yes\" likhun.", { kind: "order_summary", status: "draft" }),
    ]),
    chat(
      "c8",
      "Sharmin Sultana",
      [
        msg("customer", ago(64), "Exchange korte chai, size choto hoyeche"),
        msg("moderator", ago(52), "Apu, 3 diner moddhe exchange kora jabe. Kon size lagbe?"),
        msg("customer", ago(12), "38 lagbe"),
        msg("moderator", ago(9), "Ji apu, 38 stock e ache. Address ta din, amra pathiye dibo.", { status: "failed", error: "Facebook did not accept the message. Try again." }),
      ],
      { state: "human", aiPausedUntil: new Date(ago(9) + 30 * 60_000).toISOString() },
    ),
    chat(
      "c9",
      "Jahid Hasan",
      [
        msg("customer", ago(31 * 60), "Amar sneaker kobe pabo?"),
        msg("system", ago(31 * 60), "Dhonnobad! Apnar message ta amader team ke janiye rekhechi. Khola hole amra reply debo.", { kind: "handover" }),
      ],
      { state: "needs_human", handoverReason: "Asked about an existing order" },
    ),
    chat(
      "c10",
      "Rima Begum",
      [
        msg("customer", ago(46 * 60), "Yes, order confirm koren"),
        msg("system", ago(46 * 60), "Dhonnobad! Apnar order ta peyechi. Amader team confirm korbe.", { kind: "order_received" }),
        msg("moderator", ago(38 * 60), "Dhonnobad Rima Begum! Apnar order #102 confirm hoyeche. Delivery charge shoho total ৳2,530.", { kind: "order_confirmed" }),
      ],
      { state: "closed" },
    ),
    chat("c11", "Arif Mahmud", [msg("customer", ago(44 * 60), "yes")], { state: "closed" }),
    chat(
      "c12",
      "Lamia Sarker",
      [
        msg("customer", night("03:05"), "Ei gold heel ta 38 e ache?", {
          attachments: ["Photo"],
          media: {
            type: "photo",
            description: "Gold party heel with stone work",
            match: { productId: "p4", by: "look" },
          },
        }),
        msg("ai", night("03:05"), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Eta amader Shopno Party Heel. Gold 38 er dam 2450 taka."),
        msg("customer", night("03:12"), "2300 te rakhen please"),
        msg("ai", night("03:13"), "Apnar jonno 2340 taka rakhte pari. Ete ki order korbo?"),
        msg("customer", night("03:20"), "Thik ache. Lamia Sarker, 01700000108, 21 Zindabazar, Sylhet"),
        msg("ai", night("03:21"), "Order summary\nShopno Party Heel, Gold, 38 × 1: ৳2,340 (list price ৳2,450)\nDelivery (Dhaka r baire): ৳130\nTotal: ৳2,470\nAdvance: ৳130, bKash 01700000000\n\nShob thik thakle \"yes\" likhun.", { kind: "order_summary" }),
        msg("customer", night("03:25"), "yes, advance bKash e pathaisi. TxID 9KX4M2QPLA"),
      ],
      { channel: "instagram" },
    ),
    chat(
      "c13",
      "Mahin Chowdhury",
      [
        msg("customer", ago(95), "", {
          attachments: ["Voice message"],
          media: { type: "voice", seconds: 6, transcript: "Jhum sandal er sada rong ta 37 size e ache? Na thakle kokhon ashbe?" },
        }),
        msg("ai", ago(94), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Jhum Flat Sandal white 37 ekhon stock e nai. Ele apnake janabo."),
      ],
      { channel: "whatsapp" },
    ),
    chat(
      "c14",
      "Ayesha Siddika",
      [
        msg("customer", ago(50), "", {
          attachments: ["Photo"],
          media: {
            type: "photo",
            description: "Screenshot of a shoe listing",
            match: { productId: "p6", by: "code", read: "N-106" },
          },
        }),
        msg("ai", ago(49), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. N-106 holo Tista Sneaker, dam 2150 taka. Kon size lagbe?"),
        msg("customer", ago(45), "", {
          attachments: ["Voice message"],
          media: { type: "voice", seconds: 4, transcript: "40 size lagbe. Duita nile dam komano jabe?" },
        }),
        msg("ai", ago(44), "Ji, 2 ta nile mot 300 taka kom paben. Ete ki order korbo?", { status: "draft" }),
      ],
      { channel: "whatsapp" },
    ),
    chat(
      "c15",
      "Sumi Akter",
      [
        msg("customer", ago(5 * 24 * 60), "Lal nagra 38 er dam koto?"),
        msg("ai", ago(5 * 24 * 60 - 1), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Dhansiri Nagra red 38 er dam 1250 taka."),
      ],
      { channel: "whatsapp", state: "closed" },
    ),
    chat(
      "c16",
      "Proma Das",
      [msg("customer", ago(20), "", { attachments: ["Photo"], media: { type: "photo", description: "Blue ankle boot", match: null } })],
      { channel: "instagram", state: "needs_human", handoverReason: "No product matches the photo" },
    ),
    chat("c20", "Orin Haque", [
      msg("customer", ago(260), "Black loafer 39 koto?"),
      msg("ai", ago(259), "Assalamu alaikum! Ami Nodi Footwear er automated assistant. Rupa Loafer black 39 er dam 1890 taka."),
    ]),
    chat("c17", "Kabir Ahmed", [msg("customer", ago(12), "2 ta Tista sneaker white 40 nibo"), msg("ai", ago(11), "Ji, 2 ta nile 300 taka kom. Order summary\nTista Sneaker, White, 40 × 2\nTwo-pair offer: −৳300\nTotal: ৳4,080\n\nShob thik thakle \"yes\" likhun.", { kind: "order_summary" }), msg("customer", ago(8), "yes")], { channel: "whatsapp", state: "closed" }),
    chat("c18", "Joya Rani", [msg("customer", ago(5 * 24 * 60 + 30), "yes")], { channel: "instagram", state: "closed" }),
    chat("c19", "Sohel Rana", [msg("customer", ago(6 * 24 * 60), "yes")], { state: "closed" }),
  ];
}
