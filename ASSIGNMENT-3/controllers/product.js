import Product from "../model/productModel.js"

const createProduct = async (req,res,next)=>{
  try{
    let product = await Product.create(req.body)
    return res.status(201).json(product)
  } catch(error){
    next(error)
  }
}

const findProducts = async (req,res,next)=>{
  try{
    let {category, search, minPrice, maxPrice, sort} = req.query
    let filter = {}

    if(category){
      filter.category = category
    }
    if(search){
      filter.name = {$regex:search, $options:'i'}
    }
    if(minPrice || maxPrice){
      filter.price = {}
      if(minPrice) filter.price.$gte = Number(minPrice)
      if(maxPrice) filter.price.$lte = Number(maxPrice)
    }

    let sortBy = sort ? sort.split(',').join(' ') : '-createdAt'
    let page = Number(req.query.page) || 1
    let limit = Number(req.query.limit) || 10

    let total = await Product.countDocuments(filter)
    let products = await Product.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit)

    return res.status(200).json({
      success:true,
      total,
      page,
      totalPages:Math.ceil(total / limit),
      count:products.length,
      products
    })
  } catch(error){
    next(error)
  }
}

const findProductById = async (req,res,next)=>{
  try{
    let product = await Product.findById(req.params.id)
    if(!product){
      return res.status(404).json({message:'Product not found', success:false})
    }
    return res.status(200).json(product)
  } catch(error){
    next(error)
  }
}

const updateProduct = async (req,res,next)=>{
  try{
    let product = await Product.findByIdAndUpdate(req.params.id, req.body, {new:true, runValidators:true})
    if(!product){
      return res.status(404).json({message:'Product not found', success:false})
    }
    return res.status(200).json(product)
  } catch(error){
    next(error)
  }
}

const adjustStock = async (req,res,next)=>{
  try{
    let product = await Product.findById(req.params.id)
    if(!product){
      return res.status(404).json({message:'Product not found', success:false})
    }

    let {change} = req.body
    if(product.quantity + change < 0){
      return res.status(400).json({message:'Not enough stock', success:false})
    }

    product.quantity = product.quantity + change
    await product.save()

    return res.status(200).json({message:'Stock updated', product})
  } catch(error){
    next(error)
  }
}

const deleteProduct = async (req,res,next)=>{
  try{
    let product = await Product.findByIdAndDelete(req.params.id)
    if(!product){
      return res.status(404).json({message:'Product not found', success:false})
    }
    return res.status(200).json({message:'Product deleted', id:product.id})
  } catch(error){
    next(error)
  }
}

const lowStockReport = async (req,res,next)=>{
  try{
    let lowStockItems = await Product.aggregate([
      {$match:{$expr:{$lte:['$quantity','$reorderLevel']}}},
      {$sort:{quantity:1}}
    ])
    return res.status(200).json({count:lowStockItems.length, lowStockItems})
  } catch(error){
    next(error)
  }
}

const categorySummary = async (req,res,next)=>{
  try{
    let summary = await Product.aggregate([
      {$group:{
        _id:'$category',
        totalItems:{$sum:1},
        totalQuantity:{$sum:'$quantity'},
        avgPrice:{$avg:'$price'}
      }},
      {$sort:{totalItems:-1}}
    ])
    return res.status(200).json({categories:summary.length, summary})
  } catch(error){
    next(error)
  }
}

export {createProduct, findProducts, findProductById, updateProduct, adjustStock, deleteProduct, lowStockReport, categorySummary}
