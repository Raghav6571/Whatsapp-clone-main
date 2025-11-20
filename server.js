const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');

app.use(express.static(path.join(__dirname)));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

io.on('connection', (socket) => {
    console.log('A user connected');

    // 1. JOIN ROOM EVENT
    socket.on('join-room', (room) => {
        socket.join(room);
        console.log(`User joined room: ${room}`);
    });

    // 2. SEND MESSAGE EVENT (Targeted)
    socket.on('send-message', (data) => {
        // Send ONLY to people in this specific room (excluding sender)
        socket.to(data.room).emit('receive-message', data);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

http.listen(4000, () => {
    console.log('Server running on http://localhost:4000');
});