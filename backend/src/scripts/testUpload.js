import cloudinary from "../config/cloudinary.js";

const result = await cloudinary.uploader.upload("./test.jpg", {
  folder: "urban-couture/test",
});

console.log(result.public_id);
console.log(result.secure_url);