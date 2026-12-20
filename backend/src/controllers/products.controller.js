import pool from "../config/db.js";
import { listProductsSchema } from "../validators/products.validator.js";

export const listProducts = async (req, res) => {
  try {
    const result = listProductsSchema.safeParse(req.query);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: result.error.issues,
      });
    }

    const { page, limit, category } = result.data;
    const offset = (page - 1) * limit;

    // Build WHERE dynamically, but values always go through $1, $2...
    const conditions = [`p.status = 'active'`];
    const params = [];

    if (category) {
      params.push(category);
      conditions.push(`c.slug = $${params.length}`);
    }

    const where = `WHERE ${conditions.join(" AND ")}`;

    // Query 1: total count (for pagination)
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${where}`,
      params
    );
    const total = countResult.rows[0].total;

    // Query 2: the page of products
    const dataResult = await pool.query(
      `SELECT
         p.id, p.name, p.slug, p.price, p.discount_percent,
         c.name AS category_name, c.slug AS category_slug,
         (SELECT pi.public_id
            FROM product_images pi
           WHERE pi.product_id = p.id
           ORDER BY pi.position
           LIMIT 1) AS image,
         EXISTS (SELECT 1 FROM product_variants v
                  WHERE v.product_id = p.id AND v.stock_quantity > 0) AS in_stock
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const data = dataResult.rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      price: r.price,
      discount_percent: r.discount_percent,
      category: { name: r.category_name, slug: r.category_slug },
      image: r.image,
      in_stock: r.in_stock,
    }));

    return res.status(200).json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("listProducts error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const productResult = await pool.query(
      `SELECT p.id, p.name, p.slug, p.description, p.price, p.discount_percent,
              c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1 AND p.status = 'active'`,
      [slug]
    );

    const product = productResult.rows[0];

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    // Images and variants don't depend on each other, so fetch them in parallel
    const [imagesResult, variantsResult] = await Promise.all([
      pool.query(
        `SELECT public_id, alt_text, position
         FROM product_images
         WHERE product_id = $1
         ORDER BY position`,
        [product.id]
      ),
      pool.query(
        `SELECT id, size, color, sku, stock_quantity
         FROM product_variants
         WHERE product_id = $1
         ORDER BY id`,
        [product.id]
      ),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: product.price,
        discount_percent: product.discount_percent,
        category: { name: product.category_name, slug: product.category_slug },
        images: imagesResult.rows,
        variants: variantsResult.rows,
      },
    });
  } catch (error) {
    console.error("getProductBySlug error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};