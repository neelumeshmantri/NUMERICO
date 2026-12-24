# Numerico online (2 players)

Run locally:   npm install && npm start     then open http://localhost:3000
Two devices on the same Wi-Fi: open http://<your-computer-ip>:3000 on both.
Deploy: any host that runs Node.js and supports WebSockets. Build command `npm install`, start command `npm start`. The host provides PORT automatically.

Structure: public/engine.js holds all rules and is shared by the server (checks every move) and the browser (display only). server.js handles rooms, quick match and moves.
Not yet built: reconnecting after a dropped connection, accounts, chat, a computer opponent.
