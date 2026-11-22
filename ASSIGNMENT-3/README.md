# Assignment 3 – Inventory and Data Management System

Node.js + Express + MongoDB (Mongoose) + dotenv

## Run
```bash
npm install
npm start      # http://localhost:5000
```

## Endpoints (base: /api/products)
| Method | URL | Description |
|---|---|---|
| POST | / | Create product |
| GET | / | List (filter, sort, paginate) |
| GET | /:id | Single product |
| PUT | /:id | Update details |
| PATCH | /:id/stock | `{ "change": 10 }` restock, `{ "change": -3 }` sale |
| DELETE | /:id | Delete |
| GET | /low-stock | quantity <= reorderLevel |
| GET | /summary | Category-wise aggregation |

Query params for GET /: `category`, `search`, `minPrice`, `maxPrice`, `lowStock=true`, `sort=-price,name`, `page`, `limit`
