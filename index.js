import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import { MongoClient, ObjectId } from 'mongodb';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const app = express()
app.use(cors())
app.use(express.json());
const PORT = process.env.PORT || 8000


const client = new MongoClient(process.env.MONGO_URL);
export async function connectToMongoDB() {
    try {
        await client.connect();
        console.log("You successfully connected to MongoDB!");
        return client;
    } catch (err) {
        console.dir(err);
    }
}

const connectToMongoClient = await connectToMongoDB()
const db = connectToMongoClient.db('wonderlust')
const destinationsCollection = db.collection('destinations')
const bookingsCollection = db.collection('bookings')


const verifyApi =async (req, res, next) => {
    const author = req.headers.authorization
    console.log(author);
    if (!author) {
        return res.status(401).send({ message: 'Unauthorized' })
    }
    const token = author.split(" ")[1]
    console.log(token);
    if (!token) {
        return res.status(401).send({ msg: "Unauthorized!" });
    }
    const JWKS = createRemoteJWKSet(
        new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
    )
    const { payload } = await jwtVerify(token, JWKS)
    console.log('user verify jwt', payload);
    next()
}
app.get('/', (req, res) => {
    res.send('Hello world how are you')
})
app.get('/add-destinations', async (req, res) => {
    const cursor = destinationsCollection.find({})
    const allUser = await cursor.toArray()
    res.send(allUser)
})

app.get('/add-destinations/:id', verifyApi, async (req, res) => {
    const id = req.params.id
    const userDetail = await destinationsCollection.findOne({
        _id: new ObjectId(id)
    })
    res.send(userDetail)
})

app.patch('/add-destinations/:id', async (req, res) => {
    const id = req.params.id
    const userDetails = req.body
    const options = { upsert: true };
    const updateDoc = {
        $set: {
            destinationName: userDetails.destinationName,
            country: userDetails.country,
            category: userDetails.category,
            imageUrl: userDetails.imageUrl,
            duration: userDetails.duration,
            price: Number(userDetails.price),
            departureDate: userDetails.departureDate,
            description: userDetails.description,
        },
    };
    const result = await destinationsCollection.updateOne({
        _id: new ObjectId(id)
    }, updateDoc, options)
    res.send(result)
})

app.delete('/add-destinations/:id', async (req, res) => {
    const id = req.params.id
    const del = {
        _id: new ObjectId(id)
    }
    const result = await destinationsCollection.deleteOne(del)
    res.send(result)

})
app.post('/add-destinations', async (req, res) => {
    const data = req.body
    console.log("Received Category:", data.category);
    const result = await destinationsCollection.insertOne(data)
    console.log('result get', result);
    res.send(result)
})

app.get('/bookings/:email', async (req, res) => {
    const email = req.params.email
    const cursor = bookingsCollection.find({ 'user.email': email })
    const bookingData = await cursor.toArray()
    res.send(bookingData)
})
app.get('/bookings/', async (req, res) => {
    const cursor = bookingsCollection.find({})
    const bookingData = await cursor.toArray()
    res.send(bookingData)
})

app.delete('/bookings/:id', async (req, res) => {
    const id = req.params.id
    const result = await bookingsCollection.deleteOne({ _id: new ObjectId(id) })
    res.send(result)
})
app.post('/bookings', async (req, res) => {
    const data = req.body
    const result = await bookingsCollection.insertOne(data)
    res.send(result)
})
app.listen(PORT, () => {
    console.log(`Server Running ${PORT}`);
})

export default app