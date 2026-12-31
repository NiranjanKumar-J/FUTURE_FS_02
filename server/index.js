const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const productRoutes = require('./routes/products');
const app = express();
const PORT = process.env.PORT || 5000;
const production = Boolean(process.env.VERCEL);
mongoose.set('bufferCommands', false);

app.use(cors());
app.use(express.json({ limit: '32kb' }));

// A small, reusable pool is appropriate for the low-traffic serverless catalog.
let connectionPromise;
function connectCatalog() {
    const uri = production ? process.env.MONGO_CATALOG_URI : (process.env.MONGO_CATALOG_URI || process.env.MONGO_URI);
    if (!uri) return Promise.reject(new Error('Catalog connection not configured'));
    if (!connectionPromise) {
        connectionPromise = mongoose.connect(uri, {
            dbName: 'ecommerce',
            maxPoolSize: 5, // Each Vercel instance has its own pool.
            minPoolSize: 0,
            serverSelectionTimeoutMS: 5000, // Return a clear error instead of hanging.
            autoIndex: false,
            autoCreate: false
        }).catch(error => {
            connectionPromise = undefined;
            throw error;
        });
    }
    return connectionPromise;
}

async function requireCatalog(req, res, next) {
    try {
        await connectCatalog();
        next();
    } catch (error) {
        console.error('Catalog connection failed:', error.code || error.name);
        res.status(503).json({ message: 'Catalog temporarily unavailable.' });
    }
}

app.get('/api/products/seed', (_req, res) => res.status(410).json({ message: 'Public seeding is disabled.' }));
app.use('/api/products', requireCatalog, productRoutes);

// Production credentials only grant access to products. Old account endpoints
// stored plaintext passwords and returned them to clients; do not expose them.
if (production || process.env.MONGO_CATALOG_URI) {
    app.use('/api/auth', (_req, res) => res.status(503).json({message:'Account services are temporarily unavailable.'}));
} else {
    app.use('/api/auth', requireCatalog, require('./routes/auth'));
}

if (require.main === module && !production) {
    app.listen(PORT, () => console.log('Server listening on port ' + PORT));
}
module.exports = app;
