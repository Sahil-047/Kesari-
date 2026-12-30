import { MADE_TO_ORDER_WEEKS } from "./region";

type FaqQuestion = {
  id: number;
  question: string;
  answer: string[];
  link?: { label: string; href: string };
};

type FaqCategory = {
  id: string;
  title: string;
  questions: FaqQuestion[];
};

const productionWeeks = MADE_TO_ORDER_WEEKS.join("–");

// Short answers for the FAQ and Client Care. Full terms live on /policies.
const policy = {
  measurements: [
    "Please contact our team to discuss measurement and fit requirements for your selected ensemble. Made-to-measure requests are subject to confirmation and design feasibility.",
  ],
  measurementGuidance: [
    "Our team can guide you through the required measurements and explain how they should be taken. Please follow the measurement instructions provided to ensure the best possible fit.",
  ],
  firstFitting: [
    "One initial fitting and eligible minor fitting adjustments are complimentary for qualifying purchases, subject to garment construction and design feasibility.",
  ],
  furtherAlterations: [
    "Any additional alterations requested after the complimentary first fitting are chargeable. The cost depends on the nature and complexity of the work and will be communicated for approval before alterations begin.",
  ],
  internationalFittings: [
    "International clients may contact our team for measurement guidance and virtual fitting assistance, where available.",
    "If physical alterations are required, shipping, customs and handling arrangements and charges will be discussed separately.",
  ],
  domesticShipping: [
    "Kesari by Bhumika Patel offers complimentary shipping on all domestic orders within India.",
  ],
  production: [
    `The estimated production timeline is ${productionWeeks} weeks from confirmed order. Shipping and transit time are additional.`,
    "The timeline may vary depending on design complexity, fabric availability, embroidery and customisation requirements.",
  ],
  delivery: [
    "Delivery time depends on your destination and the logistics partner. Tracking details will be shared once your order is dispatched.",
    "For an estimated delivery window, please contact our team with your order number and destination PIN code.",
  ],
  internationalShipping: [
    "We offer international shipping to selected destinations, subject to courier serviceability and applicable regulations.",
    "Please contact our team to confirm shipping availability for your destination.",
  ],
  duties: [
    "International orders are generally shipped on a Delivered at Place (DAP) basis.",
    "Any applicable customs duties, import taxes, VAT, GST or other destination-country charges are payable by the customer and are not included in the product price or shipping charges unless expressly stated otherwise.",
  ],
  addressChanges: [
    "Please contact our team as soon as possible if you need to change your delivery address.",
    "Address changes may be possible before dispatch but cannot be guaranteed once an order has been handed over to the courier.",
  ],
  returns: [
    "Eligible domestic ready-to-ship products may be considered for exchange or store credit, subject to our Return & Exchange Policy.",
    "Once production begins, made-to-order, customised, personalised and bespoke products are final sale, except for verified defects or where required by applicable law.",
    "International orders are generally final sale, except for verified manufacturing defects, incorrect deliveries or where required by applicable law.",
  ],
  exchangeEligibility: [
    "Eligible domestic ready-to-ship products may be considered if they are unused, unworn, unwashed and returned with their original tags, packaging and invoice.",
    "All requests are subject to policy conditions, inspection and approval.",
  ],
  reportingWindow: [
    "Please contact our team within 48 hours of delivery to raise an exchange request or report a damaged, defective or incorrect product.",
    "Include your order number and clear photographs or videos wherever relevant.",
  ],
  customisedExchanges: [
    "Made-to-order, customised, personalised and bespoke products are generally not eligible for exchange or store credit once production has commenced, except in cases of verified defects or where required by applicable law.",
  ],
  productIssues: [
    "Please notify our team within 48 hours of delivery.",
    "Share your order number and clear photographs and videos showing the concern. Our team will review the matter and advise on an appropriate resolution in accordance with the applicable policy and law.",
  ],
  exchangeRequests: [
    "Contact our customer care team with your order number and reason for the request.",
    "Please wait for written approval and instructions before sending any product back. All returned products are subject to inspection.",
  ],
  garmentCare: [
    "We recommend professional dry cleaning for embroidered and embellished garments.",
    "Store your ensemble in a clean, dry place, preferably in its garment bag, away from direct sunlight, moisture and excessive heat.",
    "Avoid direct contact with perfumes, cosmetics and water. Always follow the garment-specific care instructions.",
  ],
  washing: [
    "Unless the garment’s care label specifically states otherwise, do not machine wash, hand wash or soak your ensemble.",
    "Professional cleaning is recommended for delicate fabrics and embellishments.",
  ],
};

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "shopping-orders",
    title: "Shopping & Orders",
    questions: [
      {
        id: 1,
        question: "How can I place an order on the Kesari website?",
        answer: [
          "Browse our collections, select your preferred ensemble and add it to your shopping bag. Submit your order request with your contact details. Our team will confirm the measurements, payment and delivery arrangements with you.",
          "If you need assistance before placing an order, our team will be happy to guide you.",
        ],
      },
      {
        id: 2,
        question: "Do I need to create an account to shop?",
        answer: ["You can submit an order request on our website without creating an account. Our team will help you access your order information and manage your details."],
      },
      {
        id: 3,
        question: "How do I know whether an outfit is ready to ship or made to order?",
        answer: ["Please refer to the availability and production information displayed on the individual product page. You may also contact our team for clarification before placing your order."],
      },
      {
        id: 4,
        question: "What if the outfit I like is out of stock?",
        answer: ["Please contact our team with the product name or reference code. We will check availability and let you know whether the ensemble can be arranged or made to order."],
      },
      {
        id: 5,
        question: "Can I purchase an outfit as a gift?",
        answer: ["Certainly. Please provide the recipient’s correct delivery details when our team confirms your order and let us know if you have any special delivery instructions."],
      },
      {
        id: 6,
        question: "How can I check my order status?",
        answer: ["Once your order is confirmed, our team will share relevant updates. After dispatch, tracking details will be sent to your registered email address or mobile number."],
      },
    ],
  },
  {
    id: "products-customisation",
    title: "Products & Customisation",
    questions: [
      {
        id: 7,
        question: "Are Kesari outfits made to order?",
        answer: [
          `Selected ensembles are individually made to order. The estimated production timeline is approximately ${productionWeeks} weeks from confirmed order, subject to the agreed design and order requirements.`,
          "Please check the product page or confirm the timeline with our team before purchasing.",
        ],
      },
      {
        id: 8,
        question: "Can I customise an outfit?",
        answer: [
          "Customisation requests may be considered depending on the design, fabric, embroidery and construction of the ensemble.",
          "All customisations are subject to design feasibility and approval. Additional charges and revised production timelines may apply.",
        ],
      },
      {
        id: 9,
        question: "Can I request a different colour or fabric?",
        answer: ["Colour or fabric changes may be considered for selected designs, subject to availability and design feasibility. Please share the product reference and your preferences with our team."],
      },
      {
        id: 10,
        question: "Can I order an outfit in my measurements?",
        answer: policy.measurements,
      },
      {
        id: 11,
        question: "How should I share my measurements?",
        answer: policy.measurementGuidance,
      },
      {
        id: 12,
        question: "Will the outfit look exactly like the images on the website?",
        answer: [
          "We make every effort to represent our creations accurately. However, slight variations in colour may occur due to screen settings, lighting and the handcrafted nature of the garment.",
          "Hand embroidery and artisanal detailing may also have individual variations, making every creation unique.",
        ],
      },
    ],
  },
  {
    id: "consultations-fittings",
    title: "Consultations & Fittings",
    questions: [
      {
        id: 13,
        question: "Can I get assistance before purchasing a bridal outfit?",
        answer: ["Yes. Our team can assist you with product information, styling guidance, availability and selecting an ensemble for your special occasion."],
      },
      {
        id: 14,
        question: "Do you offer virtual consultations?",
        answer: ["Please contact our team to enquire about virtual consultation availability. Where available, our team can guide you through outfit selection, product details and measurement requirements remotely."],
      },
      {
        id: 15,
        link: { label: "Alterations & Fitting Policy", href: "/policies#fittings" },
        question: "Is the first fitting complimentary?",
        answer: [`Yes. ${policy.firstFitting[0]}`],
      },
      {
        id: 16,
        question: "Are further alterations complimentary?",
        answer: policy.furtherAlterations,
      },
      {
        id: 17,
        question: "Can international customers receive fitting assistance?",
        answer: policy.internationalFittings,
      },
    ],
  },
  {
    id: "payments-shipping-delivery",
    title: "Payments, Shipping & Delivery",
    questions: [
      {
        id: 18,
        question: "What payment methods do you accept?",
        answer: ["Our team will confirm the available payment methods when arranging your order. For assistance with a payment option or transaction, please contact our team."],
      },
      {
        id: 19,
        link: { label: "Shipping Policy", href: "/policies#shipping" },
        question: "Is domestic shipping free?",
        answer: [`Yes. ${policy.domesticShipping[0]}`],
      },
      {
        id: 20,
        question: "How long does a made-to-order outfit take?",
        answer: policy.production,
      },
      {
        id: 21,
        question: "How long will delivery take after dispatch?",
        answer: policy.delivery,
      },
      {
        id: 22,
        link: { label: "International Shipping, Customs & Duties", href: "/policies#international" },
        question: "Do you ship internationally?",
        answer: [`Yes. ${policy.internationalShipping[0]}`, ...policy.internationalShipping.slice(1)],
      },
      {
        id: 23,
        question: "Who pays international customs duties and taxes?",
        answer: policy.duties,
      },
      {
        id: 24,
        question: "Can I change my shipping address after placing an order?",
        answer: policy.addressChanges,
      },
    ],
  },
  {
    id: "returns-exchanges",
    title: "Returns & Exchanges",
    questions: [
      {
        id: 25,
        link: { label: "Return & Exchange Policy", href: "/policies#returns" },
        question: "Can I return an outfit if I change my mind?",
        answer: policy.returns,
      },
      {
        id: 26,
        question: "Which products are eligible for exchange or store credit?",
        answer: policy.exchangeEligibility,
      },
      {
        id: 27,
        question: "How soon should I report an exchange request or product issue?",
        answer: policy.reportingWindow,
      },
      {
        id: 28,
        question: "Can I exchange a made-to-order or customised outfit?",
        answer: policy.customisedExchanges,
      },
      {
        id: 29,
        question: "What should I do if I receive a damaged, defective or incorrect product?",
        answer: policy.productIssues,
      },
      {
        id: 30,
        question: "How do I request an exchange or store credit?",
        answer: policy.exchangeRequests,
      },
    ],
  },
  {
    id: "garment-care-customer-support",
    title: "Garment Care & Customer Support",
    questions: [
      {
        id: 31,
        link: { label: "Garment Care Guide", href: "/policies#care" },
        question: "How should I care for my Kesari ensemble?",
        answer: policy.garmentCare,
      },
      {
        id: 32,
        question: "Can I wash my outfit at home?",
        answer: policy.washing,
      },
      {
        id: 33,
        question: "How can I contact Kesari for assistance?",
        answer: [
          "Please contact us through the official customer-care email address, phone number or WhatsApp details displayed on our website.",
          "Keep your order number ready so our team can assist you efficiently.",
        ],
        link: { label: "Client Care", href: "/client-care" },
      },
      {
        id: 34,
        question: "Where can I find the detailed website policies?",
        answer: ["Policies, under Client Care in the footer, has our garment care, shipping, returns, fitting and international customs policies."],
        link: { label: "View Website Policies", href: "/policies" },
      },
    ],
  },
];

export const sizingGuidance = [
  ...policy.measurements,
  ...policy.measurementGuidance,
];
