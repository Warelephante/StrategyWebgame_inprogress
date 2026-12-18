import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { Server } from "socket.io";
import Player from './player.js';
import Bullet from './bullet.js';
import Tile from './tile.js';
import Nation from './nation.js';
import {House, Tower} from './objects.js';
import Province from './province.js';
import {Unit, Tank, Artillery} from './unit.js';
import Pathfinder from './pathfinder.js';

import cors from "cors";
import axios from "axios";
import dotenv from "dotenv";
import fs from "fs/promises";
import { readdirSync } from "node:fs";
import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
    ListObjectsV2Command
} from "@aws-sdk/client-s3";





async function loadMap(mapName,type="map") {
    if (type == "game") {
      const data = await fs.readFile(`server/games/${mapName}`, "utf8");
      return JSON.parse(data);
    }
    else {
      const data = await fs.readFile(`server/maps/${mapName}`, "utf8");
      return JSON.parse(data);
    }
}




const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const gamesDir = path.join(__dirname, 'games');
const mapsDir = path.join(__dirname, 'maps');

dotenv.config();

const client_cloud = new S3Client({
    region: "auto",

    endpoint:
        `https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,

    credentials: {
        accessKeyId: process.env.R2_KEY,
        secretAccessKey: process.env.R2_SECRET
    }
});



async function saveGame(game,id)
{
    await client_cloud.send(
        new PutObjectCommand({
            Bucket: "games",
            Key: `${id}.json`,
            Body: game,
            ContentType: "application/json"
        })
    );
}

async function loadGame(id)
{
    const response = await client_cloud.send(
    new GetObjectCommand({

        Bucket: "games",

        Key: `${id}`

        })
    );
    const text = await response.Body.transformToString();
    const game = JSON.parse(text);
    return game;
}

const app = express();
const server = http.createServer(app);
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).send("ok");
});

app.post("/exchange", async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ error: "No code provided" });
  }

  try {
    const params = new URLSearchParams();

    params.append("client_id", process.env.DISCORD_CLIENT_ID);
    params.append("client_secret", process.env.DISCORD_CLIENT_SECRET);
    params.append("grant_type", "authorization_code");
    params.append("code", code);
    params.append("redirect_uri", process.env.DISCORD_REDIRECT_URI);

    const response = await axios.post(
      "https://discord.com/api/oauth2/token",
      params,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        }
      }
    );

    res.json({
      access_token: response.data.access_token
    });

  } 
  catch (err) {
  console.log("STATUS:", err.response?.status);
  console.log("DATA:", err.response?.data);
  console.log("MESSAGE:", err.message);

  return res.status(500).json({
    error: err.response?.data || err.message
  });
}
});

//const app = express();


const io = new Server(server, {
  path: "/socket.io",
  cors: {
    origin: "*"
  }
});

function randint(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function get_random(list) {
  const i = randint(0,list.length-1);
  return list.splice(i,1)[0];

}





class server_manager {
  constructor() {
    this.rooms = [];
    this.lobbies = [];
    this.room_infos = [];
    this.lobby_infos = [];
    //this.rooms.push(new room_manager("Room 1",this));
    //this.rooms.push(new room_manager("Room 2",this));
    this.load_games();
    this.guest_num = 0;
    this.maps = [];
    this.load_maps();
    this.ids_to_sockets = {};
    this.lobby = null;
    this.game_ids = [];
    
    
  }

  check_for() {
    if (this.lobby != null) {
      this.load_game(this.lobby);
      this.lobby = null;
    }
  }

  get_socket(id) {
    if (Object.keys(this.ids_to_sockets).includes(id)) {
      return this.ids_to_sockets[id];
    }
  }

  get_map(id) {
    for (const m of this.maps) {
      if (m.id == id) {
        return m;
      }
    }
  }

  make_lobby(owner,data) {


    if (this.game_ids.includes(data.id)) {
      return;
    }
    let l = new lobby(data.id,owner,data.map,this);
    this.lobbies.push(l);
  }

  async construct_game(lobby) {
    let save = {};
    const map = await loadMap(lobby.map+".json");
    save.height = map.height;
    save.width = map.width;
    save.name = lobby.id;
    save.base = lobby.map;
    save.players = lobby.get_ids();
    let layer = [];
    for (let y = 0; y < save.height; y++) {
      for (let x = 0; x < save.width; x++) {
        const frame = map.layers[0].data[x+(y*map.width)];
        layer.push(frame);
      }
    }
    save.layers = [{"data":layer}];
    save.player_colors = {};
    let clrs = map.colors;
    for (const p of save.players) {

      save.player_colors[get_random(clrs)] = p;
    }
    save.houses = [];

   // for (const h of this.houses.sprites) {
    //  save.houses.push([h.tile.x,h.tile.y]);
   // }
    save.player_infos = []
    save.nations = []
    for (const p of lobby.players) {
      save.player_infos.push(p);
    }
    save.bot_colors = {};
    for (const n of map.nations) {
      if (Object.keys(save.player_colors).includes(n.color)) {
        n.type = "player";
        
      }
      else {
        n.type = "bot";
        save.bot_colors[n.color] = [1,1];
      }
      n.at_war = [];
      n.alliances = [];
      n.messages = [];
      save.nations.push(n);
      
    }
    clrs = Object.keys(save.player_colors);
    save.turn_order = [];
    while (clrs.length != 0) {
      save.turn_order.push(get_random(clrs));
    }

    //save.turn_order = this.map.turn_order;
    save.current_turn = save.turn_order[0];

    const jsonString = JSON.stringify(save);
    

// 2. Write the string to a file
    fs.writeFile('server/games/'+lobby.id+'.json', jsonString, 'utf8', (err) => {
        if (err) {
            console.error("An error occurred while writing JSON Object to File.", err);
            return;
        }
        console.log("JSON file has been saved.");
        
    });
    this.lobby = lobby.id;
    



  }

  async load_game(nam) {
      //const filePath = path.join(gamesDir, file);
      
      // Parse the JSON string into an active object for your server
      const gameObj = await loadMap(nam+".json","game");
      console.log(gameObj.players);
      this.rooms.push(new room_manager(gameObj.name,gameObj,this));
  }

  async load_games() {
    
    const files = readdirSync(gamesDir);
    console.log(files);
    for (const file of files) {
        if (path.extname(file) === '.json') {
            //const filePath = path.join(gamesDir, file);
            
            // Parse the JSON string into an active object for your server
            const gameObj = await loadMap(file,"game");
            console.log(gameObj.players);
            this.rooms.push(new room_manager(gameObj.name,gameObj,this));
            this.game_ids.push(gameObj.name);
            
        }
       // break;
    }
    

    /*
    const response = await client_cloud.send(
    new ListObjectsV2Command({
        Bucket: "games"
        })
    );

    for (const fil of response.Contents) {
      const gameObj = await loadGame(fil.Key);
      console.log(gameObj.players);
      this.rooms.push(new room_manager(gameObj.name,gameObj,this));
      this.game_ids.push(gameObj.name);
    } */

  }

  async load_maps() {
    const files = readdirSync(mapsDir);
    console.log(files);
    let mps = [];
    for (const file of files) {
        if (path.extname(file) === '.json') {
            //const filePath = path.join(gamesDir, file);
            
            // Parse the JSON string into an active object for your server
            const gameObj = await loadMap(file);
            this.maps.push({id:gameObj.name,players:gameObj.colors.length})

            //console.log(gameObj.players);
            //this.rooms.push(new room_manager(gameObj.name,gameObj,this));
            
        }
    }
    console.log(this.maps);

  }

  get_room(id) {
    for (let i = 0; i < this.rooms.length; i++) {
      if (this.rooms[i].id == id) {
        return this.rooms[i];
      }
    }
    return undefined;

  }
  get_lobby(id) {
    for (let i = 0; i < this.lobbies.length; i++) {
      if (this.lobbies[i].id == id) {
        return this.lobbies[i];
      }
    }
    return undefined;

  }
}

class lobby {
  constructor(id,owner,map,server_m) {
    this.id = id;
    this.owner = owner;
    this.players = [];
    this.max;
    this.map = map;
    this.server_m = server_m;
    this.server_m.lobby_infos.push({id:this.id,map:this.map});
    console.log({id:this.id,map:this.map});
    this.get_map();
    
  }

  add(i,nam) {
    this.players.push({id:i,name:nam});
  }

  async get_map() {
    const ma = await loadMap(this.map+".json");
    this.max = ma.colors.length;
  }

  get_playernames() {
    let ns = [];
    for (const p of this.players) {
      ns.push(p.name);

    }
    return ns;
  }

  get_ids() {
    let ns = [];
    for (const p of this.players) {
      ns.push(p.id);

    }
    return ns;
  }
}

class room_manager {
    constructor(id,map,server_m) {
        this.id = id;
        this.x = 0;
        this.sprites = new sprite_group();
        this.player_sprites = new sprite_group();
        this.bullets = new sprite_group();
        this.houses = new sprite_group();
        this.units = new sprite_group();
        this.ground = [6,11];
        this.water_mod = Math.floor(5);
        this.tiles = [];
        this.players = [];
        this.sockets_to_ids = {};
        this.connections = [[-1,0],[0,-1],[1,-1],[1,0],[0,1],[-1,1]];
        this.sprite_infos = [];
        this.server_m = server_m;
        this.server_m.room_infos.push({id:this.id});
        this.color_to_frame = {"Red":2,"Yellow":3,"Blue":4};
        this.frame_to_color = {2:"Red",3:"Yellow",4:"Blue"}; 
        this.map = map;
        this.player_infos = this.map.player_infos;
        this.nations = [];
        this.setup();
        this.load_tilemap();
        
        this.current_nat = this.get_nation_from_color(this.map.current_turn);
        this.current_turn = this.current_nat.controller.id;
        this.human_players = this.map.players;
        
        this.path_finder = new Pathfinder(this);
        //console.log(this.path_finder.A_star_search(this.get_tile(0,0),this.get_tile(3,1)));
        //console.log(this.path_finder.search(this.get_tile(4,4),2));
        console.log("ok");
        this.tile_holder = [];
        this.attack_tile_holder = [];
        this.path_holder = null;
        //this.player;
        //let b = new Bullet(100,100,100,300);
        //this.add_to_sprites(b)
        //this.sprites.push(b);
    }

    get_nation_infos(nat=null) {
      let lis = [];
      for (const n of this.nations) {
        if (nat == n) {
          continue;
        }
        if (n.controller == "bot") {
          lis.push({color:n.color,name:"bot",nat_name:n.name});
        }
        else {
          lis.push({color:n.color,name:n.controller.name,nat_name:n.name});
        }
      }
      return lis;
    }

    get_neis(tile) {
      let neis = [];
      for (const c of this.connections) {
        let t = this.get_tile(tile.q+c[0],tile.r+c[1]);
        if (t) {
          neis.push(t);
        }
      }
      return neis;
    }

    get_player_ob(id) {
      for (const p of this.player_infos) {
        if (p.id == id) {
          return p;
        }
      }
    }

    save_game() {
      let save = {};
      save.base = this.map.base;
      save.height = this.map.height;
      save.width = this.map.width;
      save.name = this.id;
      save.players = this.human_players;
      let layer = [];
      for (let y = 0; y < save.height; y++) {
        for (let x = 0; x < save.width; x++) {
          let t = this.get_tile_xy(x,y);
          layer.push(t.frame);
        }
      }
      save.layers = [{"data":layer}];
      save.player_colors = {};
      for (const p of save.players) {
        save.player_colors[this.get_nation_from_playerid(p).color] = p;
      }
      save.houses = [];

      for (const h of this.houses.sprites) {
        save.houses.push([h.tile.x,h.tile.y]);
      }

      save.units = [];

      for (const u of this.units.sprites) {
        save.units.push([u.tile.x,u.tile.y,u.type,u.health]);
      }

      save.player_infos = [];
      save.bot_colors = {};
      save.nations = [];
      for (const n of this.nations) {
        let moneys = []
        for (const p of n.get_ordered_provinces()) {
          moneys.push(p.money);
        }
        
        if (n.controller != "bot") {
          save.player_infos.push(n.controller);
          save.nations.push({"color":n.color,"money":moneys,"type":"player",at_war:n.get_war_colors(),alliances:n.get_ally_colors(),"name":n.name,"messages":n.messages});
        }
        else {
          save.bot_colors[n.color] = n.ai.paras;
          save.nations.push({"color":n.color,"money":moneys,"type":"bot",at_war:n.get_war_colors(),alliances:n.get_ally_colors(),"name":n.name,"messages":n.messages});
        }
      }

      save.turn_order = this.map.turn_order;
      save.current_turn = this.current_nat.color;
      
      const jsonString = JSON.stringify(save,null,2);

      saveGame(jsonString,this.id);

      /*
      const jsonString = JSON.stringify(save,null,2);

// 2. Write the string to a file
      fs.writeFile('server/games/'+this.id+'.json', jsonString, 'utf8', (err) => {
          if (err) {
              console.error("An error occurred while writing JSON Object to File.", err);
              return;
          }
          console.log("JSON file has been saved.");
      }); */
    }

    build_object(til,nat,type) {
      if (til.object == null) {
        let prov = nat.get_province(til);
        if (type == "house") {
          if (prov.money >= House.cost) {
            prov.money -= House.cost;
            new House(til,this);
          }
        }
        if (type == "tower") {
          if (prov.money >= Tower.cost) {
            prov.money -= Tower.cost;
            new Tower(til,this);
          }
        }
        
      }
    }

    update_tils(tils) {
      let update_tiles = [];
      for (const c of tils) {
        update_tiles.push([c.x,c.y,c.frame]);
      }
      io.to(this.id).emit("update_tiles",update_tiles);
      for (const t of update_tiles) {
        this.tilemap.tiles[(t[1]*this.tilemap.width)+t[0]] = t[2];
      }

    }

    shoot_unit(u,t,t2) {

      if (u.tile == t & u.type == "artillery") {
        u.shoot(t2);
        
      }
      this.tile_holder = [];
      this.attack_tile_holder = [];
      this.path_holder = null;

      let ts = [];
      ts.push(t2.cords_xy);

      for (const ti of this.get_neis(t2)) {
        ts.push(ti.cords_xy);
      }


      io.to(this.id).emit("exp",ts);
      return;
    }

    move_unit(u,t,t2) {
      let nat = t.unit.get_nation();
      if (nat.get_relation(t2.nation) == "war") {
        if (t2.unit != null && t.get_dist(t2) == 1) {
          u.attack(t2.unit);
          this.tile_holder = [];
          this.attack_tile_holder = [];
          this.path_holder = null;
          return;
        }
      }
      const target = [t2.x,t2.y];
      let path = [];
      let til = t2.cords;
      if (!this.path_holder.get(til)) {
        this.tile_holder = [];
        this.attack_tile_holder = [];
        this.path_holder = null;
        return;
      }
      
      while(til != t.cords) {
        path.unshift(this.get_tile(til[0],til[1]));
        til = this.get_tile(til[0]+this.path_holder.get(til)[0],til[1]+this.path_holder.get(til)[1]).cords;
      }
      //console.log(path);
      let update_tiles = [];
      for (const c of path) {
        if (nat.can_move(c.nation)) {
          u.move(c);
          
          update_tiles.push([c.x,c.y,c.frame]);
          for (const ti of this.get_neis(c)) {
            if (nat.get_relation(ti.nation) == "war") {
              if (ti.unit != null) {
                u.attack(ti.unit);
                //console.log(ti.unit.health);
                io.to(this.id).emit("update_tiles",update_tiles);
                for (const t of update_tiles) {
                  this.tilemap.tiles[(t[1]*this.tilemap.width)+t[0]] = t[2];
                }
                this.tile_holder = [];
                this.attack_tile_holder = [];
                this.path_holder = null;
                return;
              }
            }
          }
          

        }
      }
      io.to(this.id).emit("update_tiles",update_tiles);
      for (const t of update_tiles) {
        this.tilemap.tiles[(t[1]*this.tilemap.width)+t[0]] = t[2];
      }
      this.tile_holder = [];
      this.attack_tile_holder = [];
      this.path_holder = null;
      /*
      if (this.tile_holder.some(subArray => subArray[0] === target[0] && subArray[1] === target[1])) {
        if (t2.nation == t.nation || t2.nation == null) {
          if (t.unit != null && t2.unit == null) {
            t.unit.move(t2);
            console.log(t2.nation.color);
            io.to(this.id).emit("update_tiles",[[t2.x,t2.y,2]]);
            this.tile_holder = [];
          }
        }
      }
        */
    }

    build_unit(til,nat,type="inf") {
      if (til.unit == null) {
        let prov = nat.get_province(til);
        if (type == "inf") {
          if (prov.money >= Unit.cost) {
            prov.money -= Unit.cost;
            new Unit(til,this);
          }
        }
        else if (type == "tank") {
          if (prov.money >= Tank.cost) {
            prov.money -= Tank.cost;
            new Tank(til,this);
          }
        }
        else if (type == "art") {
          if (prov.money >= Artillery.cost) {
            prov.money -= Artillery.cost;
            new Artillery(til,this);
          }
        }
      }
    }

    remove_socket(id) {
      delete this.sockets_to_ids[id];
      console.log(this.sockets_to_ids);
    }

    get_nation_from_playerid(userid) {
      for (const n of this.nations) {
        if (n.controller.id == userid) {
          return n
        }
      }
    }

    get_socket(id) {
      if (Object.keys(this.sockets_to_ids).includes(id)) {
        return this.sockets_to_ids[id];
      }
      return undefined;
    }

    get_nation_from_color(color) {
      for (const n of this.nations) {
        if (n.color == color) {
          return n
        }
      }
    }

    start_turn() {
      //let n = this.current_nat;
      //console.log(this.current_nat)
      //this.current_nat.get_income();
      this.current_nat.eco_turn();
      this.current_nat.refresh_units();

      if (this.current_nat.controller != "bot") {
        let s = this.get_socket(this.current_turn);
        if (s) {
          io.to(s).emit("money",this.current_nat.provinces[0].money);
          io.to(s).emit("myturn");
        }
       // this.save_game();
      }
      else {
        this.current_nat.ai_turn();
        this.next_turn();
      }

      
    }

    next_turn() {
      this.current_nat.refresh_units();
      this.current_nat.heal_units();
      this.current_nat.discard_deals();
      let c = 0;
      for (const p of this.map.turn_order) {
        if (p == this.current_nat.color) {
          break;
        }
        c++;
      }
      if (c+1 == this.map.turn_order.length) {
        this.current_nat = this.get_nation_from_color(this.map.turn_order[0]);
      }
      else {
        this.current_nat = this.get_nation_from_color(this.map.turn_order[c+1]);
      }
      if (this.current_nat.controller != "bot") {
        this.current_turn = this.current_nat.controller.id;
      }
      else {
        this.current_turn = "bot";
      }
      
      
      this.start_turn();
    }

    setup() {
      for (const n of this.map.nations) {
        if (n.type == "player") {
          let nat = new Nation(n.color,n.name,this.get_player_ob(this.map.player_colors[n.color]),n.money,this);
        }
        else {
          let nat = new Nation(n.color,n.name,"bot",n.money,this);
          nat.set_ai(this.map.bot_colors[nat.color]);
        }
        
      }

      for (const n of this.map.nations) {
        this.get_nation_from_color(n.color).set_relations(n.at_war);
      }


    }

    get_tilemap() {
      let i = 0;
      for (const t of this.tiles) {
        if (t.type != "water") {
          if (this.tilemap.tiles[(t[1]*this.tilemap.width)+t[0]] != t.frame) {
            this.tilemap.tiles[(t[1]*this.tilemap.width)+t[0]] = t.frame;
            //console.log("changd")
          }
        }
      } 
    }

    load_tilemap() {
      //this.map = await loadMap("un2.json");
      const tiles = this.map.layers.at(0);
      this.tilemap = {tiles:tiles.data,width:this.map.width,height:this.map.height};
      for (let col = 0; col < this.tilemap.width; col++){
        for (let row = 0; row < this.tilemap.height; row++){
          const frame = tiles.data[col+(row*this.map.width)];
          let type = "ground";
          if ((frame % this.water_mod) == 0) {
            type = "water";
          }
          let til = new Tile(col,row-Math.floor(col/2),type,null,frame,this);
          this.tiles.push(til);
          if (type == "ground") {
            if (this.ground.includes(frame) == false) {
              let n = this.get_nation_from_color(this.frame_to_color[frame]);
              n.add_tile(til);
            }
            //til.nation = n;
          }
          
        }
      }
      //this.get_tile(1,0);
      //this.get_tile(2,-1);
      for (const cords of this.map.houses) {
        const t = this.get_tile_xy(cords[0],cords[1]);
        let h = new House(t,this);
      }

      for (const cords of this.map.units) {
        const t = this.get_tile_xy(cords[0],cords[1]);
        if (cords[2] == "inf") {
          let u = new Unit(t,this);
          u.health = cords[3];
        }
        else if (cords[2] == "tank") {
          let u = new Tank(t,this);
          u.health = cords[3];
        }
        else if (cords[2] == "artillery") {
          let u = new Artillery(t,this);
          u.health = cords[3];
        }

      }

      for (const n of this.nations) {
        let provs = n.get_ordered_provinces();
        for (let i = 0; i < n.provinces.length; i++) {
          
          provs[i].money = n.money_list[i];
        }
      }

      

    }

    randint(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    get_tile(q,r) {
      for (const t of this.tiles) {
        if (t.q == q && t.r == r) {
          //console.log(t.type);
          return t;
        }
      }
      
      //console.log("complete");
    }

    get_tile_xy(x,y) {
      let q = x;
      let r = y-Math.floor(x/2);
      for (const t of this.tiles) {
        if (t.q == q && t.r == r) {
          return(t);
        }
      }
      
    }

    get_moveable(unit) {
      this.attack_tile_holder = [];

      let unit_nat = unit.get_nation();
      
      let allowed = [unit_nat,null];
      for (const n of unit_nat.at_war) {
        allowed.push(n);
      }
      let m = null;
      if (unit.realm == "ground") {
        m = this.path_finder.search(unit.tile,unit.movement,allowed);
      }
      else {
        m = this.path_finder.search(unit.tile,unit.movement,allowed,["water","ground"],true,false);
      }
      
      //console.log(unit.tile);
      //console.log()
      let tils = Array.from(m.keys());
      let moveables = [];
      for (const t of tils) {
        const til = this.get_tile(t[0],t[1]);
        moveables.push([til.x,til.y]);
        for (const next of this.get_neis(til)) {
          if (unit_nat.get_relation(next.nation) == "war") {
            if (next.unit != null) {
              this.attack_tile_holder.push([til.x,til.y]);
              break;

            }
          }
        }
      }
      for (const next of this.get_neis(unit.tile)) {
        if (unit_nat.get_relation(next.nation) == "war") {
          if (next.unit != null) {
            this.attack_tile_holder.push([next.x,next.y]);
            

          }
        }
      }
      this.path_holder = m;

      return moveables;

    }

    get_artilley_fireable(unit) {

      let unit_nat = unit.get_nation();
      
      let allowed = [unit_nat,null];
      for (const n of unit_nat.at_war) {
        allowed.push(n);
      }
      let m = this.path_finder.search(unit.tile,unit.max_range,[null],["water","ground"],false,true,true,true);

      
      //console.log(unit.tile);
      //console.log()
      let tils = Array.from(m.keys());
      let moveables = [];
      for (const t of tils) {
        const til = this.get_tile(t[0],t[1]);
        if (unit.tile.get_dist(til) >= unit.min_range) {
          moveables.push([til.x,til.y]);
        }
        
       
      }
      this.path_holder = m;

      return moveables;

    }

    accept_deal(de,user_nat,other_nat) {
      for (const u of de.this_side) {
        if (u.type == 'money') {
          let m = u.amount;
          for (const p of user_nat.get_ordered_provinces()) {
            if (p.money > m) {
              p.money -= m
            }
            else {
              m -= p.money-1;
              p.money = 1;
            }
          }
          other_nat.recieve_money(u.amount);
        }
        if (u.type == "land") {
          let tile_holder = [];
          for (const t of u.tiles) {
            let til = this.get_tile_xy(t[0],t[1]);
            tile_holder.push(til);
            other_nat.add_tile(til);
          }
          this.update_tils(tile_holder);
        }
        if (u.type == "war") {
          user_nat.declare_war(this.get_nation_from_color(u.target));
        }
        if (u.type == "peace") {
          user_nat.make_peace(other_nat);
        }
        if (u.type == "ally") {
          user_nat.make_ally(other_nat);
        }

      }
      for (const u of de.other_side) {
        if (u.type == 'money') {
          let m = u.amount;
          for (const p of other_nat.get_ordered_provinces()) {
            if (p.money > m) {
              p.money -= m
            }
            else {
              m -= p.money-1;
              p.money = 1;
            }
          }
          user_nat.recieve_money(u.amount);
        }
        if (u.type == "land") {
          let tile_holder = [];
          for (const t of u.tiles) {
            let til = this.get_tile_xy(t[0],t[1]);
            tile_holder.push(til);
            user_nat.add_tile(til);
          }
          this.update_tils(tile_holder);
        }
        if (u.type == "war") {
          other_nat.declare_war(this.get_nation_from_color(u.target));
        }
        if (u.type == "peace") {
          other_nat.make_peace(user_nat);
        }
        if (u.type == "ally") {
          other_nat.make_ally(user_nat);
        }

        }
      
      let index = user_nat.get_index(de);
      user_nat.remove_message(user_nat.messages[index]);
    }

    verify_deal(de,user_nat,other_nat) {
      let worked = true;
      for (const u of de.this_side) {
        if (u.type == "land") {
          for (const t of u.tiles) {
            if (this.get_tile_xy(t[0],t[1]).nation != user_nat) {
              worked = false;
              break;
            } 
          }
        }
        if (u.type == "war") {
          let rel = user_nat.get_relation(this.get_nation_from_color(u.target));
          if (rel != "nuetral" && rel != "war") {
            worked = false;
            break;
          }
        }
        if (u.type == "ally") {
          let rel = user_nat.get_relation(this.get_nation_from_color(u.target));
          if (rel != "nuetral") {
            worked = false;
            break;
          }
        }
        if (u.type == "money") {
          if (user_nat.get_total_money() < u.amount) {
            worked = false;
            break;
          }
        }
      }
      for (const u of de.other_side) {
        if (u.type == "land") {
          for (const t of u.tiles) {
            if (this.get_tile_xy(t[0],t[1]).nation != other_nat) {
              worked = false;
              break;
            } 
          }
        }
        if (u.type == "war") {
          let rel = other_nat.get_relation(this.get_nation_from_color(u.target));
          if (rel != "nuetral" && rel != "war") {
            worked = false;
            break;
          }
        }
        if (u.type == "ally") {
          let rel = other_nat.get_relation(this.get_nation_from_color(u.target));
          if (rel != "nuetral") {
            worked = false;
            break;
          }
        }
        if (u.type == "money") {
          if (other_nat.get_total_money() < u.amount) {
            worked = false;
            break;
          }
        }
        
      }
      return worked;

    }
    

    get_player(id) {
      for (let i = 0; i < this.players.length; i++) {
        if (this.players[i].player_id == id) {
          return this.players[i];
        }
      }
      return undefined;
    }

    remove_player(id) {
      for (let i = 0; i < this.players.length; i++) {
        if (this.players[i].player_id == id) {
          this.players.splice(i,1);
        }
      }
    }

}

class sprite_group {
    constructor() {
        this.sprites = [];
        this.infos = [];
    }

    group_collide(group) {
      let collides = [];
      for (const s1 of this.sprites) {
        for (const s2 of group.sprites) {
          if ((s1.x+(s1.width/2) >= s2.x-(s2.width/2)) && (s1.x-(s1.width/2) <= s2.x+(s2.width/2))) {
            if ((s1.y+(s1.height/2) >= s2.y-(s2.height/2)) && (s1.y-(s1.height/2) <= s2.y+(s2.height/2))) {
              collides.push([s1,s2]);

            }
          }
        }
      }
      return collides;
    }


    update(delta) {
        for (let i = 0; i < this.sprites.length; i++ ){
            this.sprites[i].update(delta);
            
        }

        this.infos = [];
        for (let i = 0; i < this.sprites.length; i++ ){
            this.update_object(i,this.sprites[i]);
            
        }
    }

    add(i) {
      this.sprites.push(i)
      let o = i.get_info();
      this.infos.push(o);

    }

    remove(s) {
      for (let i = 0; i < this.sprites.length; i++) {
        if (this.sprites[i] === s) {
          this.sprites.splice(i,1);
          this.infos.splice(i,1);
          //this,sprit
          break;
        }
      }

    }
    update_object(n,i) {
      let o = i.get_info();
      this.infos[n] = o;
    }

}

let server_m = new server_manager();


let gameState = {
  ball: { x: 400, y: 300, vx: 3, vy: 3 },
  paddles: {
    p1: { y: 250 },
    p2: { y: 250 }
  }
};

io.on("connection", (socket) => {
  socket.roomid = null;

  socket.on("getid", () => {
    socket.emit("id",server_m.guest_num);
    socket.player_id = String(server_m.guest_num);
    socket.player_name = "Guest"+String(server_m.guest_num+1);
    server_m.guest_num++;
    server_m.ids_to_sockets[socket.player_id] = socket;
    
  });

  socket.on("setup", () => {
    let room = server_m.get_room(socket.roomid);
    if (room.get_nation_from_playerid(socket.player_id)) {
      socket.emit("money",room.get_nation_from_playerid(socket.player_id).provinces[0].money);
    }
    
    socket.emit("curTurn",{id:room.current_turn,name:room.current_nat.controller.name});
    if (room.current_turn == socket.player_id) {
      //socket.emit("myturn");
      console.log("MYTURN");
    }
    
  });

  socket.on("clientready", () => {
    let room = server_m.get_room(socket.roomid);
    if (room.current_turn == socket.player_id) {
      socket.emit("myturn",House.cost);
    }
  });

  socket.on("getrooms", () => {
    server_m.check_for();
    console.log("working");
    socket.emit("rooms",server_m.room_infos);
  });

  socket.on("getlobbies", () => {
    
    socket.emit("lobbies",server_m.lobby_infos);

  });

  socket.on("join_lobby", (id) => {
    let l = server_m.get_lobby(id);
    if (l) {
      l.add(socket.player_id,socket.player_name);
      for (const i of l.get_ids()) {
        if (i != id) {
          const s = server_m.get_socket(i);
          s.emit("lobby_update");
        }
      
      }

    }
    
  });


  socket.on("getlobby", (id) => {
    let l = server_m.get_lobby(id);
    let full = false;
    if (l.players.length >= l.max) {
      full = true;
    }
    socket.emit("lobby",{name:l.id,players:l.get_playernames(),owner:l.owner.name,in_lobby:l.get_ids().includes(socket.player_id),is_owner:l.owner.id == socket.player_id},full);
  });

  socket.on("start_game", (id) => {
    let l = server_m.get_lobby(id);
    server_m.construct_game(l);
  });

  socket.on("getmaps", () => {
    console.log(server_m.maps);
    socket.emit("maps",server_m.maps);
  });

  socket.on("construct_lobby", (data) => {
    server_m.make_lobby({id:socket.player_id,name:socket.player_name},data);
  });

  socket.on("EndTurn" , () => {
    let room = server_m.get_room(socket.roomid);
    if (socket.player_id == room.current_turn) {
      room.next_turn();
      io.to(room.id).emit("curTurn",{id:room.current_turn,name:room.current_nat.controller.name});
      socket.emit("clr");
    }
  });

  socket.on("getmap", () => {
    console.log("working");
    let room = server_m.get_room(socket.roomid);
    room.get_tilemap();
    socket.emit("tilemap",room.tilemap,room.map.base);
  });

  socket.on("join_room", (id) => {
    console.log("Player connected:", socket.id);
    let room = server_m.get_room(id);
    let p = new Player(100,100,socket.id,room);
    //game_m.sprites.add(p);
    room.players.push(p);
    socket.roomid = id;
    socket.join(id);
    //room.sockets_to_ids.push({[socket.player_id]:socket.id});
    room.sockets_to_ids[socket.player_id] = socket.id;
    //socket.emit("money",room.get_nation_from_playerid(socket.player_id).money);
    
  });

  socket.on("leave_room", (id) => {
    console.log('Player disconnected:', socket.id);
    let r = server_m.get_room(socket.roomid);
    let p = server_m.get_room(socket.roomid).get_player(socket.id);
    p.kill();
    r.remove_player(socket.id);
    r.remove_socket(socket.player_id);
    socket.leave(r.id);
    socket.roomid = null;
  });

  socket.on("w", (data) => {
    let p = server_m.get_room(socket.roomid).get_player(socket.id);
    p.dy = -80;
  });

  socket.on("d", (data) => {
    let p = server_m.get_room(socket.roomid).get_player(socket.id);
    p.dx = 80;
  });

  socket.on("s", (data) => {
    let p = server_m.get_room(socket.roomid).get_player(socket.id);
    p.dy = 80;
  });

  socket.on("a", (data) => {
    let p = server_m.get_room(socket.roomid).get_player(socket.id);
    p.dx = -80;
  });

  socket.on("click", (data) => {
    let p = server_m.get_room(socket.roomid).get_player(socket.id);

    let b = new Bullet(p.x,p.y,data[0],data[1],socket.id,server_m.get_room(socket.roomid));
    //game_m.sprites.add(b);
    setTimeout(() => {  
        b.kill();
        b = undefined;
    }, 3000); 
  });

  socket.on("getnation_infos", () => {
    let room = server_m.get_room(socket.roomid);
    let infos = room.get_nation_infos(room.get_nation_from_playerid(socket.player_id));
    for (const i of infos) {
      i.relation = room.get_nation_from_playerid(socket.player_id).get_relation(room.get_nation_from_color(i.color));
    }
    socket.emit("nation_infos",infos);

  });

  socket.on("get_warables", (color) => {
    let room = server_m.get_room(socket.roomid);
    let infos = [];
    let nat = room.get_nation_from_color(color)
    for (const n of room.nations) {
      if (nat.get_relation(n) == "nuetral" && nat != n) {
        infos.push(n.get_info());
      }
      
    }
    socket.emit("warables",infos);

  });

  socket.on("getmessage_infos", () => {
    let room = server_m.get_room(socket.roomid);
    let infos = room.get_nation_from_playerid(socket.player_id).messages;
    let inde = 0
    for (const i of infos) {
      i.index = inde;
      inde++;
    }
    socket.emit("message_infos",infos);

  });

  socket.on("get1message_info", (index) => {
    let room = server_m.get_room(socket.roomid);
    console.log(index);
    let nat = room.get_nation_from_playerid(socket.player_id);
    let info = nat.messages[index];
    info.sender.nat_name = room.get_nation_from_color(info.sender.color).name;
    console.log(info);
    socket.emit("1message_info",info);
    
    if (info.type == "text") {
      nat.remove_message(nat.messages[index]);
    }


  });

  socket.on("refuse_deal", (index) => {
    let room = server_m.get_room(socket.roomid);
    let user_nat = room.get_nation_from_playerid(socket.player_id);
    user_nat.remove_message(user_nat.messages[index]);

  });

  socket.on("accept_deal", (index) => {
    let room = server_m.get_room(socket.roomid);
    console.log(index);
    let user_nat = room.get_nation_from_playerid(socket.player_id);
    let de = user_nat.messages[index];
    let other_nat = room.get_nation_from_color(de.sender.color);
    let worked = true;
    for (const u of de.this_side) {
      if (u.type == "land") {
        for (const t of u.tiles) {
          if (room.get_tile_xy(t[0],t[1]).nation != user_nat) {
            worked = false;
            break;
          } 
        }
      }
      if (u.type == "war") {
        let rel = user_nat.get_relation(room.get_nation_from_color(u.target));
        if (rel != "nuetral" && rel != "war") {
          worked = false;
          break;
        }
      }
      if (u.type == "ally") {
        let rel = user_nat.get_relation(room.get_nation_from_color(u.target));
        if (rel != "nuetral") {
          worked = false;
          break;
        }
      }
      if (u.type == "money") {
        if (user_nat.get_total_money() < u.amount) {
          worked = false;
          break;
        }
      }
    }
    for (const u of de.other_side) {
      if (u.type == "land") {
        for (const t of u.tiles) {
          if (room.get_tile_xy(t[0],t[1]).nation != other_nat) {
            worked = false;
            break;
          } 
        }
      }
      if (u.type == "war") {
        let rel = other_nat.get_relation(room.get_nation_from_color(u.target));
        if (rel != "nuetral" && rel != "war") {
          worked = false;
          break;
        }
      }
      if (u.type == "ally") {
        let rel = other_nat.get_relation(room.get_nation_from_color(u.target));
        if (rel != "nuetral") {
          worked = false;
          break;
        }
      }
      if (u.type == "money") {
        if (other_nat.get_total_money() < u.amount) {
          worked = false;
          break;
        }
      }
      
    }
    console.log(worked);
    if (worked) {
      for (const u of de.this_side) {
        if (u.type == 'money') {
          let m = u.amount;
          for (const p of user_nat.get_ordered_provinces()) {
            if (p.money > m) {
              p.money -= m
            }
            else {
              m -= p.money-1;
              p.money = 1;
            }
          }
          other_nat.recieve_money(u.amount);
        }
        if (u.type == "land") {
          let tile_holder = [];
          for (const t of u.tiles) {
            let til = room.get_tile_xy(t[0],t[1]);
            tile_holder.push(til);
            other_nat.add_tile(til);
          }
          room.update_tils(tile_holder);
        }
        if (u.type == "war") {
          user_nat.declare_war(room.get_nation_from_color(u.target));
        }
        if (u.type == "peace") {
          user_nat.make_peace(other_nat);
        }
        if (u.type == "ally") {
          user_nat.make_ally(other_nat);
        }

      }
      for (const u of de.other_side) {
        if (u.type == 'money') {
          let m = u.amount;
          for (const p of other_nat.get_ordered_provinces()) {
            if (p.money > m) {
              p.money -= m
            }
            else {
              m -= p.money-1;
              p.money = 1;
            }
          }
          user_nat.recieve_money(u.amount);
        }
        if (u.type == "land") {
          let tile_holder = [];
          for (const t of u.tiles) {
            let til = room.get_tile_xy(t[0],t[1]);
            tile_holder.push(til);
            user_nat.add_tile(til);
          }
          room.update_tils(tile_holder);
        }
        if (u.type == "war") {
          other_nat.declare_war(room.get_nation_from_color(u.target));
        }
        if (u.type == "peace") {
          other_nat.make_peace(user_nat);
        }
        if (u.type == "ally") {
          other_nat.make_ally(user_nat);
        }

      }
    }
    socket.emit("money",user_nat.get_ordered_provinces()[0].money);
    user_nat.remove_message(user_nat.messages[index]);


  });

  socket.on("war", (color) => {
    let room = server_m.get_room(socket.roomid);
    room.get_nation_from_playerid(socket.player_id).declare_war(room.get_nation_from_color(color));

  });

  socket.on("get1nation_info", (color) => {
    let room = server_m.get_room(socket.roomid);
    let info = room.get_nation_from_color(color).get_info();
    info.relation = room.get_nation_from_playerid(socket.player_id).get_relation(room.get_nation_from_color(color));
    socket.emit("1nation_info",info);

  });

  socket.on("get_relations", (color) => {
    let room = server_m.get_room(socket.roomid);
    let nat = room.get_nation_from_color(color);
    let info = [];
    for (const n of room.nations) {
      if (n != nat) {
        info.push({color:n.color,nat_name:n.name,relation:nat.get_relation(n)});

      }
    }
    socket.emit("relations",info);

  });

  socket.on("send_letter", (color,text) => {
    let room = server_m.get_room(socket.roomid);

    let sen_nat = room.get_nation_from_playerid(socket.player_id);
    let rec_nat = room.get_nation_from_color(color);
    let letter = {type:"text",sender:{color:sen_nat.color},nat_name:sen_nat.name,content:text};
    rec_nat.messages.push(letter);

  });


  socket.on("get_self_info", () => {
    let room = server_m.get_room(socket.roomid);
    let info = room.get_nation_from_playerid(socket.player_id).get_info();
    socket.emit("self_info",info);

  });

  socket.on("deal", (user,other,other_color) => {
    let room = server_m.get_room(socket.roomid);
    let user_nat = room.get_nation_from_playerid(socket.player_id);
    let other_nat = room.get_nation_from_color(other_color);
    let worked = true;

    for (const u of user) {
      if (u.type == "land") {
        for (const t of u.tiles) {
          if (room.get_tile_xy(t[0],t[1]).nation != user_nat) {
            worked = false;
            break;
          } 
        }
      }
      if (u.type == "war") {
        let rel = user_nat.get_relation(room.get_nation_from_color(u.target));
        if (rel != "nuetral" && rel != "war") {
          worked = false;
          break;
        }
      }
    }
    for (const u of other) {
      if (u.type == "land") {
        for (const t of u.tiles) {
          if (room.get_tile_xy(t[0],t[1]).nation != other_nat) {
            worked = false;
            break;
          } 
        }
      }
      if (u.type == "war") {
        let rel = other_nat.get_relation(room.get_nation_from_color(u.target));
        if (rel != "nuetral" && rel != "war") {
          worked = false;
          break;
        }
      }
    }
    console.log(worked);
    if (worked) {
      let deal = {type:"deal",sender:{color:user_nat.color},this_side:other,other_side:user};
      for (const m of other_nat.messages) {
        if (m.sender.color == user_nat.color) {
          other_nat.remove_message(m);
          break;
        }
      }
      other_nat.messages.push(deal);
    }

  });

  socket.on("build_object", (data,type) => {
    
    let room = server_m.get_room(socket.roomid);
    let t = room.get_tile_xy(data[0],data[1]);
    let nat = room.get_nation_from_playerid(socket.player_id);
    //new House(t,room);
    //console.log(t.nation.color);
    //console.log(room.get_nation_from_playerid(socket.player_id).color);
    if (socket.player_id == room.current_turn) {
      if (t.nation == nat) {
        room.build_object(t,room.get_nation_from_playerid(socket.player_id),type);
        console.log("reached");
        socket.emit("money",room.get_nation_from_playerid(socket.player_id).get_province(t).money);
      }
      else {
        socket.emit("normalizee");
      }
    }

  });

  socket.on("build_unit", (data) => {
    
    let room = server_m.get_room(socket.roomid);
    let t = room.get_tile_xy(data[0],data[1]);
    let nat = room.get_nation_from_playerid(socket.player_id);
    //new House(t,room);
    //console.log(t.nation.color);
    //console.log(room.get_nation_from_playerid(socket.player_id).color);
    if (socket.player_id == room.current_turn) {
      if (t.nation == nat) {
        room.build_unit(t,room.get_nation_from_playerid(socket.player_id));
        console.log("reached");
        socket.emit("money",room.get_nation_from_playerid(socket.player_id).get_province(t).money);
      }
      else {
        socket.emit("normalizee");
      }
    }
  });

  socket.on("normal_click", (data) => {
   
    let room = server_m.get_room(socket.roomid);
    let t = room.get_tile_xy(data[0],data[1]);
    let user_nat = room.get_nation_from_playerid(socket.player_id);
    if (socket.player_id == room.current_turn) {
      if (t.nation == user_nat) {
        if (t.unit != null && t.unit.movement > 0) {
          room.tile_holder = room.get_moveable(t.unit);
          socket.emit("selected_unit",data,room.tile_holder,room.attack_tile_holder);
          console.log("selected unit");
          
        }
        socket.emit("money",user_nat.get_province(t).money);
        //room.build_unit(t,user_nat);
        //console.log("reached");
        
      }
      else if (t.unit) {
        if (t.unit.nation == user_nat.color) {
          room.tile_holder = room.get_moveable(t.unit);
          socket.emit("selected_unit",data,room.tile_holder,room.attack_tile_holder);
          console.log("selected unit");

        }
      }
    }
  });

  socket.on("move_unit", (from,to) => {
    let room = server_m.get_room(socket.roomid);
    let t = room.get_tile_xy(from[0],from[1]);
    let t2 = room.get_tile_xy(to[0],to[1]);
    let user_nat = room.get_nation_from_playerid(socket.player_id);
    if (socket.player_id == room.current_turn && t != t2) {
        if (t.nation == user_nat) {
          room.move_unit(t.unit,t,t2);
        }
        else if (t.unit) {
          if (t.unit.color == user_nat.color) {
            room.move_unit(t.unit,t,t2);
          }
        }
        
        //console.log(room.get_nation_from_color("Yellow").get_ordered_provinces());
        //console.log(room.path_finder.search_province(t2,[room.get_nation_from_color("Red")]).length)
        //room.build_unit(t,room.get_nation_from_playerid(socket.player_id));
      
    }
    if (socket.player_id == room.current_turn && t == t2) {
      if (t.nation == user_nat) {
          if (t.unit) {
            if (t.unit.type == "artillery") {
              room.tile_holder = room.get_artilley_fireable(t.unit);
              socket.emit("selected_artillery",from,room.tile_holder);
            }
          }
      }
    }
  });

  socket.on("shoot_unit", (from,to) => {
    let room = server_m.get_room(socket.roomid);
    let t = room.get_tile_xy(from[0],from[1]);
    let t2 = room.get_tile_xy(to[0],to[1]);
    let user_nat = room.get_nation_from_playerid(socket.player_id);
    if (socket.player_id == room.current_turn && t != t2) {
        if (t.nation == user_nat) {
          room.shoot_unit(t.unit,t,t2);
        }
        else if (t.unit) {
          if (t.unit.color == user_nat.color) {
            room.shoot_unit(t.unit,t,t2);
          }
        }
        
        //console.log(room.get_nation_from_color("Yellow").get_ordered_provinces());
        //console.log(room.path_finder.search_province(t2,[room.get_nation_from_color("Red")]).length)
        //room.build_unit(t,room.get_nation_from_playerid(socket.player_id));
      
    }
    
  });


  socket.on("test", (msg) => {
    console.log("Got message:", msg);
  });

  
  socket.on('disconnect', () => {
      console.log('Player disconnected:', socket.id);
      if (socket.roomid != null) {
        let r = server_m.get_room(socket.roomid)
        let p = server_m.get_room(socket.roomid).get_player(socket.id);
        p.kill();
        r.remove_player(socket.id);
        r.remove_socket(socket.player_id);
        socket.leave(r.id);
        socket.roomid = null;
      }
      //game_m.get_player(socket.id).kill();
      //game_m.remove_player(socket.id);
      
      // 1. Remove player from server data structure
      //delete players[socket.id];
      
      // 2. Broadcast to all clients to remove this player
      io.emit('playerDisconnected', socket.id);
  }); 
});

let lastTime = Date.now();

setInterval(() => {
  const now = Date.now();
  const delta = (now - lastTime) / 1000;
  lastTime = now;

  for (const r of server_m.rooms) {
    r.sprites.update(delta);
    let c = r.player_sprites.group_collide(r.bullets);
  
    for (const col of c) {
      if (col[0].player_id != col[1].sender) {
        io.to(col[1].sender).emit('score_inc');
        col[1].kill();
        //console.log(c);
      }
    }
    io.to(r.id).emit("state", r.sprites.infos);
    io.to(r.id).emit("update_health");

  }
  //io.emit("state", game_m.sprites.infos);
}, 1000 / 30);

//server.listen(3000, () => {
  //console.log("Server running on port 3000");
//});

const clientPath = path.join(__dirname, "../client/dist");

app.use(express.static(clientPath));

app.use((req, res) => {
  res.sendFile(path.join(clientPath, "index.html"));
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


//const port = process.env.PORT || 10000;
//server.listen(port, '0.0.0.0', () => {
  //console.log(`Server running oon port ${port}`);
//});
