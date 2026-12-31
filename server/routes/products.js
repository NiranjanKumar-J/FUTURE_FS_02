const express = require('express');
const Product = require('../models/Product');
const router = express.Router();

// Public deployments must never clear or reseed the existing catalog.
router.get('/seed', (_req, res) => res.status(410).json({ message: "Public seeding is disabled." }));

router.get('/', async (req, res) => {
    try {
        const products = await Product.find({});
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: "Error fetching products" });
    }
});

// 3. GET SINGLE PRODUCT BY ID
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (product) {
            res.json(product);
        } else {
            res.status(404).json({ message: "Product not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error fetching product" });
    }
});

module.exports = router;