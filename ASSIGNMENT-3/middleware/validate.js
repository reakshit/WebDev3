import mongoose from 'mongoose'

const validateId = (req,res,next)=>{
  if(!mongoose.Types.ObjectId.isValid(req.params.id)){
    return res.status(400).json({
      message:'Invalid product id',
      success:false
    })
  }
  next()
}

const validateStock = (req,res,next)=>{
  const {change} = req.body
  if(!Number.isInteger(change) || change === 0){
    return res.status(400).json({
      message:'change must be a non-zero whole number',
      success:false
    })
  }
  next()
}

const validateBody = (req,res,next)=>{
  if(Object.keys(req.body).length === 0){
    return res.status(400).json({
      message:'Request body cannot be empty',
      success:false
    })
  }
  next()
}

export {validateId, validateStock, validateBody}
