const path = require("path");
const express = require("express");
const router = express.Router();

// client side static assets
router.get("/", (_, res) => res.sendFile(path.join(__dirname, "./index.html")));
router.get("/client.js", (_, res) =>
  res.sendFile(path.join(__dirname, "./client.js"))
);
router.get("/detail-client.js", (_, res) =>
  res.sendFile(path.join(__dirname, "./detail-client.js"))
);
router.get("/style.css", (_, res) =>
  res.sendFile(path.join(__dirname, "../style.css"))
);
router.get("/detail", (_, res) =>
  res.sendFile(path.join(__dirname, "./detail.html"))
);

/**
 * Student code starts here
 */

// connect to postgres
const pg = require("pg");
const pool = new pg.Pool({
  user: "postgres",
  host: "localhost",
  database: "recipeguru",
  password: process.env.PGPASSWORD || "lol",
  port: 5432,
});

router.get("/search", async function (req, res) {
  console.log("search recipes");

  try {
    // one row per recipe, with its first photo (or default.jpg if it has none)
    const { rows } = await pool.query(`
      SELECT DISTINCT ON (r.recipe_id)
        r.recipe_id,
        r.title,
        COALESCE(rp.url, 'default.jpg') AS url
      FROM recipes r
      LEFT JOIN recipes_photos rp
        ON r.recipe_id = rp.recipe_id
      ORDER BY r.recipe_id, rp.photo_id;
    `);

    res.status(200).json({ rows });
  } catch (error) {
    console.error("Search recipes failed", error);
    res.status(500).json({ status: "error", rows: [] });
  }
});

router.get("/get", async (req, res) => {
  const recipeId = req.query.id ? Number(req.query.id) : 1;
  console.log("recipe get", recipeId);

  if (!Number.isInteger(recipeId)) {
    return res.status(400).json({ status: "invalid recipe id" });
  }

  try {
    const [{ rows: ingredients }, { rows: photos }] = await Promise.all([
      pool.query(
        `
        SELECT
          i.image AS ingredient_image,
          i.type AS ingredient_type,
          i.title AS ingredient_title
        FROM recipe_ingredients ri
        INNER JOIN ingredients i
          ON i.id = ri.ingredient_id
        WHERE ri.recipe_id = $1;
      `,
        [recipeId]
      ),
      pool.query(
        `
        SELECT
          r.title,
          r.body,
          COALESCE(rp.url, 'default.jpg') AS url
        FROM recipes r
        LEFT JOIN recipes_photos rp
          ON r.recipe_id = rp.recipe_id
        WHERE r.recipe_id = $1
        ORDER BY rp.photo_id;
      `,
        [recipeId]
      ),
    ]);

    if (photos.length === 0) {
      return res.status(404).json({ status: "recipe not found" });
    }

    res.status(200).json({
      ingredients,
      photos: photos.map((photo) => photo.url),
      title: photos[0].title,
      body: photos[0].body,
    });
  } catch (error) {
    console.error("Get recipe failed", error);
    res.status(500).json({ status: "error" });
  }
});

/**
 * Student code ends here
 */

module.exports = router;
