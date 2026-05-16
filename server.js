const express = require("express");
const multer = require("multer");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();

const server = http.createServer(app);

const io = new Server(server,{
cors:{
origin:"*"
}
});

const userRooms = {};

const roomUsers = {};

app.use(cors());

app.use(
"/uploads",
express.static("uploads")
);

/* STORAGE */

const storage =
multer.diskStorage({

destination:(req,file,cb)=>{

cb(null,"uploads/");

},

filename:(req,file,cb)=>{

cb(
null,
Date.now() +
"-" +
file.originalname
);

}

});

const upload =
multer({
storage
});

/* SONG UPLOAD API */

app.post(
"/upload",
upload.single("song"),
(req,res)=>{

res.json({

success:true,

message:"Song Uploaded",

songUrl:
`${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`

});

}
);

/* SOCKET */

io.on(
"connection",
(socket)=>{

console.log(
"User Connected:",
socket.id
);

socket.on(
"join-room",
(roomId)=>{

    if(
roomUsers[roomId] >= 2
){

socket.emit(
"player-update",
{
type:"room-full"
}
);

return;

}

socket.join(roomId);

if(!roomUsers[roomId]){

roomUsers[roomId] = 0;

}

roomUsers[roomId]++;

userRooms[socket.id] =
roomId;

console.log(
"Joined Room:",
roomId
);

});

socket.on(
"sync-player",
(data)=>{

io.to(data.roomId)
.emit(
"player-update",
data
);

});

socket.on(
"leave-room",
(roomId)=>{

    if(roomUsers[roomId]){

roomUsers[roomId]--;

if(roomUsers[roomId] <= 0){

delete roomUsers[roomId];

console.log(
"Room Deleted:",
roomId
);

}

}

socket.leave(roomId);

socket.to(roomId).emit(
"player-update",
{

type:"user-left"

}
);

});

socket.on(
"disconnect",
()=>{

const roomId =
userRooms[socket.id];

if(roomId){

    if(roomUsers[roomId]){

roomUsers[roomId]--;

if(roomUsers[roomId] <= 0){

delete roomUsers[roomId];

console.log(
"Room Deleted:",
roomId
);

}

}

socket.to(roomId).emit(
"player-update",
{

type:"user-left"

}
);

delete userRooms[socket.id];

}

console.log(
"User Disconnected"
);

});

/* START SERVER */
});
const PORT =
process.env.PORT || 3000;

server.listen(
PORT,
()=>{

console.log(
`🔥 Server Running On Port ${PORT}`
);

});