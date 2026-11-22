const notFound = (req,res,next)=>{
  res.status(404).json({
    message:'Route not found',
    success:false
  })
}

const errorHandler = (error,req,res,next)=>{
  if(error.name === 'ValidationError'){
    return res.status(400).json({
      message:'Validation failed',
      success:false,
      errors:Object.values(error.errors).map(e => e.message)
    })
  }

  if(error.code === 11000){
    return res.status(409).json({
      message:'SKU already exists',
      success:false
    })
  }

  res.status(500).json({
    message:'Something went wrong',
    success:false,
    error:error.message
  })
}

export {notFound, errorHandler}
