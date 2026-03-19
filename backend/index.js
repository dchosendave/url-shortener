const express = require('express');
const app = express();
const pool = require('./db');
const cors = require('cors');


app.use(cors());
app.use(express.json());

const PORT = 3000;

const urlMap = {};

function generateCode() {
    return Math.random().toString(36).substring(2, 8);
}

app.get('/', (req, res) => {
    res.send(`URL Shortener is live at port ${PORT}`);
});

app.post('/shorten', async (req, res) => {
    let { originalUrl } = req.body;

    if (!originalUrl) {
        return res.status(400).json({ error: 'Original URL is required.' });
    }

    // Add https:// if protocol is missing
    if (!/^https?:\/\//i.test(originalUrl)) {
        originalUrl = `https://${originalUrl}`;
    }

    const code = generateCode();

    try {
        const result = await pool.query(
            'INSERT INTO urls (short_code, original_url) VALUES ($1, $2) RETURNING *', [code, originalUrl]
        );

        const row = result.rows[0];

        res.status(201).json({
            shortCode: row.short_code,
            shortUrl: `http://localhost:${PORT}/${row.short_code}`,
            originalUrl: row.original_url,
            createdAt: row.created_at
        });
    }
    catch (error) {
        console.error('Error inserting URL:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

app.get('/urls', async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    try {
        const result = await pool.query(
            'SELECT * FROM urls ORDER BY created_at DESC LIMIT $1 OFFSET $2', [limit, offset]
        );

        const countResult = await pool.query('SELECT COUNT(*) FROM urls');
        const total = parseInt(countResult.rows[0].count);

        res.status(200).json({
            data: result.rows,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error retrieving URLs:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

app.get('/:code', async (req, res) => {
    const { code } = req.params;

    try {
        const result = await pool.query(
            'SELECT original_url FROM urls WHERE short_code = $1', [code]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'URL not found.' });
        }

        await pool.query(
            'UPDATE urls SET click_count = click_count + 1 WHERE short_code = $1', [code]
        );

        res.redirect(result.rows[0].original_url);

    } catch (error) {
        console.error('Error retrieving URL:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

app.delete('/urls/:code', async (req, res) => {
    const { code } = req.params;

    try {
        const result = await pool.query(
            'DELETE FROM urls WHERE short_code = $1 RETURNING *', [code]
        )

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'URL not found.' });
        }

        res.status(200).json({ message: 'URL deleted successfully.' });

    } catch (error) {
        console.error('Error deleting URL:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

app.listen(PORT, () => {
    console.log(`URL Shortener is running at port ${PORT}`);
});

process.on('SIGINT', function () {
    console.log("\nGracefully shutting down from SIGINT (Ctrl-C)");
    // some other closing procedures go here
    process.exit(0);
});