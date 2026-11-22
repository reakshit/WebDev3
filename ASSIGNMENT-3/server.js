import 'dotenv/config'
import express from 'express'
import connectDB from './database/connector.js'
import route from './routes/routes.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'

const app = express()
app.use(express.json())
app.use('/api/products', route)
app.use(notFound)
app.use(errorHandler)

const port = process.env.PORT || 5000
connectDB()

app.listen(port, () => {
    console.log('Server is running at port:', port)
})
