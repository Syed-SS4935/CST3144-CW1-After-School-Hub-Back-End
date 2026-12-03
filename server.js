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

// Lesson data synced from frontend lessons.js (all fields: id, title, subject, space, etc.)
const lessons = require('./lessons');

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

// Create a route for the root URL that sends a response indicating that the backend is running
app.get('/', (req, res) => {
    res.send('Backend is running');
});

// Start the server and listen on the specified port, logging a message to the console when the server is running
async function startServer() {
    try {
        await client.connect();
        console.log('Connected successfully to MongoDB');
        db = client.db('webstore');

        // Sync lessons with frontend data (upsert by id — updates existing, inserts if missing)
        for (const lesson of lessons) {
            await db.collection('lessons').updateOne(
                { id: lesson.id },
                { $set: lesson },
                { upsert: true }
            );
        }
        console.log(`Synced ${lessons.length} lessons`);

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (e) {
        console.error('Failed to start server:', e);
    }
}

startServer();
