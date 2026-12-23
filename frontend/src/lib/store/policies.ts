import type { policySections } from "./policySections";

type Block = string | { heading: string } | { list: string[] };

// Customer-facing copy from Kesari by Bhumika Patel, Website Policies.
export const policies: Record<(typeof policySections)[number]["id"], Block[]> = {
  care: [
    "At Kesari by Bhumika Patel, every ensemble is a reflection of artistry, craftsmanship and timeless Indian tradition. Our creations are thoughtfully designed and delicately handcrafted, often featuring intricate embroidery, embellishments and luxurious fabrics. To preserve the beauty, structure and detailing of your ensemble for years to come, we recommend following these care instructions.",
    {
      heading: "Professional Cleaning"
    },
    {
      list: [
        "We recommend professional dry cleaning for our designer, embroidered and embellished garments.",
        "Always inform your dry cleaner about delicate embroidery, sequins, beads, zari work and other embellishments.",
        "Avoid machine washing, hand washing or soaking unless specifically instructed on the garment's care label."
      ]
    },
    {
      heading: "Storage & Preservation"
    },
    {
      list: [
        "Store garments in a clean, dry and well-ventilated space.",
        "Use the garment bag provided to protect your ensemble from dust and external elements.",
        "Avoid prolonged exposure to direct sunlight, moisture and excessive heat.",
        "Do not store heavily embellished garments under pressure.",
        "Refold garments periodically using soft tissue paper where appropriate."
      ]
    },
    {
      heading: "Handling & Wearing"
    },
    {
      list: [
        "Avoid direct contact with perfumes, deodorants, hairsprays and cosmetics.",
        "Wear jewellery and accessories carefully to prevent snagging.",
        "Keep embellished garments away from rough surfaces and sharp objects.",
        "Avoid excessive perspiration and contact with water."
      ]
    },
    {
      heading: "Ironing & Steaming"
    },
    {
      list: [
        "Never iron directly over embroidery, sequins, beads or embellishments.",
        "Use professional steaming services appropriate for the garment's fabric and construction.",
        "Always follow garment-specific care instructions."
      ]
    },
    {
      heading: "Important Note"
    },
    "Natural variations in handwoven fabrics, embroidery, colours and handcrafted details are inherent characteristics of artisanal workmanship and contribute to the individuality of each creation. With thoughtful care and preservation, your Kesari ensemble can remain a cherished part of your wardrobe for years to come."
  ],
  shipping: [
    "At Kesari by Bhumika Patel, every order is prepared with utmost care and attention to detail. We strive to ensure that each creation reaches you in excellent condition.",
    {
      heading: "Domestic Shipping – India"
    },
    {
      list: [
        "We are pleased to offer complimentary shipping on all domestic orders across India.",
        "Ready-to-ship orders are processed and dispatched subject to product availability and quality inspection.",
        "Made-to-order ensembles require approximately 8–10 weeks for production from the date of confirmed order, subject to the agreed design and production specifications.",
        "Shipping and delivery timelines are additional to the production period.",
        "Once dispatched, tracking details will be shared through your registered email address or mobile number."
      ]
    },
    {
      heading: "Made-to-Order Products"
    },
    {
      list: [
        "The estimated production timeline is 8–10 weeks.",
        "Production begins following order confirmation and completion of the required order formalities.",
        "The production timeline may vary depending on design complexity, embroidery, fabric availability and customisation requirements.",
        "Any significant anticipated delay will be communicated to the customer."
      ]
    },
    {
      heading: "International Shipping"
    },
    {
      list: [
        "We offer international shipping to selected destinations.",
        "International shipping charges, if applicable, will be communicated before order confirmation.",
        "International delivery timelines depend on the destination, courier availability and customs clearance.",
        "Applicable customs duties, import taxes and other destination-country charges are payable by the customer.",
        "Production timelines for made-to-order garments are additional to international shipping transit time."
      ]
    },
    {
      heading: "Order Processing & Dispatch"
    },
    "Every order undergoes a quality inspection before dispatch. Ready-to-ship and made-to-order products may have different processing timelines. Orders containing multiple products may be dispatched together or separately, depending on availability. Delivery timelines are estimates and may be affected by unforeseen circumstances, courier disruptions or customs procedures.",
    {
      heading: "Address Changes"
    },
    "Requests to modify the shipping address must be communicated before dispatch. Once an order has been handed over to our logistics partner, address changes may not be possible.",
    {
      heading: "Delivery Assistance"
    },
    "For assistance with your shipment or tracking information, please contact our customer care team with your order number. At Kesari by Bhumika Patel, we aim to make your shopping experience seamless, from order confirmation to delivery."
  ],
  returns: [
    "At Kesari by Bhumika Patel, every creation is thoughtfully designed and crafted with attention to detail. We take pride in delivering ensembles that meet our quality standards and reflect our design philosophy. Given the handcrafted and customised nature of our creations, we follow the return and exchange guidelines below.",
    {
      heading: "1. Ready-to-Ship Products"
    },
    {
      list: [
        "Eligible ready-to-ship products may be considered for an exchange or store credit, subject to approval and product availability.",
        "Exchange or store credit requests must be raised within 48 hours of receiving the order.",
        "Products must be unused, unworn, unwashed and in their original condition.",
        "Original tags, packaging and invoice must accompany the product.",
        "All products are subject to inspection before an exchange or store credit is approved.",
        "Exchanges are subject to stock availability."
      ]
    },
    {
      heading: "2. Made-to-Order & Customised Products"
    },
    "All made-to-order, customised, personalised and bespoke garments are considered final sale. These products are not eligible for cancellation, return, exchange or store credit once production has commenced, except in cases of verified defects or where otherwise required by applicable law. Customers are requested to carefully verify measurements, colour preferences, design specifications and order details before confirming their purchase.",
    {
      heading: "3. Damaged, Defective or Incorrect Products"
    },
    {
      list: [
        "Please notify our customer care team within 48 hours of delivery.",
        "Share your order number along with clear photographs and videos showing the concern.",
        "Our team will review the matter and guide you through the resolution process."
      ]
    },
    "Following verification, an appropriate resolution, which may include repair, replacement, exchange or refund, will be offered as applicable.",
    {
      heading: "4. Products Not Eligible for Exchange"
    },
    {
      list: [
        "Made-to-order and customised ensembles.",
        "Personalised garments and specially commissioned designs.",
        "Products purchased during promotional or clearance sales, where specified as non-returnable.",
        "Products that have been altered or modified after delivery.",
        "Worn, used, washed or damaged products.",
        "Accessories and other merchandise specifically marked as non-returnable."
      ]
    },
    {
      heading: "5. Store Credit"
    },
    "Where an exchange or store credit is approved, the applicable value will be communicated to the customer. Store credit will be issued following successful inspection and approval of the returned product. Any applicable validity period and redemption conditions will be communicated at the time of issuance.",
    {
      heading: "6. Return & Exchange Procedure"
    },
    "To initiate an exchange or store credit request, please contact our customer care team with your order number, the reason for the request and clear photographs or videos, wherever applicable. Please do not dispatch any product without receiving prior written approval from our team.",
    {
      heading: "7. Important Information"
    },
    "Slight variations in colour, texture, embroidery placement and handcrafted detailing may occur due to the artisanal nature of our creations. Such variations are not necessarily considered manufacturing defects. Kesari by Bhumika Patel reserves the right to inspect products before approving exchange or store credit requests, subject to applicable consumer protection laws."
  ],
  fittings: [
    "At Kesari by Bhumika Patel, we understand that the perfect fit is an essential part of every special occasion. Our team offers fitting assistance and alteration services to help ensure that each ensemble fits comfortably while preserving its original design, silhouette and craftsmanship.",
    {
      heading: "1. Complimentary First Fitting"
    },
    "We offer one complimentary initial fitting and alteration service for eligible purchases. This service is intended to address basic fitting requirements and minor adjustments, subject to garment construction and design feasibility.",
    {
      heading: "2. Additional Alterations"
    },
    "Any additional alterations requested after the complimentary first fitting will be chargeable. Charges will depend on the nature and complexity of the alteration, fabric and garment construction, additional embroidery or embellishment requirements, and the time and craftsmanship involved. All applicable charges will be communicated and approved by the customer before the work begins.",
    {
      heading: "3. Alteration Eligibility"
    },
    {
      list: [
        "Basic size and fitting adjustments.",
        "Length and silhouette adjustments.",
        "Sleeve and neckline adjustments.",
        "Minor structural fitting corrections."
      ]
    },
    "All requests are subject to assessment and approval by our team.",
    {
      heading: "4. International Clients"
    },
    "For clients residing outside India, our team can provide virtual fitting guidance and assistance with measurements. Where physical alterations are required, the customer may need to arrange shipment to our designated facility. Any applicable shipping, customs and handling charges will be communicated separately.",
    {
      heading: "5. Important Guidelines"
    },
    {
      list: [
        "Customers are encouraged to communicate their fitting requirements before alterations begin.",
        "Alterations performed by an unauthorised third party may affect eligibility for further alteration assistance or product-related claims.",
        "Any major design modification will be assessed separately and may not always be feasible.",
        "Altered garments are generally not eligible for exchange or store credit due to fit preferences, except where otherwise required by applicable law."
      ]
    },
    "Our team is committed to helping you achieve a beautiful fit while maintaining the integrity of every Kesari creation."
  ],
  international: [
    "Kesari by Bhumika Patel welcomes clients from across the world and takes pride in sharing Indian craftsmanship and design with an international audience. All international orders are shipped from India through our authorised logistics partners.",
    {
      heading: "1. International Shipping"
    },
    {
      list: [
        "We offer international shipping to selected countries, subject to courier availability and applicable regulations.",
        "International shipping charges, if applicable, will be communicated before order confirmation.",
        "Estimated delivery timelines depend on the destination, courier service and customs clearance procedures.",
        "Made-to-order garments require an additional production period of approximately 8–10 weeks before dispatch."
      ]
    },
    {
      heading: "2. Customs Duties & Import Taxes"
    },
    "International shipments may be subject to customs duties, import taxes, VAT, GST and other charges imposed by the destination country. Our international shipments are generally dispatched on a Delivered at Place (DAP) basis, commonly referred to as DDU (Delivered Duty Unpaid). Under this arrangement:",
    {
      list: [
        "The customer is responsible for all applicable import duties, taxes and customs-related charges.",
        "These charges are not included in the product price or shipping charges unless expressly stated otherwise.",
        "Customs duties and taxes are determined by the destination country's regulations.",
        "Customers are advised to check applicable import requirements before placing an order."
      ]
    },
    {
      heading: "3. Customs Clearance"
    },
    "International deliveries may require additional documentation, identification or customs information. Customers are requested to provide accurate information and promptly respond to requests from customs authorities or courier partners. Any delays arising from customs inspections, regulatory requirements or incomplete documentation may affect the estimated delivery timeline.",
    {
      heading: "4. Refusal of Customs Charges"
    },
    "If a customer refuses to pay applicable customs duties, taxes or mandatory import charges, the shipment may be held or returned by the relevant authorities or logistics provider. Any resulting additional shipping, storage, return or handling costs may be the responsibility of the customer, subject to applicable law. Refund eligibility in such circumstances will be assessed in accordance with our Return & Exchange Policy and applicable legal requirements.",
    {
      heading: "5. International Returns & Exchanges"
    },
    "International orders are generally considered final sale and are not eligible for returns or exchanges, except in cases of verified manufacturing defects, incorrect deliveries or where otherwise required by applicable law. Any concerns regarding damaged, defective or incorrect products must be reported within 48 hours of delivery, accompanied by supporting photographs or videos.",
    {
      heading: "6. Delivery Information"
    },
    {
      list: [
        "Full name and contact number.",
        "Complete delivery address.",
        "City, state and postal code.",
        "Country of destination.",
        "Additional customs or identification details, where required."
      ]
    },
    {
      heading: "7. Customer Assistance"
    },
    "For international shipping, customs or delivery-related assistance, please contact our customer care team with your order number. We appreciate your trust in Kesari by Bhumika Patel and thank you for welcoming our craftsmanship into your celebrations."
  ]
};
