/** Small text helpers. Kept free of data imports because the search page ships them. */
export const foldText = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

export const plainText = (text: string) =>
  foldText(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** One spelling for words people write in several ways: Dhamma/Dharma, Dukkha/Duka, Kathina/Katina. */
export const commonSpelling = (text: string) =>
  plainText(text)
    .replace(/dukk?ha/g, "duka")
    .replace(/kh?ath?ina/g, "katina")
    .replace(/dharma/g, "dhamma")
    .replace(/\b(?:vesak|wesak|waisaka)\b/g, "waisak")
    .replace(/(\p{L})\1+/gu, "$1");
