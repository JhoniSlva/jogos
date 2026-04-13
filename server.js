const express = require("express");
const http = require("http");
const socketIO = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static(__dirname));

app.get("/", (_, res) => {
  res.sendFile(__dirname + "/index.html");
});
app.get("/kart", (_, res) => {
  res.sendFile(__dirname + "/kart.html");
});
app.get("/worms", (_, res) => {
  res.sendFile(__dirname + "/worms.html");
});
app.get("/battle", (_, res) => {
  res.sendFile(__dirname + "/battleRoyale.html");
});
app.get("/fps", (_, res) => {
  res.sendFile(__dirname + "/fps.html");
});
// 👇 IMPORTS
const kartGame = require("./kartGame");
const wormsGame = require("./wormsGame");
const battleRoyaleGame = require("./battleRoyaleGame");
const fpsGame = require("./fpsGame");
// 👇 CRIA PRIMEIRO
const games = {};

// 👇 DEPOIS USA
games.kart = kartGame(io);
games.worms = wormsGame(io);
games.battle = battleRoyaleGame(io);
games.fps = fpsGame(io);
io.on("connection", (socket) => {

  socket.on("joinGame", (gameName) => {

    if(games[gameName]){

      socket.game = gameName;

      games[gameName].addPlayer(socket);

      console.log("Entrou no jogo:", gameName);

    }

  });
  
});

server.listen(8080, () => {
  console.log("🔥 Server rodando");
});