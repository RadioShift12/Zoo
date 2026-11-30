const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD; // set this in Render's env vars
const TOKEN_SECRET = process.env.TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const animals = [
    { id: 1, name: "Leeeo", species: "Lion", health: "Excellent", status: "open" },
    { id: 2, name: "Mort", species: "Orca", health: "Good", status: "open" },
    { id: 3, name: "Ella", species: "Elephant", health: "Healthy", status: "closed" },
    { id: 4, name: "Dolly", species: "Dolphin", health: "Excellent", status: "open" }
];



const sign = (payload) =>
    crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');

const safeEqual = (a, b) => {
    const ha = crypto.createHash('sha256').update(String(a)).digest();
    const hb = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(ha, hb);
};

app.post('/api/admin/login', (req, res) => {
    const { password } = req.body || {};
    if (!ADMIN_PASSWORD || typeof password !== 'string' || !safeEqual(password, ADMIN_PASSWORD)) {
        return res.status(401).json({ error: "Invalid credentials" });
    }
    const exp = Date.now() + 3600000;
    const payload = Buffer.from(JSON.stringify({ role: 'admin', exp })).toString('base64url');
    res.json({ token: `${payload}.${sign(payload)}`, exp });
});




app.get('/api/animals', (req, res) => {
    res.json(animals);
});

app.listen(PORT, () => {
    console.log(`Zoo API server running on http://localhost:${PORT}`);
});