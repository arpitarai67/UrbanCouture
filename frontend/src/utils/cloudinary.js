const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;

// Builds a resized, auto-format URL from a stored public_id
export const cloudinaryUrl = (publicId, width = 400) =>
  publicId
    ? `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/w_${width},f_auto,q_auto/${publicId}`
    : "";