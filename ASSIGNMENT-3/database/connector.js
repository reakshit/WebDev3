import mongoose from 'mongoose'

async function connectDB(){
  try{
    await mongoose.connect(process.env.MONGO_URI)
    console.log("Database connected Successfully")
  } catch(error){
    console.log("Failed to load Database")
  }
}

export default connectDB
