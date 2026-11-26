// Create constants for required modules
const express = require('express');

// Create an instance of the express application
const app = express();
const PORT = process.env.PORT || 3000;

// Create a middleware get route for the root URL that sends a response indicating that the backend is running
app.get('/', (req, res) => {
    res.send('Backend is running');
});

// Start the server and listen on the specified port, logging a message to the console when the server is running
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
