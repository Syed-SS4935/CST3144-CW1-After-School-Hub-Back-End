// Create constants for required modules
const express = require('express');
const path = require('path');
const { MongoClient } = require('mongodb');

// Create an instance of the express application
const app = express();
const PORT = process.env.PORT;

// MongoDB connection
const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);
let db;

// Create a logger middleware that outputs all requests to the server console
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Enable CORS so the frontend can make requests from Render
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS,POST,PUT,DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, Accept, X-Requested-With, Content-Type');

    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }

    next();
});

// Parse JSON request bodies
app.use(express.json());

// Serve static lesson images from the public/images folder
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// Return an error message if the requested image does not exist
app.use('/images', (req, res) => {
    res.status(404).send('Image not found');
});

// Lesson and instructor data loaded from local modules (synced to MongoDB on startup)
const lessons = require('./lessons');
const instructors = require('./instructors');

// GET route that returns all lessons as JSON
app.get('/lessons', async (req, res) => {
    try {
        const lessonsList = await db.collection('lessons').find({}).toArray();
        res.json(lessonsList);
    } catch (e) {
        console.error(e);
        res.status(500).send('Error fetching lessons');
    }
});

// PUT route to update any attribute of a lesson by ID
app.put('/lessons/:id', async (req, res) => {
    try {
        const lessonId = parseInt(req.params.id);
        if (isNaN(lessonId)) {
            return res.status(400).send('Invalid lesson ID');
        }

        const result = await db.collection('lessons').updateOne(
            { id: lessonId },
            { $set: req.body }
        );

        if (result.matchedCount === 0) {
            return res.status(404).send('Lesson not found');
        }

        res.json({ msg: 'success', modifiedCount: result.modifiedCount });
    } catch (e) {
        console.error(e);
        res.status(500).send('Error updating lesson');
    }
});

// POST route to save a new order to the orders collection
app.post('/orders', async (req, res) => {
    try {
        const { name, phone, lessonIds, spaces } = req.body;

        // Validate name: letters only
        const nameRegex = /^[A-Za-z\s]+$/;
        if (!name || !nameRegex.test(name.trim())) {
            return res.status(400).json({ error: 'Name must contain letters only' });
        }

        // Validate phone: numbers only
        const phoneRegex = /^[0-9]+$/;
        if (!phone || !phoneRegex.test(phone.trim())) {
            return res.status(400).json({ error: 'Phone number must contain numbers only' });
        }

        const order = {
            name: name.trim(),
            phone: phone.trim(),
            lessonIds: lessonIds || [],
            spaces: spaces || 1,
            createdAt: new Date()
        };

        const result = await db.collection('orders').insertOne(order);
        res.status(201).json({ msg: 'success', insertedId: result.insertedId });
    } catch (e) {
        console.error(e);
        res.status(500).send('Error saving order');
    }
});

// GET route to return enrolment number for a lesson (challenge task)
app.get('/enrolment/:lessonid', async (req, res) => {
    try {
        const lessonId = parseInt(req.params.lessonid);
        if (isNaN(lessonId)) {
            return res.status(400).send('Invalid lesson ID');
        }

        const orders = await db.collection('orders').find({
            lessonIds: lessonId
        }).toArray();

        let enrolment = 0;
        for (const order of orders) {
            enrolment += order.spaces || 0;
        }

        res.json({ lessonId, enrolment });
    } catch (e) {
        console.error(e);
        res.status(500).send('Error fetching enrolment');
    }
});

// GET route to search lessons across multiple attributes (challenge task)
app.get('/search', async (req, res) => {
    try {
        const query = req.query.q;
        if (!query) {
            return res.status(400).send('Search query parameter "q" is required');
        }

        const searchRegex = new RegExp(query, 'i');

        const results = await db.collection('lessons').find({
            $or: [
                { title: searchRegex },
                { subject: searchRegex },
                { location: searchRegex },
                { price: searchRegex },
                { space: searchRegex },
                { instructor: searchRegex },
                { topics: searchRegex }
            ]
        }).toArray();

        res.json(results);
    } catch (e) {
        console.error(e);
        res.status(500).send('Error searching lessons');
    }
});

// GET route to return all instructors (challenge task)
app.get('/instructors', async (req, res) => {
    try {
        const instructorsList = await db.collection('instructors').find({}).toArray();
        res.json(instructorsList);
    } catch (e) {
        console.error(e);
        res.status(500).send('Error fetching instructors');
    }
});

// GET route to return lessons taught by a specific instructor (challenge task)
app.get('/instructors/:instructorId/lessons', async (req, res) => {
    try {
        const instructorId = parseInt(req.params.instructorId);
        if (isNaN(instructorId)) {
            return res.status(400).send('Invalid instructor ID');
        }

        const instructor = await db.collection('instructors').findOne({ id: instructorId });
        if (!instructor) {
            return res.status(404).send('Instructor not found');
        }

        const instructorLessons = await db.collection('lessons').find({
            id: { $in: instructor.lessonIds }
        }).toArray();

        res.json({ instructor, lessons: instructorLessons });
    } catch (e) {
        console.error(e);
        res.status(500).send('Error fetching instructor lessons');
    }
});

// Create a route for the root URL that sends a response indicating that the backend is running
app.get('/', (req, res) => {
    res.send('Backend is running');
});

// Global error-handling middleware (must have 4 parameters)
app.use((err, req, res, next) => {
    console.error(`[${new Date().toISOString()}] Error: ${err.message}`);
    console.error(err.stack);
    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        status: err.status || 500
    });
});

// Start the server and listen on the specified port, logging a message to the server console
async function startServer() {
    try {
        await client.connect();
        console.log('Connected successfully to MongoDB');
        db = client.db('webstore');

        // Sync lessons with the local lessons data (upsert by id — updates existing, inserts if missing)
        for (const lesson of lessons) {
            await db.collection('lessons').updateOne(
                { id: lesson.id },
                { $set: lesson },
                { upsert: true }
            );
        }
        console.log(`Synced ${lessons.length} lessons`);

        // Sync instructors with the local instructors data (upsert by id)
        for (const instructor of instructors) {
            await db.collection('instructors').updateOne(
                { id: instructor.id },
                { $set: instructor },
                { upsert: true }
            );
        }
        console.log(`Synced ${instructors.length} instructors`);

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (e) {
        console.error('Failed to start server:', e);
    }
}

startServer();


