import app from "./src/app.js"
import connectDB from "./src/db/db.js"
connectDB()
const port = process.env.PORT || 3000
app.listen(port, () => {
   console.log(`Example app listening on port ${port}`)
})
