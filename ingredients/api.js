const path = require("path");
const express = require("express");
const router = express.Router();

// client side static assets
router.get("/", (_, res) => res.sendFile(path.join(__dirname, "./index.html")));
router.get("/client.js", (_, res) =>
  res.sendFile(path.join(__dirname, "./client.js"))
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
  password: "lol",
  port: "5432",
})

router.get("/type", async (req, res) => {
  const { type } = req.query;
  console.log("get ingredients", type);

  // return all ingredients of a typehttp://localhost:3000/http://localhost:3000/

  const { rows } = await pool.query(`SELECT * FROM ingredients WHERE type = $1;`, [type])

  if (rows.length) {
    res.status(200).json({ status: "success", rows: rows });
  }

  // res.status(501).json({ status: "not implemented", rows: [] });
});

router.get("/search", async (req, res) => {
  let { term, page } = req.query;
  page = page ? page : 0;
  console.log("search ingredients", term, page);

  // return all columns as well as the count of all rows as total_count


  // make sure to account for pagination and only return 5 rows at a time

  // const finalResults = await pool.query(
  //   `SELECT *, COUNT(*) OVER() AS total_count
  //    FROM ingredients
  //    WHERE title ILIKE $1
  //    LIMIT 5 OFFSET $2;`,
  //   [`%${term || ""}%`, page * 5]
  // );

  // res.json({
  //   rows: finalResults.rows,
  //   total_count: Number(finalResults.rows[0]?.total_count || 0),
  // });

  let whereClause = "";
  const params = [page * 5];
  if (term) {
    whereClause = `WHERE CONCAT(title, ' ', type) ILIKE $2`;
    params.push(`%${term}%`);
  }

  try {
    const { rows } = await pool.query(
      `SELECT *, COUNT(*) OVER () AS total_count FROM ingredients ${whereClause} OFFSET $1 LIMIT 5`,
      params
    );
    res.status(200).json({ rows });
  } catch (err) {
    console.error("search ingredients failed", err);
    res.status(500).json({ status: "error", rows: [] });
  }

  // res.status(501).json({ status: "not implemented", rows: [] });
});

/**
 * Student code ends here
 */

module.exports = router;
