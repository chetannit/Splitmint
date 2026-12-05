import { GoogleGenAI, Type } from "@google/genai";

const ALLOWED_CATEGORIES = [
  "Food & Drink",
  "Travel",
  "Rent & Utilities",
  "Shopping",
  "Entertainment",
  "Other",
];

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const RECEIPT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    merchant: {
      type: Type.STRING,
      description: "Store, restaurant, or vendor name on the receipt",
    },
    date: {
      type: Type.STRING,
      description: "Receipt date in YYYY-MM-DD format if visible, otherwise empty string",
    },
    category: {
      type: Type.STRING,
      enum: ALLOWED_CATEGORIES,
      description: "Best matching expense category",
    },
    subtotal: {
      type: Type.NUMBER,
      description: "Pre-tax and pre-tip subtotal amount",
    },
    tax: {
      type: Type.NUMBER,
      description: "Tax amount (0 if none)",
    },
    tip: {
      type: Type.NUMBER,
      description: "Tip or service charge amount (0 if none)",
    },
    total: {
      type: Type.NUMBER,
      description: "Final total amount charged on the receipt",
    },
    items: {
      type: Type.ARRAY,
      description: "Individual purchased line items on the receipt",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          quantity: { type: Type.INTEGER },
          price: {
            type: Type.NUMBER,
            description: "Total line price for this item (quantity * unit price)",
          },
        },
        required: ["name", "price"],
      },
    },
  },
  required: ["merchant", "category", "total", "items"],
};

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export const normalizeReceiptData = (raw = {}) => {
  const today = new Date().toISOString().split("T")[0];
  const rawDate = typeof raw.date === "string" ? raw.date.trim() : "";
  const isIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate);

  const category = ALLOWED_CATEGORIES.includes(raw.category) ? raw.category : "Other";
  const merchant =
    typeof raw.merchant === "string" && raw.merchant.trim()
      ? raw.merchant.trim()
      : "Scanned Receipt";

  const items = Array.isArray(raw.items)
    ? raw.items
        .map((item) => ({
          name: typeof item?.name === "string" ? item.name.trim() : "",
          quantity: Math.max(1, Math.round(Number(item?.quantity) || 1)),
          price: round2(item?.price),
        }))
        .filter((item) => item.name && item.price > 0)
    : [];

  const itemsSum = round2(items.reduce((sum, item) => sum + item.price, 0));
  const tax = Math.max(0, round2(raw.tax));
  const tip = Math.max(0, round2(raw.tip));
  const rawSubtotal = round2(raw.subtotal);
  const subtotal = rawSubtotal > 0 ? rawSubtotal : itemsSum;
  const rawTotal = round2(raw.total);
  const total = rawTotal > 0 ? rawTotal : round2(subtotal + tax + tip);

  return {
    merchant,
    date: isIsoDate ? rawDate : today,
    category,
    subtotal,
    tax,
    tip,
    total,
    items,
  };
};

export const scanReceipt = async (req, res, next) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: "Receipt scanning requires GEMINI_API_KEY in server/.env.",
      });
    }

    const { imageBase64, mimeType } = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== "string") {
      return res.status(400).json({ error: "Receipt image data is required" });
    }

    const normalizedMime = (mimeType || "image/jpeg").toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
      return res.status(400).json({ error: "Unsupported receipt image format" });
    }

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "").trim();
    if (!cleanBase64) {
      return res.status(400).json({ error: "Empty image payload" });
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: normalizedMime === "image/jpg" ? "image/jpeg" : normalizedMime,
              },
            },
            {
              text:
                "Extract the receipt details into JSON. Return the merchant name, date (YYYY-MM-DD if visible), best matching category, individual purchased line items with line total price, subtotal, tax, tip, and final total. Do not include tax or tip as line items.",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: RECEIPT_SCHEMA,
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const receipt = normalizeReceiptData(parsed);

    if (receipt.total <= 0) {
      return res.status(422).json({
        error: "Could not detect a valid total on this receipt. Try a clearer photo.",
      });
    }

    res.json(receipt);
  } catch (err) {
    if (err instanceof SyntaxError) {
      return res.status(502).json({ error: "AI returned invalid receipt JSON" });
    }
    next(err);
  }
};
