const occasions = new Set([
  "Birthday",
  "Anniversary",
  "Love & Romance",
  "Valentine's Day",
  "Congratulations",
  "Thank You",
  "Get Well Soon",
  "Just Because",
]);

const greetingCardPrices = new Map([
  ["No Greeting Card", 0],
  ["Handmade With Love Card", 99],
  ["Elegant Luxury Card", 149],
  ["Personalised Message Card", 149],
]);

const wrappingPrices = new Map([
  ["No Gift Wrapping", 0],
  ["Signature Gift Wrapping", 149],
  ["Luxury Premium Wrapping", 249],
]); 

const invalidGiftDetails = (error) => ({ error });

function normalizeGiftDetails(item) {
  const rawDetails = [
    item.recipientName,
    item.giftOccasion,
    item.giftMessage,
    item.greetingCard,
    item.wrapping,
  ];
  const hasGiftDetails = rawDetails.some(
    (value) => value !== undefined && value !== null && value !== "",
  );
  const hasSuppliedPrice =
    item.giftAddonPrice !== undefined &&
    item.giftAddonPrice !== null &&
    item.giftAddonPrice !== "";
  const suppliedPrice = hasSuppliedPrice ? Number(item.giftAddonPrice) : null;

  if (
    hasSuppliedPrice &&
    (!Number.isFinite(suppliedPrice) || suppliedPrice < 0)
  ) {
    return invalidGiftDetails("Invalid gifting details.");
  }

  if (!hasGiftDetails) {
    if (suppliedPrice !== null && suppliedPrice !== 0) {
      return invalidGiftDetails("Invalid gifting details.");
    }

    return {
      error: null,
      recipientName: null,
      giftOccasion: null,
      giftMessage: null,
      greetingCard: null,
      wrapping: null,
      giftAddonPrice: 0,
    };
  }

  if (
    rawDetails.some(
      (value) => value !== undefined && value !== null && typeof value !== "string",
    )
  ) {
    return invalidGiftDetails("Invalid gifting details.");
  }

  const recipientName = String(item.recipientName || "").trim();
  const giftMessage = String(item.giftMessage || "").trim();
  const giftOccasion = String(item.giftOccasion || "Birthday").trim();
  const greetingCard = String(
    item.greetingCard || "No Greeting Card",
  ).trim();
  const wrapping = String(item.wrapping || "No Gift Wrapping").trim();

  if (!recipientName || recipientName.length > 100) {
    return invalidGiftDetails("Please provide a valid gift recipient name.");
  }

  if (giftMessage.length > 250) {
    return invalidGiftDetails("Gift messages must be 250 characters or fewer.");
  }

  if (
    !occasions.has(giftOccasion) ||
    !greetingCardPrices.has(greetingCard) ||
    !wrappingPrices.has(wrapping)
  ) {
    return invalidGiftDetails("Please select valid gifting options.");
  }

  const giftAddonPrice =
    greetingCardPrices.get(greetingCard) + wrappingPrices.get(wrapping);

  if (suppliedPrice !== null && suppliedPrice !== giftAddonPrice) {
    return invalidGiftDetails("Gift customisation prices have changed. Please review your bag.");
  }

  return {
    error: null,
    recipientName,
    giftOccasion,
    giftMessage,
    greetingCard,
    wrapping,
    giftAddonPrice,
  };
}

module.exports = { normalizeGiftDetails };
