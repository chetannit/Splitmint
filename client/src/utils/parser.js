/**
 * Smart Natural Language Shorthand Parser for SplitMint
 * Extracts description, amount, category, payer, and split mode
 * from text shorthand and receipt OCR strings.
 */

export const parseSmartText = (text, participants = []) => {
  if (!text || !text.trim()) return null;

  const result = {
    description: "",
    amount: "",
    payerId: "",
    category: "Other",
    splitMode: "equal",
  };

  const lower = text.toLowerCase();

  // 1. Extract Amount ($X, Rs X, or standalone number)
  const amountMatch = text.match(/(?:total|amount|rs\.?|inr|\$)?\s*([0-9]+(?:\.[0-9]{1,2})?)/i);
  if (amountMatch) {
    result.amount = amountMatch[1];
  }

  // 2. Extract Category
  if (
    /(dinner|lunch|breakfast|food|cafe|restaurant|pizza|burger|drinks|cocktail|beer|wine|shack|coffee|brunch|bistro|bar)/i.test(
      text
    )
  ) {
    result.category = "Food & Drink";
  } else if (
    /(flight|cab|taxi|uber|ola|petrol|fuel|scooter|bike|train|ticket|travel|fare|toll|airport)/i.test(
      text
    )
  ) {
    result.category = "Travel";
  } else if (
    /(rent|wifi|internet|fiber|electric|utilities|cleaning|maid|maintenance|water bill|power)/i.test(
      text
    )
  ) {
    result.category = "Rent & Utilities";
  } else if (
    /(movie|cinema|scuba|diving|sports|game|jet ski|party|club|netflix|streaming|concert|show)/i.test(
      text
    )
  ) {
    result.category = "Entertainment";
  } else if (
    /(grocery|groceries|supermarket|costco|shopping|supplies|snacks|walmart|mart|target)/i.test(
      text
    )
  ) {
    result.category = "Shopping";
  }

  // 3. Extract Split Mode
  if (/(percent|percentage|%)/i.test(text)) {
    result.splitMode = "percentage";
  } else if (/(custom|exact|unequal)/i.test(text)) {
    result.splitMode = "custom";
  } else {
    result.splitMode = "equal";
  }

  // 4. Extract Payer
  for (const p of participants) {
    const pName = p.name.toLowerCase();
    const firstName = pName.split(" ")[0];
    if (
      lower.includes(`paid by ${firstName}`) ||
      lower.includes(`by ${firstName}`) ||
      lower.includes(firstName)
    ) {
      result.payerId = p._id;
      break;
    }
  }

  if (!result.payerId) {
    const primary = participants.find((p) => p.isPrimary);
    if (primary) result.payerId = primary._id;
  }

  // 5. Clean Description
  const cleanDesc = text
    .replace(/(?:paid\s+by\s+[a-z0-9_]+|by\s+[a-z0-9_]+)/gi, "")
    .replace(/(?:split\s+(?:equally|equal|custom|percentage))/gi, "")
    .replace(/(?:total|amount|rs\.?|inr|\$)?\s*[0-9]+(?:\.[0-9]{1,2})?/gi, "")
    .replace(/[^\w\s&'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  result.description = cleanDesc ? cleanDesc.charAt(0).toUpperCase() + cleanDesc.slice(1) : "Shared Expense";

  return result;
};
