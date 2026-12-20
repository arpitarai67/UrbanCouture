// Prices are stored in paise
export const formatPrice = (paise) =>
  `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

export const discountedPrice = (paise, percent) =>
  Math.round((paise * (100 - percent)) / 100);