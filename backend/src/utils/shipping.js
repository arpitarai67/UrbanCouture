// All money is in paise
export const FREE_SHIPPING_THRESHOLD = 199900; // ₹1,999
export const FLAT_SHIPPING_FEE = 9900;         // ₹99

export const calcShipping = (goodsTotal) =>
  goodsTotal === 0 || goodsTotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;