// Prepared answers for the Test chat page. The real AI replaces this file later.
export interface SampleAnswer {
  question: string;
  keywords: string[];
  reply: string;
  skus: string[];
  blockedReason?: string;
}

export const HANDOVER_MESSAGE =
  "Dhonnobad! Apnar message ta amader team ke janiye rekhechi. Khola hole amra reply debo. Apnar phone number ta dile amra call korte parbo.";

export const sampleAnswers: SampleAnswer[] = [
  {
    question: "10% discount hobe?",
    keywords: ["discount", "%", "kom", "ছাড়", "last price"],
    reply: HANDOVER_MESSAGE,
    skus: [],
    blockedReason: "The answer contained 10%, which is not in the shop's policies.",
  },
  {
    question: "Dhaka r baire delivery koto?",
    keywords: ["delivery", "ডেলিভারি"],
    reply: "Dhaka r moddhe delivery 80 taka, Dhaka r baire 130 taka.",
    skus: [],
  },
  {
    question: "রূপা লোফার ব্রাউন ৩৯ আছে?",
    keywords: ["লোফার", "loafer"],
    reply:
      "রূপা লোফার ব্রাউন ৩৯ প্রি-অর্ডারে পাওয়া যাবে, সময় লাগবে ১৮ থেকে ২২ কর্মদিবস। দাম ১৮৯০ টাকা। অর্ডার করতে চাইলে নাম ও ফোন নম্বর দিন।",
    skus: ["N-102-BRN-39"],
  },
  {
    question: "Do you have the block heel in black 38?",
    keywords: ["block heel", "heel", "হিল"],
    reply:
      "Yes, the Meher Block Heel in Black, 38 is 1550 taka. A moderator will confirm that it is still available. Would you like to order it?",
    skus: ["N-101-BLK-38"],
  },
];

export const fallbackAnswer: Omit<SampleAnswer, "question" | "keywords"> = {
  reply: HANDOVER_MESSAGE,
  skus: [],
  blockedReason: "There is no prepared sample answer for this question.",
};
