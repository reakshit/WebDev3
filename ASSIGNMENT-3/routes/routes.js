import express from 'express'
import { createProduct, findProducts, findProductById, updateProduct, adjustStock, deleteProduct, lowStockReport, categorySummary } from '../controllers/product.js'
import { validateId, validateStock, validateBody } from '../middleware/validate.js'

const route = express.Router()

route.get('/low-stock', lowStockReport)
route.get('/summary', categorySummary)

route.post('/', validateBody, createProduct)
route.get('/', findProducts)
route.get('/:id', validateId, findProductById)
route.put('/:id', validateId, validateBody, updateProduct)
route.patch('/:id/stock', validateId, validateStock, adjustStock)
route.delete('/:id', validateId, deleteProduct)

export default route
