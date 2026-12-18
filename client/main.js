import Phaser from "phaser";

import { io } from "socket.io-client";

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function authenticateWithTimeout(timeout = 5000) {
  return Promise.race([
    authenticateDiscord(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Auth timeout")), timeout)
    )
  ]);
}

const color_to_rgb = {Red:[236,28,36],Yellow:[255,242,0],Blue:[10,153,216]};

await sleep(1000);

const socket = io(window.location.origin, {
  path: "/socket.io",
  transports: ["websocket"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000
});

//const socket = io(window.location.origin, {
 // path: '/server/socket.io',
  //transports: ["polling", "websocket"
//});
//const socket = io("https://bite-wallpaper-diabetes-cas.trycloudflare.com", {
  //transports: ["websocket"]
//});


socket.on("connect", () => {
  socket.emit("test", "hello from client");
});


import { DiscordSDK } from "@discord/embedded-app-sdk";
import { authenticateDiscord } from "./auth";

const isDiscordActivity =
  window.location.hostname.includes("discordsays.com");

await sleep(1000);
let id = 0;
let name = ""

if (isDiscordActivity) {
    try {
      const user = await authenticateDiscord();
      console.log("HELLLLOOOOOOOOOOOOOOOOOOOOOOOOOOOOOO");
      console.log(user.username);
    }
    catch {
      console.log("Guest");
    }
}
else {
  console.log("Is not discord adctivity");
  socket.emit("getid");
}

socket.on("id", (i) => {
  id = String(i);
  name = "Guest"+String(i+1);
});
    
    /*
    const discordSdk = new DiscordSDK("1435704621229146184");
    await discordSdk.ready();
    const auth = await discordSdk.commands.authorize({
        client_id: "1435704621229146184",
        response_type: "code",
        state: "",
        prompt: "none",
        scope: ["identify"]
    });
    const { access_token } = auth;
    const user = await discordSdk.commands.authenticate({
        access_token
    });
    console.log("HEREEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE");
    //console.log(user.user.id)
}
*/


let gameState = [];

socket.on("state", (state) => {
  gameState = state;
});

function to2DArray(data, width) {
    const rows = [];

    for (let i = 0; i < data.length; i += width) {
        rows.push(data.slice(i, i + width));
    }

    return rows;
}

class client_manager {
    constructor() {
        this.x = 0;
        this.sprites = [];
        this.player;
        this.score = 0;
        this.id = id;
    }

    update() {
        for (let i = 0; i < this.sprites.length; i++ ){
            this.sprites[i].update();
        }
    }


}

class sprite_group {
    constructor() {
        this.sprites = []
    }

    update() {
        for (let i = 0; i < this.sprites.length; i++ ){
            this.sprites[i].update();
        }
    }

    delete() {
        return undefined;

    }



}

class scroll extends Phaser.GameObjects.Container {
    constructor(scene,x,y,w,h,spacing=64,cornerx=null,cornery=null,box=null) {
        super(scene, x, y);
        this.viewportX = x;
        this.viewportY = y;
        this.viewportWidth = w;
        this.viewportHeight = h;
        this.spacing = spacing
        this.setSize(w, h);
        this.setInteractive();
        this.cornerx = cornerx;
        this.cornery = cornery;
        this.box = box;
        this.scroll = 0;
        this.max_scroll = 0;
        if (this.cornerx == null) {
            this.cornerx = this.viewportWidth/4;
        }
        if (this.cornery == null) {
            this.cornery = this.viewportHeight/4;
        }
        if (this.box != null) {
            let rec = scene.add.rectangle(0, 0, w, h, this.box.color);
            this.add([rec]);
            
        }
        


        this.maskShape = scene.make.graphics();
        this.maskShape.fillRect(
            this.viewportX- this.viewportWidth/2,
            this.viewportY- this.viewportHeight/2,
            this.viewportWidth,
            this.viewportHeight
        ); 

        this.mask = this.maskShape.createGeometryMask();
        this.setMask(this.mask);
        this.items = [];
        scene.add.existing(this);

        scene.input.on('wheel', (pointer, currentlyOver, deltaX, deltaY, deltaZ, event) => {
            /*
            
            if (deltaY > 0) {
                this.scroll += 2;
            } else {
                this.scroll -= 2;
            } */
            if (deltaY == 0) {
                this.scroll += deltaX * .2;
            }
            else {
                this.scroll += deltaY * .2;
            }

            this.scroll = Phaser.Math.Clamp(this.scroll, this.max_scroll, 0);
            
            console.log(deltaX);
            this.update_items();
        }, this);
    }

    update_items() {
        let y = 0;
        for (const i of this.items) {
            i.y = (-this.viewportHeight/2+this.spacing/2) + this.cornery + (y)*this.spacing + this.scroll;

            y++
        }
    }

    add_item(item) {
        this.items.push(item);
        this.add([item]);
        //item.y = 500;
        this.items.at(-1).x = this.cornerx;
        this.items.at(-1).y = (-this.viewportHeight/2+this.spacing/2) + this.cornery + (this.items.length-1)*this.spacing + this.scroll;
        this.max_scroll = Math.min(0,this.viewportHeight-(this.items.length)*this.spacing)
    }

}

class GameButton extends Phaser.GameObjects.Container {
    constructor(scene, x, y, size, config, func) {
        super(scene, x, y);

        this.rects = [];


        for (const i of config) {
            if (i.type == "text") {
                let size = '18px'
                if (i.size) {
                    size = i.size;

                }
                this.label = scene.add.text(
                i.x, i.y,
                i.text,
                {
                    fontSize: size,
                    color: '#1aff00', fontFamily: 'myFont'
                }
                ).setOrigin(0.5);
                if (i.color) {
                    this.label.setColor(i.color);
                }
                

                this.label.setDepth(2);

                this.add([this.label]);
            }
            if (i.type == "image"){
                this.ima = scene.add.image(i.x,i.y,i.image);
                this.ima.setDisplaySize(i.w,i.h);
                this.add([this.ima]);
            }
            if (i.type == "box") {
                let rec = scene.add.rectangle(i.x,i.y,i.w,i.h,i.color);
                rec.setDepth(0);
                //this.ima.setDisplaySize(i.w,i.h);
                this.add([rec]);
                this.rects.push([rec,i.color]);
                this.sendToBack(rec);
            }
            /*
            this.bg = scene.add.rectangle(
                0, 0,
                config.width,
                config.height,
                config.color
            );
            */   
        }

        this.setSize(size[0], size[1]);

        this.setInteractive();

        this.on('pointerover', () => {
            //this.bg.setFillStyle(config.hoverColor);
            if (this.ima) {
                this.ima.setTint(Phaser.Display.Color.GetColor(125,125,125));
            }
            for (const r of this.rects) {
                const darkerColor = (r[1] & 0xfefefe) >> 1;
                r[0].setFillStyle(darkerColor);
                //r[0].darken(10);
            }
            if (this.label) {
                this.label.setTint(Phaser.Display.Color.GetColor(125,125,125));
                //this.label.setStyle({ color: '#ff0' });
            }

        });

        this.on('pointerout', () => {
            //this.bg.setFillStyle(config.color);
            if (this.ima) {
                this.ima.clearTint();
            }
            if (this.label) {
                this.label.clearTint();
                //this.label.setStyle({ color: 'rgb(0, 255, 55)' });
            }
            for (const r of this.rects) {
                r[0].setFillStyle(r[1]);
            }
        });

        this.on('pointerdown', () => {
            func();
        });

        /*
        this.on('pointerup', () => {
            this.bg.setScale(1);
            config.onClick?.();
        });
        */

        scene.add.existing(this);
    }

    change_text(tx) {
        this.label.setText(tx);
    }
}

let game_m = new client_manager();


class MenuScene extends Phaser.Scene {
    constructor() {
        super({key: 'MenuScene'});
        this.all_buttons = [];
        this.all_images = [];
        
    }
    preload() {
        //this.load.image('logo', 'https://labs.phaser.io/assets/sprites/phaser3-logo.png');
        this.load.image('Play_im', '/assets/star.png');
        //this.load.image('bullet_im', '/assets/bomb.png');
    }

    clear_scr() {
        for (const b of this.all_buttons) {
            b.destroy();
        }
        for (const b of this.all_images) {
            b.destroy();
        }
        this.all_buttons = [];
        this.all_images = [];
    }

    async create() {
        this.clear_scr();
       // if (isDiscordActivity) {
           // console.log(discordSdk.commands);
            
        //}
        const joinButton = this.add.text(400, 300, 'Rooms', { fontSize: '32px', color: '#0f0' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        // Change color on hover
        joinButton.on('pointerover', () => joinButton.setStyle({ color: '#ff0' }));
        joinButton.on('pointerout', () => joinButton.setStyle({ color: '#0f0' }));
        this.all_buttons.push(joinButton);

        // Click to connect and start game
        joinButton.on('pointerdown', () => {
            joinButton.destroy();
            this.display_room();
            
        });
        this.Lobby_button = new GameButton(this,200,300,[64,32],[{type:"text",x:0,y:0,text:"Lobbies"}],() => this.show_lobbies());
        this.all_buttons.push(this.Lobby_button);

        
    }

    show_lobbies() {
        this.clear_scr();
        socket.off("lobbies");
        socket.emit("getlobbies");
        let y = 0;
        
        socket.on("lobbies", (lobbies) => {
            for (const l of lobbies) {
                let b = new GameButton(this,400,100+y,[64,32],[{type:"text",x:0,y:0,text:l.id}], () => this.show_lobby(l.id));
                this.all_buttons.push(b);
                y += 100;
            }
        });
        let c = new GameButton(this,100,100,[100,32],[{type:"text",x:0,y:0,text:"Create Lobby"}], () => this.make_lobby());
        this.all_buttons.push(c);

        c = new GameButton(this,this.scale.width/4,this.scale.height-(this.scale.height/8),[100,32],[{type:"text",x:0,y:0,text:"Back"}], () => this.create());
        this.all_buttons.push(c);
    }

    show_lobby(id) {
        this.clear_scr();
        socket.off("lobby");
        socket.emit("getlobby",id);

        
        
        socket.on("lobby", (lob,full) => {
            let t = this.add.text(this.scale.width/4, (this.scale.height/8), lob.name, { fontSize: '32px', fill: '#0f0' })
            this.all_images.push(t);
            t.setOrigin(.5,.5);
            let y = this.scale.height/6;
            for (const l of lob.players) {
                let t = this.add.text(this.scale.width/2,y, l, { fontSize: '24px', fill: '#0f0' })
                this.all_images.push(t);
                t.setOrigin(.5,.5);
                y += 100;
            }

            t = this.add.text(-(this.scale.width/3)+this.scale.width, (this.scale.height/8), "Owner: " + lob.owner, { fontSize: '26px', fill: '#0f0' })
            this.all_images.push(t);

            if (lob.in_lobby == false) {
                if (full == false) {
                    let c = new GameButton(this,this.scale.width/4,this.scale.height-(this.scale.height/5),[100,32],[{type:"text",x:0,y:0,text:"Join Lobby"}], () => this.join_lobby(id));
                    this.all_buttons.push(c);
                }
                else {
                    let t = this.add.text(this.scale.width/4,this.scale.height-(this.scale.height/5), "full", { fontSize: '24px', fill: '#0f0' })
                    this.all_images.push(t);
                    t.setOrigin(.5,.5);
                    

                }
                
            }

            if (lob.is_owner) {
                let c = new GameButton(this,-(this.scale.width/4)+this.scale.width,this.scale.height-(this.scale.height/8),[100,32],[{type:"text",x:0,y:0,text:"Start Game"}], () => this.start_game(id));
                this.all_buttons.push(c);

            }

            socket.off("lobby_update");

            socket.on("lobby_update", () => {
                this.show_lobby(id);
            });

            
        });

        let c = new GameButton(this,this.scale.width/4,this.scale.height-(this.scale.height/8),[100,32],[{type:"text",x:0,y:0,text:"Back"}], () => this.show_lobbies());
        this.all_buttons.push(c);

        
    }

    start_game(id) {
        socket.emit("start_game",id);
        this.create();
    }

    join_lobby(id) {
        socket.emit("join_lobby",id);
        this.show_lobby(id);
    }

    choose_map(id) {
        this.map_choice = id;
        console.log(this.map_choice);
    }

    make_lobby() {
        this.map_choice = null;
        this.input.keyboard.disableGlobalCapture();
        this.clear_scr();
        socket.off("maps");
        socket.emit("getmaps");
        let maps = [];
        const tx = this.add.text(this.scale.width/2, 20, 'Lobby creation', { fontSize: '28px', fill: '#0f0' });
        this.all_images.push(tx);
        tx.setOrigin(.5,.5);
        this.all_images.push(this.add.text(this.scale.width-300, 100, 'Map selection', { fontSize: '28px', fill: '#0f0' }));

        socket.on("maps" , (ms) => {
            maps = ms;
            let s = new scroll(this,this.scale.width-300, 100,200,400);
            this.all_buttons.push(s);
            console.log(maps);
            for (const m of maps) {
                
                s.add_item(new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:m.id}], () => this.choose_map(m.id)));
                
            }
        });
       // console.log(this.sys.game.config);
      //  console.log(this.sys.game.domContainer);
      //textarea
        this.inpu = this.add.dom(400, 300, 'input', {
                width: '250px',
                height: '70px',
                fontSize: '24px',
        });

        this.all_images.push(this.add.text(this.scale.width-500, 100, 'Name', { fontSize: '28px', fill: '#0f0' }));
        this.inpu.node.placeholder = 'Lobby Name';

        let c = new GameButton(this,this.scale.width/2,this.scale.height-(this.scale.height/8),[100,32],[{type:"text",x:0,y:0,text:"Create Lobby"}], () => this.construct_lobby());
        this.all_buttons.push(c);

        
    }

    construct_lobby() {
        
        if (this.map_choice != null && this.inpu.node.value != '') {
            console.log("success");
            socket.emit("construct_lobby",{id:this.inpu.node.value,map:this.map_choice});
            socket.emit("join_lobby",this.inpu.node.value);
            this.show_lobbies();
            this.inpu.destroy();
            
        }
        
    }

    display_room() {
        this.clear_scr();
        socket.off("rooms");
        socket.emit("getrooms");
        let y = 0;
        
        let buttons = [];
        socket.on("rooms", (rooms) => {
            console.log(rooms);
            for (const r of rooms) {
                const joinButton = this.add.text(400, 100+y, r.id, { fontSize: '32px', color: '#0f0' })
                .setOrigin(0.5)
                .setInteractive({ useHandCursor: true });

            // Change color on hover
                joinButton.on('pointerover', () => joinButton.setStyle({ color: '#ff0' }));
                joinButton.on('pointerout', () => joinButton.setStyle({ color: '#0f0' }));

                // Click to connect and start game
                joinButton.on('pointerdown', () => this.connectToServer(r.id));
                
                y += 100;
                buttons.push(joinButton);
            }
            const joinButton = this.add.text(400, 100+y, "back", { fontSize: '32px', color: '#0f0' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

    // Change color on hover
            joinButton.on('pointerover', () => joinButton.setStyle({ color: '#ff0' }));
            joinButton.on('pointerout', () => joinButton.setStyle({ color: '#0f0' }));

            // Click to connect and start game
            joinButton.on('pointerdown', () => {
                for (const b of buttons) {
                    b.destroy();
                    
                }
                joinButton.destroy();
                this.create();

            });

        });


    }

    connectToServer(id) {
        this.scene.stop("MenuScene");
        this.scene.start('GameScene',{socket:window.socket});
        socket.emit("join_room",id);
        
    }
}

class UiScene extends Phaser.Scene {
    constructor() {
        super({ key: 'UiScene' });
        this.scr_objects = [];
        this.extras = [];
        this.house_price = 0;
        this.slider_focus = false;
        this.color_to_frame = {"Red":2,"Yellow":3,"Blue":4};
    }

    init(game) {
        this.game = game;
    }

    clear_scr() {
        for (const b of this.scr_objects) {
            b.destroy();
        }
        this.scr_objects = [];
    }

    clear_ex() {
        for (const b of this.extras) {
            b.destroy();
        }
        this.extras = [];
    }


    preload() {
        this.load.image('endTurn_im', '/assets/endturn.png');
        this.load.image('diplo_im', '/assets/diplo.png');
        this.load.image('swords_im', '/assets/war.png');
        this.load.image('letter_im', '/assets/letter.png');
        this.load.image('arrows_im', '/assets/arrows.png');
        this.load.image('flags_im', '/assets/flags.png');
        this.load.image('info_im', '/assets/info.png');
        this.load.image('message_im', '/assets/message.png');
        this.load.font('myFont', 'assets/fon.ttf', 'truetype');
       // this.load.image('house_im','/assets/house.png');
       // this.load.image('spear_im','/assets/Spearman.png');
    }


    create() {
        this.game_m = game_m;
        this.moneyText = this.add.text(48, 16, 'Money: 0', { fontSize: '32px', fill: '#ffffff' });
        this.turnText = this.add.text(248, 16, 'Turn: 0', { fontSize: '32px', fill: '#ffffff' });
        /*
        this.endturn_button = this.add.image(700,window.innerHeight-250,'endTurn_im');
        console.log(window.innerHeight);
        this.endturn_button.setInteractive();
        this.endturn_button.on('pointerover', () =>  this.endturn_button.setTint(0x6a6a6a));
        this.endturn_button.on('pointerout', () => this.endturn_button.clearTint());
        this.endturn_button.on('pointerdown', () => {
            socket.emit("EndTurn");
        });
        this.house_button = new GameButton(this,200,window.innerHeight-250,[32,32],[{type:"image",x:0,y:0,image:"house_im",w:32,h:32}],() => this.select_house());
        this.house_button = new GameButton(this,this.scale.width/4,this.scale.height-(this.scale.height/4),[32,32],[{type:"image",x:0,y:0,image:"spear_im",w:32,h:32}],() => this.build_units());
        */
        socket.off("clr");

        socket.on("clr", () => { 
            this.clear_scr();
        });

        socket.emit("clientready");
 
        
    }

    set_up_controls() {
        this.clear_scr();
        this.clear_ex();
        this.game.mode = "normal";
        this.endturn_button = this.add.image(700,window.innerHeight-250,'endTurn_im');
        this.endturn_button.setInteractive();
        this.endturn_button.on('pointerover', () =>  this.endturn_button.setTint(0x6a6a6a));
        this.endturn_button.on('pointerout', () => this.endturn_button.clearTint());
        this.endturn_button.on('pointerdown', () => {
            this.clear_ex();
            this.game.mode = "normal";
            socket.emit("EndTurn");
        });
        this.scr_objects.push(this.endturn_button);
        this.house_button = new GameButton(this,this.scale.width/2,this.scale.height/2,[32,32],[{type:"image",x:0,y:0,image:"house_im",w:32,h:32}],() => this.select_house());
        this.scr_objects.push(this.house_button);
        this.scr_objects.push(new GameButton(this,this.scale.width/8*2,this.scale.height-(this.scale.height/4),[32,32],[{type:"image",x:0,y:0,image:"spear_im",w:32,h:32}],() => this.build_units()));
        this.scr_objects.push(new GameButton(this,this.scale.width/8*3,this.scale.height-(this.scale.height/4),[32,32],[{type:"image",x:0,y:0,image:"tower_im",w:32,h:32}],() => this.build_towers()));
        this.scr_objects.push(new GameButton(this,this.scale.width/8*4,this.scale.height-(this.scale.height/4),[32,32],[{type:"image",x:0,y:0,image:"diplo_im",w:32,h:32}],() => this.display_nations()));
        this.scr_objects.push(new GameButton(this,this.scale.width/8*1,this.scale.height-(this.scale.height/4),[32,32],[{type:"image",x:0,y:0,image:"letter_im",w:32,h:32}],() => this.display_messages()));
    }

    write_letter(data) {
        this.clear_ex();
        this.input.keyboard.disableGlobalCapture();
        let col = color_to_rgb[data.color];
        let rec = this.add.rectangle(this.scale.width/2, this.scale.height/2, this.scale.width/2, this.scale.height/2, Phaser.Display.Color.GetColor(225,225,225));
        this.extras.push(rec);

        let size = Math.round(1.684*(data.nat_name.length+11));

        let t = this.add.text(this.scale.width*1/4 + 16, this.scale.height/4 + 20, "Message to ", { fontSize: size+'px', fill: '#000000' })
        //t.setOrigin(.5);
        t.setDepth(4);
        this.extras.push(t);
        t = this.add.text(this.scale.width*3/4 - 16, this.scale.height/4 + 20, data.nat_name, { fontSize: size+'px', fill: '#000000', backgroundColor: `rgb(${col[0]}, ${col[1]}, ${col[2]})`});
        this.extras.push(rec);
        t.setOrigin(1,0);
        t.setDepth(4);
        this.extras.push(t);
        //rec = this.add.rectangle(this.scale.width*5/8, this.scale.height/4+28, this.scale.width*1/6, this.scale.height*1/16, Phaser.Display.Color.GetColor(col[0],col[1],col[2]));
        //this.extras.push(rec);
        let i = this.add.dom(this.scale.width/2, this.scale.height*9/16, 'textarea', {
                width: this.scale.width/2+'px',
                height:  this.scale.height*3/8+'px',
                fontSize: '24px',
        });

        this.game.disable_keys();
        this.extras.push(i);

        let b = new GameButton(this,this.scale.width*1/4-52,this.scale.height*3/4-25,[100,50],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:100,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.display_nation(data.color));
        this.extras.push(b);

        b = new GameButton(this,this.scale.width*3/4+52,this.scale.height*3/4-25,[100,50],[{type:"text",x:0,y:0,text:"send"},{type:"box",x:0,y:0,w:100,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.send_letter(data.color,i.node.value));
        this.extras.push(b);
    }

    send_letter(color,text) {
        const n = 20;

        const chunks = text.match(new RegExp(`[\\s\\S]{1,${n}}`, 'g')) || [];
        const result = chunks.join('\n');

        if (text.length > 140) {
            this.display_nation(color);
            return;
        }
        socket.emit("send_letter",color,result);
        this.display_nation(color);
    }

    display_nation(color) {
        this.clear_ex();
        this.input.keyboard.enableGlobalCapture();
        socket.off("1nation_info");
        socket.emit("get1nation_info",color);
        socket.on("1nation_info", (data) => {  
            let col = color_to_rgb[color];
            let rec = this.add.rectangle(this.scale.width/2, this.scale.height/2, this.scale.width/3, this.scale.height/2, Phaser.Display.Color.GetColor(225,225,225));
            this.extras.push(rec);
            rec = this.add.rectangle(this.scale.width/2, this.scale.height*4/12, this.scale.width/3-4, this.scale.height*1/6+2, Phaser.Display.Color.GetColor(col[0],col[1],col[2]));
            let t = this.add.text(this.scale.width/3 + 2, this.scale.height/4 + 2, data.name, { fontSize: '32px', fill: '#ffffff' })
            this.extras.push(rec);
            this.extras.push(t);

            if (data.relation == "ally") {
                this.extras.push(this.add.image(this.scale.width/3*2-17,this.scale.height/4+16,'flags_im'));
            }
            
            else if (data.relation != "war") {
                this.extras.push(new GameButton(this,this.scale.width*2/3-32,this.scale.height/4 + 32,[28,28],[{type:"image",x:0,y:0,image:"swords_im",w:28,h:28}],() => this.emit_war(color)));
            }
            else if (data.relation == "war") {
                this.extras.push(this.add.image(this.scale.width/3*2-17,this.scale.height/4+16,'swords_im'));
            }
            this.extras.push(new GameButton(this,this.scale.width*2/3-65,this.scale.height/4 + 32,[28,28],[{type:"image",x:0,y:0,image:"arrows_im",w:28,h:28}],() => this.make_deal(data)));
            this.extras.push(new GameButton(this,this.scale.width*2/3-97,this.scale.height/4 + 32,[28,28],[{type:"image",x:0,y:0,image:"info_im",w:28,h:28}],() => this.show_relations(data)));
            this.extras.push(new GameButton(this,this.scale.width*2/3-129,this.scale.height/4 + 32,[28,28],[{type:"image",x:0,y:0,image:"message_im",w:28,h:28}],() => this.write_letter(data)));

            
            let b = new GameButton(this,this.scale.width/4,this.scale.height*3/4,[48,24],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.display_nations());
            this.extras.push(b);
        });
    }

    show_relations(dat) {
        this.clear_ex();

        socket.off("relations");
        socket.emit("get_relations",dat.color);
        socket.on("relations", (data) => {  
            let s = new scroll(this,this.scale.width/2, this.scale.height/2,this.scale.width*2/5,this.scale.height*3/4,this.scale.height*1/8,0,0,{color:Phaser.Display.Color.GetColor(175,175,175)});
            this.extras.push(s);

            for (const d of data) {
                const myContainer = this.add.container(0,0);
                
                let col = color_to_rgb[d.color];
                let rec = this.add.rectangle(this.scale.width*3/25, 0, this.scale.width*4/25, this.scale.height*1/8, Phaser.Display.Color.GetColor(col[0],col[1],col[2]));
                myContainer.add([rec]);
                let t = this.add.text(this.scale.width*3/25, 0, d.nat_name, { fontSize: '20px', fill: '#000000', fontFamily: 'myFont' })
                t.setOrigin(.5);
                //this.extras.push(t);
                myContainer.add([t]);

                col = color_to_rgb[dat.color];
                rec = this.add.rectangle(-this.scale.width*3/25, 0, this.scale.width*4/25, this.scale.height*1/8, Phaser.Display.Color.GetColor(col[0],col[1],col[2]));
                myContainer.add([rec]);
                t = this.add.text(-this.scale.width*3/25, 0, dat.nat_name, { fontSize: '20px', fill: '#000000', fontFamily: 'myFont' })
                t.setOrigin(.5);
                //this.extras.push(t);
                myContainer.add([t]);

                if (d.relation == "war") {
                    let im = this.add.image(0,0,'swords_im');
                    myContainer.add([im]);

                }

                //myContainer.setDepth(7);

                s.add_item(myContainer);
                this.extras.push(myContainer);
            }



        });

        let b = new GameButton(this,this.scale.width/4,this.scale.height*3/4,[100,40],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:100,h:40,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.display_nation(dat.color));
        this.extras.push(b);

    }

    make_deal(data) {
        this.user_side = [];
        this.other_side = []
        this.user_side_color = null;
        this.other_side_color = data.color;
        this.slider_focus = false;
        this.slider_focus_ob = null;
        this.clear_ex();
        let col = color_to_rgb[data.color];
        let rec = this.add.rectangle(this.scale.width/2, this.scale.height/2, this.scale.width*3/4, this.scale.height/2, Phaser.Display.Color.GetColor(225,225,225));
        this.extras.push(rec);
        

        rec = this.add.rectangle(this.scale.width*6/8, this.scale.height*4/12, this.scale.width*1/4, this.scale.height*1/8+2, Phaser.Display.Color.GetColor(col[0],col[1],col[2]));
        this.extras.push(rec);
        socket.off("self_info");
        socket.emit("get_self_info");
        socket.on("self_info", (data2) => {  
            this.user_side_color = data2.color;
            let col2 = color_to_rgb[data2.color];
            let rec = this.add.rectangle(this.scale.width*2/8, this.scale.height*4/12, this.scale.width*1/4, this.scale.height*1/8+2, Phaser.Display.Color.GetColor(col2[0],col2[1],col2[2]));
            this.extras.push(rec);
            let t = this.add.text(this.scale.width*3/12, this.scale.height/4 + 32, data2.nat_name, { fontSize: '32px', fill: '#000000' }).setOrigin(0.5);
            this.extras.push(t);

        });

        let t = this.add.text(this.scale.width*3/12, this.scale.height/4 + 64, "Give", { fontSize: '28px', fill: '#000000' }).setOrigin(0.5);
        t.setDepth(2);
        this.extras.push(t);
        t = this.add.text(this.scale.width*9/12, this.scale.height/4 + 64, "Recieve", { fontSize: '28px', fill: '#000000' }).setOrigin(0.5);
        t.setDepth(2);
        this.extras.push(t);

        t = this.add.text(this.scale.width*9/12, this.scale.height/4 + 32, data.nat_name, { fontSize: '32px', fill: '#000000' }).setOrigin(0.5);
        t.setDepth(2);
        this.extras.push(t);

        let b = new GameButton(this,this.scale.width*2/8 + 2,this.scale.height*1/2,[48,24],[{type:"text",x:0,y:0,text:"Add item",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_deal_options(this.scale.width*2/8 + 2,this.scale.height*1/2,0,"user"));
        this.extras.push(b);
        this.user_side.push({button:b,info:{type:"none",index:0,side:"user"}});

        b = new GameButton(this,this.scale.width*2/8 + 2,this.scale.height*5/8,[48,24],[{type:"text",x:0,y:0,text:"Add item",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_deal_options(this.scale.width*2/8 + 2,this.scale.height*5/8,1,"user"));
        this.extras.push(b);
        this.user_side.push({button:b,info:{type:"none",index:1,side:"user"}});

        b = new GameButton(this,this.scale.width*6/8 - 2,this.scale.height*1/2,[48,24],[{type:"text",x:0,y:0,text:"Add item",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_deal_options(this.scale.width*6/8 - 2,this.scale.height*1/2,0,"other"));
        this.extras.push(b);
        this.other_side.push({button:b,info:{type:"none",index:0,side:"other"}});

        b = new GameButton(this,this.scale.width*6/8 - 2,this.scale.height*5/8,[48,24],[{type:"text",x:0,y:0,text:"Add item",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_deal_options(this.scale.width*6/8 - 2,this.scale.height*5/8,1,"other"));
        this.extras.push(b);
        this.other_side.push({button:b,info:{type:"none",index:1,side:"other"}});

        b = new GameButton(this,this.scale.width/5,this.scale.height*3/4,[200,50],[{type:"text",x:0,y:0,text:"cancel"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.display_nation(data.color));
        this.extras.push(b);

        b = new GameButton(this,this.scale.width*4/5,this.scale.height*3/4,[150,50],[{type:"text",x:0,y:0,text:"send"},{type:"box",x:0,y:0,w:150,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.send_deal());
        this.extras.push(b);

        b = new GameButton(this,this.scale.width*7/16,this.scale.height*1/4,[150,50],[{type:"text",x:0,y:0,text:"reset"},{type:"box",x:0,y:0,w:50,h:40,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.reset_user_side([[this.scale.width*2/8 + 2,this.scale.height*1/2],[this.scale.width*2/8 + 2,this.scale.height*5/8]]));
        this.extras.push(b);

        b = new GameButton(this,this.scale.width*9/16,this.scale.height*1/4,[150,50],[{type:"text",x:0,y:0,text:"reset"},{type:"box",x:0,y:0,w:50,h:40,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.reset_other_side([[this.scale.width*6/8 - 2,this.scale.height*1/2],[this.scale.width*6/8 - 2,this.scale.height*5/8]]));
        this.extras.push(b);

    }

    reset_user_side(pos) {
        if (this.slider_focus) {
            return;
        }
        let i = 0;
        for (const u of this.user_side) {
            u.button.destroy();
            u.info = {type:"none",index:i,side:"user"};
            let x = pos[i][0];
            let y = pos[i][1];
            let ix = i;
            let b = new GameButton(this,pos[i][0],pos[i][1],[48,24],[{type:"text",x:0,y:0,text:"Add item",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_deal_options(x,y,ix,"user"));
            u.button = b;
            this.extras.push(b);
            i++;
        }
    }

    reset_other_side(pos) {
        if (this.slider_focus) {
            return;
        }
        let i = 0;
        for (const u of this.other_side) {
            u.button.destroy();
            u.info = {type:"none",index:i,side:"other"};
            let x = pos[i][0];
            let y = pos[i][1];
            let ix = i;
            let b = new GameButton(this,pos[i][0],pos[i][1],[48,24],[{type:"text",x:0,y:0,text:"Add item",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_deal_options(x,y,ix,"other"));
            u.button = b;
            this.extras.push(b);
            i++;
        }
    }

    send_deal() {
        let user_side = [];
        for (const u of this.user_side) {
            if (u.info.type == "money") {
                console.log(u.button.list)
                let val = u.button.list[1].node.value;
                val = parseInt(val,10);
                if (!val) {
                    return;
                }
                u.info.amount = val;
            }
            delete u.info.index;
            delete u.info.side;
            user_side.push(u.info);

        }
        let other_side = [];
        for (const u of this.other_side) {
            if (u.info.type == "money") {
                let val = u.button.list[1].node.value;
                val = parseInt(val,10);
                if (!val) {
                    return;
                }
                u.info.amount = val;
            }
            delete u.info.index;
            delete u.info.side;
            other_side.push(u.info);
        }

        console.log(user_side);
        console.log(other_side);



        socket.emit("deal",user_side,other_side,this.other_side_color);
        this.user_side = [];
        this.other_side = [];
        this.user_side_color = null;
        this.other_side_color = null;
        this.slider_focus = false;
        this.slider_focus_ob = null;
        this.set_up_controls();


    }

    show_deal_options(x,y,index,si) {
        console.log(index);
        console.log(si);
        if (this.slider_focus) {
            return;
        }
        let x2 = this.scale.width*1/2;
        this.slider_focus_ob = new scroll(this,x2, y,this.scale.width/6,this.scale.height/5,40,0,0,{color:Phaser.Display.Color.GetColor(125,125,125)});
        this.extras.push(this.slider_focus_ob);

        let b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:"Give Money"},{type:"box",x:0,y:0,w:200,h:40,color:Phaser.Display.Color.GetColor(145,145,145)}], () => this.add_money_item(x,y,index,si));
        b.setDepth(4);
        this.slider_focus_ob.add_item(b);

        b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:"Declare war"},{type:"box",x:0,y:0,w:200,h:40,color:Phaser.Display.Color.GetColor(145,145,145)}], () => this.add_war_item(x,y,index,si));
        b.setDepth(4);
        this.slider_focus_ob.add_item(b);

        b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:"Give Land"},{type:"box",x:0,y:0,w:200,h:40,color:Phaser.Display.Color.GetColor(145,145,145)}], () => this.add_land_item(x,y,index,si));
        b.setDepth(4);
        this.slider_focus_ob.add_item(b);

        b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:"Make Peace"},{type:"box",x:0,y:0,w:200,h:40,color:Phaser.Display.Color.GetColor(145,145,145)}], () => this.add_peace_item(x,y,index,si));
        b.setDepth(4);
        this.slider_focus_ob.add_item(b);

        b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:"Make Alliance"},{type:"box",x:0,y:0,w:200,h:40,color:Phaser.Display.Color.GetColor(145,145,145)}], () => this.add_ally_item(x,y,index,si));
        b.setDepth(4);
        this.slider_focus_ob.add_item(b);


        this.slider_focus = true;
    }

    add_til_container(x,y) {
        this.til_container.push([x,y]);
    }

    remove_til_container(x,y) {
        let i = 0;
        for (const t of this.til_container) {
            if (t[0] == x && t[1] == y) {
                this.til_container.splice(i,1);
            }
            i++;
        }
    }

    til_container_has(x,y) {
        for (const t of this.til_container) {
            if (t[0] == x && t[1] == y) {
                return true;
            }
            
        }
        return false;

    }

    view_land(tiles) {
        this.til_container = tiles;
        
        let tint = Phaser.Display.Color.GetColor(125,125,125);
        this.game.layer.forEachTile(tile => {
            tile.tint = tint;
        });
        for (const t of this.til_container) {
            this.game.layer.getTileAt(t[0],t[1]).tint = 0xffffff;
        }
        for (const a of this.game.allsp) {
            a.tint = tint;
        }
        this.game.mode = "land_viewing";

        for (const e of this.extras) {
            e.setVisible(false);
            e.setActive(false);

            if (e.input) {
                e.disableInteractive();
            }
        }

        this.b = new GameButton(this,this.scale.width/4,this.scale.height*3/4,[48,24],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.reactive_base(tiles));
        this.extras.push(this.b);

    }

    select_land(i,si) {
        let s = this.get_item(i,si)
        if (si == "user") {
            this.allowed_color = this.color_to_frame[this.user_side_color];
        }
        else {
            this.allowed_color = this.color_to_frame[this.other_side_color];
        }
        this.til_container = s.info.tiles;
        
        let tint = Phaser.Display.Color.GetColor(125,125,125);
        this.game.layer.forEachTile(tile => {
            tile.tint = tint;
        });
        for (const t of this.til_container) {
            this.game.layer.getTileAt(t[0],t[1]).tint = 0xffffff;
        }
        for (const a of this.game.allsp) {
            a.tint = tint;
        }
        this.game.mode = "land_giving";

        for (const e of this.extras) {
            e.setVisible(false);
            e.setActive(false);

            if (e.input) {
                e.disableInteractive();
            }
        }

        this.b = new GameButton(this,this.scale.width/4,this.scale.height*3/4,[48,24],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.reactive(i,si));
        this.extras.push(this.b);

    }

    reactive_base(tiles) {
        this.b.destroy();
        this.b = null;
        for (const e of this.extras) {
            e.setVisible(true);
            e.setActive(true);

            if (e.input) {
                e.setInteractive();
            }
        }
        this.game.mode = "diplomacy";
        this.til_container = [];
        this.allowed_color = null;

        this.game.clear_tints();
        for (const a of this.game.allsp) {
            a.clearTint();
        }
    }

    reactive(i,si) {
        this.b.destroy();
        this.b = null;
        for (const e of this.extras) {
            e.setVisible(true);
            e.setActive(true);

            if (e.input) {
                e.setInteractive();
            }
        }

       
        this.game.mode = "diplomacy";
        console.log(i);
        console.log(si);
        console.log(this.user_side);
        let it = this.get_item(i,si);
        console.log(it);
        it.info.tiles = this.til_container;
        this.til_container = [];
        it.button.list[0].change_text("Give " + it.info.tiles.length + " tiles");
        this.allowed_color = null;

        this.game.clear_tints();
        for (const a of this.game.allsp) {
            a.clearTint();
        }

        

    }

    show_war_options(x,y,i,si) {
        let x2 = this.scale.width*1/2;

        socket.off("warables");

        if (si == "user") {
            socket.emit("get_warables",this.user_side_color);
        } 
        else {
            socket.emit("get_warables",this.other_side_color);
        }
        
        socket.on("warables", (data) => {  
            this.slider_focus_ob = new scroll(this,x2, y,this.scale.width/6,this.scale.height/2,40,0,0,{color:Phaser.Display.Color.GetColor(125,125,125)});
            this.extras.push(this.slider_focus_ob);
            for (const d of data) {
                let col = color_to_rgb[d.color];
                let b = new GameButton(this,0,0,[200,40],[{type:"text",x:0,y:0,text:d.name},{type:"box",x:0,y:0,w:200,h:40,color:Phaser.Display.Color.GetColor(col[0],col[1],col[2])}], () => this.set_war_state(x,y,i,si,d));
                b.setDepth(4);
                this.slider_focus_ob.add_item(b);

            }
            this.slider_focus = true;

        });

    }

    set_war_state(x,y,i,si,data) {
        this.slider_focus_ob.destroy();
        this.slider_focus = false;
        console.log(i);
        console.log(y);
        if (si == "user") {
            let s = this.get_item(i,si);
            let col = color_to_rgb[data.color];
            s.button.destroy();
            s.info.target = data.color;
            const myContainer = this.add.container(x, y);
            let b = new GameButton(this,0,0,[200,50],[{type:"text",x:0,y:0,text:"Declare war \non "+data.nat_name,color:'#000000'},{type:"box",x:10,y:10,w:100,h:20,color:Phaser.Display.Color.GetColor(col[0],col[1],col[2])},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_war_options(x,y,i,si));

//input.node.placeholder = ""
            myContainer.add([b]);
            this.extras.push(myContainer);
            s.button = myContainer;      
        }

        else {
            let s = this.get_item(i,si) 
            let col = color_to_rgb[data.color];
            s.button.destroy();
            s.info.target = data.color;
            const myContainer = this.add.container(x, y);
            let b = new GameButton(this,0,0,[200,50],[{type:"text",x:0,y:0,text:"Declare war \non "+data.nat_name,color:'#000000'},{type:"box",x:8,y:10,w:100,h:25,color:Phaser.Display.Color.GetColor(col[0],col[1],col[2])},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_war_options(x,y,i,si));

//input.node.placeholder = ""
            myContainer.add([b]);
            this.extras.push(myContainer);
            s.button = myContainer;

        }

    }

    add_war_item(x,y,i,si) {
        this.slider_focus_ob.destroy();
        const myContainer = this.add.container(x, y);

        let s = this.get_item(i,si);
        s.button.destroy();
        s.button = myContainer;
        s.info.type = "war";
        s.info.target = "choose";
        let b = new GameButton(this,0,0,[32,28],[{type:"text",x:0,y:0,text:"Declare war \non [choose target]",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.show_war_options(x,y,i,si));

        //input.node.placeholder = ""
        myContainer.add([b]);
        this.extras.push(myContainer);

        this.slider_focus = false;
        this.slider_focus_ob = null;
    }

    get_item(i,si) {
        if (si == "user") {
            for (const s of this.user_side) {
                if (s.info.index == i) {
                    return s;
                }
            }
            
        }
        else {
            for (const s of this.other_side) {
                if (s.info.index == i) {
                    return s;
                }
            }
            

        }
    }

    add_land_item(x,y,i,si) {
        this.slider_focus_ob.destroy();
        const myContainer = this.add.container(x, y);

        let s = this.get_item(i,si)
        s.button.destroy();
        s.button = myContainer;
        s.info.type = "land";
        s.info.tiles = [];
        let b = new GameButton(this,0,0,[32,28],[{type:"text",x:0,y:0,text:"Give 0 tiles",color:'#000000'},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.select_land(i,si));

        //input.node.placeholder = ""
        myContainer.add([b]);
        this.extras.push(myContainer);

        this.slider_focus = false;
        this.slider_focus_ob = null;
    }

    add_peace_item(x,y,i,si) {
        this.slider_focus_ob.destroy();
        const myContainer = this.add.container(x, y);

        let s = this.get_item(i,si);
        s.button.destroy();
        s.button = myContainer;
        s.info.type = "peace";

        //input.node.placeholder = ""
        let t = this.add.text(0, 0, "Make peace", { fontSize: '28px', fill: '#000000' }).setOrigin(0.5);
        myContainer.add([t]);
        this.extras.push(myContainer);

        this.slider_focus = false;
        this.slider_focus_ob = null;
    }

    add_ally_item(x,y,i,si) {
        this.slider_focus_ob.destroy();
        const myContainer = this.add.container(x, y);

        let s = this.get_item(i,si);
        s.button.destroy();
        s.button = myContainer;
        s.info.type = "ally";

        //input.node.placeholder = ""
        let t = this.add.text(0, 0, "Make Alliance", { fontSize: '28px', fill: '#ffffff' }).setOrigin(0.5);
        myContainer.add([t]);
        this.extras.push(myContainer);

        this.slider_focus = false;
        this.slider_focus_ob = null;
    }
    
    add_money_item(x,y,i,si) {
        this.slider_focus_ob.destroy();
        const myContainer = this.add.container(x, y);


        let s = this.get_item(i,si);
        s.button.destroy();
        s.info.type = "money";
        s.button = myContainer;


        let t = this.add.text(0, 0, "Money:    $", { fontSize: '28px', fill: '#000000' }).setOrigin(0.5);
        //this.extras.push(t);
        myContainer.add([t]);



        let input = this.add.dom(25,0, 'input', {
                width: '60px',
                height: '30px',
                fontSize: '24px',
        });

        //input.node.placeholder = ""
        myContainer.add([input]);
        this.extras.push(myContainer);

        this.slider_focus = false;
        this.slider_focus_ob = null;

        

    }

    emit_war(color) {
        socket.emit("war",color);
        this.game.mode = "normal";
        this.set_up_controls();
    }

    display_nations() {
        this.clear_scr();
        this.clear_ex();
        this.game.mode = "diplomacy";
        this.game.clear_hover();
        let s = new scroll(this,this.scale.width/2, this.scale.height/2,this.scale.width/3,this.scale.height,50,0,0,{color:Phaser.Display.Color.GetColor(125,125,125)});
        this.extras.push(s);
        socket.off("nation_infos");
        socket.emit("getnation_infos");
        socket.on("nation_infos", (data) => { 
            console.log(data);
            for (const m of data) {
                let col = color_to_rgb[m.color];
                let b = null
                console.log(m);
                if (m.relation == "war") {
                    b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:m.nat_name},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(col[0],col[1],col[2])},{type:"image",x:67,y:0,image:"swords_im",w:32,h:32}], () => this.display_nation(m.color));
                }
                else if (m.relation == "ally") {
                     b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:m.nat_name},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(col[0],col[1],col[2])},{type:"image",x:67,y:0,image:"flags_im",w:32,h:32}], () => this.display_nation(m.color));
                }
                else {
                    b = new GameButton(this,0,0,[64,24],[{type:"text",x:0,y:0,text:m.nat_name},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(col[0],col[1],col[2])}], () => this.display_nation(m.color));
                }
               
                b.setDepth(4);
                s.add_item(b);
            }
            let b = new GameButton(this,this.scale.width/4,this.scale.height*3/4,[48,24],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.set_up_controls());
            this.extras.push(b);
        }); 
    }

    display_messages() {
        this.clear_ex();
        this.clear_scr();
        this.game.mode = "messages";
        this.game.clear_hover();
        let s = new scroll(this,this.scale.width/2, this.scale.height/2,this.scale.width/3,this.scale.height,50,0,0,{color:Phaser.Display.Color.GetColor(125,125,125)});
        this.extras.push(s);
        socket.off("message_infos");
        socket.emit("getmessage_infos");
        socket.on("message_infos", (data) => { 
            console.log(data);
            for (const m of data) {
                let col = color_to_rgb[m.sender.color];
                let b = null
                console.log(m);              
                b = new GameButton(this,0,0,[64,24],[{type:"text",x:-10,y:0,text:m.type},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(col[0],col[1],col[2])}], () => this.display_message(m.index));
                
               
                b.setDepth(4);
                s.add_item(b);
            }
            let b = new GameButton(this,this.scale.width/4,this.scale.height*3/4,[48,24],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.set_up_controls());
            this.extras.push(b);
        });
        
    }

    display_message(index) {
        this.clear_ex();
        
        socket.off("1message_info");
        socket.emit("get1message_info",index);
        socket.on("1message_info", (data) => {  
            console.log(data);
            let col = color_to_rgb[data.sender.color];
            
            //rec = this.add.rectangle(this.scale.width/2, this.scale.height*4/12, this.scale.width/3-4, this.scale.height*1/6+2, Phaser.Display.Color.GetColor(col[0],col[1],col[2]));
            if (data.type == "text") {
                //data.sender.nat_name = "Austria Hungary"
                let size = Math.round(-1.455*((data.sender.nat_name.length+5)-11)+36);
                let rec = this.add.rectangle(this.scale.width/2, this.scale.height/2, this.scale.width/2, this.scale.height/2, Phaser.Display.Color.GetColor(225,225,225));
                this.extras.push(rec);
                let t = this.add.text(this.scale.width/4 + 32, this.scale.height/4 + 20, "From ", { fontSize: size+'px', fill: '#000000' });
                this.extras.push(t);
                t = this.add.text(this.scale.width*3/4 - 32, this.scale.height/4 + 20, data.sender.nat_name, { fontSize: size+'px', fill: '#000000', backgroundColor: `rgb(${col[0]}, ${col[1]}, ${col[2]})`});
                t.setOrigin(1,0);
                this.extras.push(t);
                t = this.add.text(this.scale.width/4 + 2, this.scale.height*3/8 + 2, data.content, { fontSize: '32px', fill: '#000000' });
                this.extras.push(t);
            }
            if (data.type == "deal") {
                let rec = this.add.rectangle(this.scale.width/2, this.scale.height/2, this.scale.width*3/4, this.scale.height/2, Phaser.Display.Color.GetColor(225,225,225));
                this.extras.push(rec);
                let t = this.add.text(this.scale.width/4 + 2, this.scale.height/4 + 2, data.content, { fontSize: '32px', fill: '#000000' });
                this.extras.push(t);
                rec = this.add.rectangle(this.scale.width*6/8, this.scale.height*4/12, this.scale.width*1/4, this.scale.height*1/8+2, Phaser.Display.Color.GetColor(col[0],col[1],col[2]));
                this.extras.push(rec);
                t = this.add.text(this.scale.width*3/12, this.scale.height/4 + 64, "Give", { fontSize: '28px', fill: '#000000' }).setOrigin(0.5);
                t.setDepth(2);
                this.extras.push(t);
                t = this.add.text(this.scale.width*9/12, this.scale.height/4 + 32, data.sender.nat_name, { fontSize: '32px', fill: '#000000' }).setOrigin(0.5);
                t.setDepth(2);
                this.extras.push(t);
                t = this.add.text(this.scale.width*9/12, this.scale.height/4 + 64, "Recieve", { fontSize: '28px', fill: '#000000' }).setOrigin(0.5);
                t.setDepth(2);
                this.extras.push(t);
                socket.off("self_info");
                socket.emit("get_self_info");
                socket.on("self_info", (data2) => {  
                    this.user_side_color = data2.color;
                    let col2 = color_to_rgb[data2.color];
                    let rec = this.add.rectangle(this.scale.width*2/8, this.scale.height*4/12, this.scale.width*1/4, this.scale.height*1/8+2, Phaser.Display.Color.GetColor(col2[0],col2[1],col2[2]));
                    this.extras.push(rec);
                    let t = this.add.text(this.scale.width*3/12, this.scale.height/4 + 32, "You", { fontSize: '32px', fill: '#000000' }).setOrigin(0.5);
                    this.extras.push(t);

                });

               // [this.scale.width*2/8 + 2,this.scale.height*1/2],[this.scale.width*2/8 + 2,this.scale.height*5/8];
                let y = this.scale.height*1/2
                let x = this.scale.width*2/8 + 2;
                let mul = 0;
                for (const u of data.this_side) {
                    if (u.type == "peace") {
                        t = this.add.text(x, y, "Make peace", { fontSize: '22px', fill: '#000000' }).setOrigin(0.5);
                        
                        this.extras.push(t);
                    }
                    if (u.type == "ally") {
                        t = this.add.text(x, y, "Make Alliance", { fontSize: '22px', fill: '#000000' }).setOrigin(0.5);
                        
                        this.extras.push(t);
                    }
                    if (u.type == "money") {
                        t = this.add.text(x, y, "Give: " + u.amount + "$", { fontSize: '22px', fill: '#000000' }).setOrigin(0.5);
                        this.extras.push(t);
                    }

                    if (u.type == "land") {
                       
                        let b = new GameButton(this,x,y,[175,50],[{type:"text",x:0,y:0,text:"Give "+u.tiles.length+ " tiles",color:'#000000',size:'22px'},{type:"box",x:0,y:0,w:175,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.view_land(u.tiles));
                        this.extras.push(b);
                    }
                    if (u.type == "war") {
                        let col3 = color_to_rgb[u.target];
                        if (y > this.scale.height*1/2) {
                            mul = 1;
                        }
                        socket.off("1nation_info");
                        socket.emit("get1nation_info",u.target);
                        socket.on("1nation_info", (data2) => { 

                            y = this.scale.height*1/2 + this.scale.height*1/8*mul;
                            x = this.scale.width*2/8 + 2; 
                            
                            rec = this.add.rectangle(x, y+15, 140, 30, Phaser.Display.Color.GetColor(col3[0],col3[1],col3[2]));
                            this.extras.push(rec);
                            t = this.add.text(x, y, "Declare war on\n  "+data2.nat_name, { fontSize: '22px', fill: '#000000' }).setOrigin(0.5);
                            this.extras.push(t);

                        });


                    }
 
                    y += this.scale.height*1/8;

                }

                let y2 = this.scale.height*1/2;
                let x2 = this.scale.width*6/8 - 2;
                let mul2 = 0;
                for (const u of data.other_side) {
                    if (u.type == "peace") {
                        t = this.add.text(x2, y2, "Make peace", { fontSize: '22px', fill: '#000000' }).setOrigin(0.5);
                        
                        this.extras.push(t);
                    }
                    if (u.type == "ally") {
                        t = this.add.text(x2, y2, "Make Alliance", { fontSize: '20px', fill: '#000000' }).setOrigin(0.5);
                        
                        this.extras.push(t);
                    }
                    if (u.type == "money") {
                        t = this.add.text(x2, y2, "Give: " + u.amount + "$", { fontSize: '22px', fill: '#000000' }).setOrigin(0.5);
                        this.extras.push(t);
                    }

                    if (u.type == "land") {
                       
                        let b = new GameButton(this,x2,y2,[175,50],[{type:"text",x:0,y:0,text:"Give "+u.tiles.length+ " tiles",color:'#000000',size:'22px'},{type:"box",x:0,y:0,w:175,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.view_land(u.tiles));
                        this.extras.push(b);
                    }

                    if (u.type == "war") {
                        
                        let col3 = color_to_rgb[u.target];
                        if (y > this.scale.height*1/2) {
                            mul2 = 1;
                        }
                        socket.off("1nation_info");
                        socket.emit("get1nation_info",u.target);
                        socket.on("1nation_info", (data2) => { 
                            y = this.scale.height*1/2 + this.scale.height*1/8*mul2;
                            x = this.scale.width*6/8 + 2; 
                            
                            rec = this.add.rectangle(x, y+15, 140, 30, Phaser.Display.Color.GetColor(col3[0],col3[1],col3[2]));
                            this.extras.push(rec);
                            t = this.add.text(x, y, "Declare war on\n "+data2.nat_name, { fontSize: '22px', fill: '#000000' }).setOrigin(0.5);
                            this.extras.push(t);
                        });
                    }
                    y2 += this.scale.height*1/8;
                }
                let b = new GameButton(this,this.scale.width/4,this.scale.height*3/4+2,[48,24],[{type:"text",x:0,y:0,text:"refuse"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.refuse_deal(index));
                this.extras.push(b);
                b = new GameButton(this,this.scale.width*3/4,this.scale.height*3/4,[48,24],[{type:"text",x:0,y:0,text:"accept"},{type:"box",x:0,y:0,w:200,h:50,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.accept_deal(index));
                this.extras.push(b);
            }
            //this.extras.push(rec);
            let b = new GameButton(this,this.scale.width/6,this.scale.height*3/4,[100,40],[{type:"text",x:0,y:0,text:"back"},{type:"box",x:0,y:0,w:100,h:40,color:Phaser.Display.Color.GetColor(225,225,225)}], () => this.display_messages());
            this.extras.push(b);
        });
    }

    refuse_deal(index) {
        socket.emit("refuse_deal",index);
        this.display_messages();

    }

    accept_deal(index) {
        socket.emit("accept_deal",index);
        this.display_messages();
    }

    update() {
        this.moneyText.setText('Money: ' + this.game.money);
        this.turnText.setText('Turn: ' + this.game.currentTurn);
    }
    select_house() {
        this.game.mode = "houses";
        let i = this.add.image(this.scale.width/2,this.scale.height/5,'house_im');
        this.house_price = 20;
        let t = this.add.text(this.scale.width/2,this.scale.height/5+32, this.house_price+'$', { fontSize: '32px', fill: '#ffffff' });
        this.extras.push(i);
        this.extras.push(t);
    }
    build_towers() {
        this.game.mode = "towers";
        let i = this.add.image(this.scale.width/2,this.scale.height/5,'tower_im');
        this.tower_price = 25;
        let t = this.add.text(this.scale.width/2,this.scale.height/5+32, this.tower_price+'$', { fontSize: '32px', fill: '#ffffff' });
        this.extras.push(i);
        this.extras.push(t);
    }
    build_units() {
        this.game.mode = "units";
        let i = this.add.image(this.scale.width/2,this.scale.height/5,'spear_im');
        this.unit_price = 20;
        let t = this.add.text(this.scale.width/2,this.scale.height/5+32, this.unit_price+'$', { fontSize: '32px', fill: '#ffffff' });
        this.extras.push(i);
        this.extras.push(t);
    }
}

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        this.n = 0;
        this.score = 0;
        this.money = 0;
        this.currentTurn = "";
        this.mode = "normal";
        this.selected_tile = null;
        this.altered_tiles = [];
        this.water = [5,10];
        this.ground = [6,11];
        this.water_mod = 5;
        this.tile_wid = 32;
        this.tile_hei = 28;
        this.hover_tile = null;
    }

    disable_keys() {
        this.input.keyboard.enabled = false;
        this.input.keyboard.preventDefault = false;
    }

    preload() {
        
        //this.load.image('logo', 'https://labs.phaser.io/assets/sprites/phaser3-logo.png');
        this.load.image('Play_im', '/assets/star.png');
        this.load.image('bullet_im', '/assets/bomb.png');
        this.load.image('house_im','/assets/house.png');
        this.load.image('tower_im','/assets/tower.png');
        this.load.image('spear_im','/assets/Spearman.png');
        this.load.image('artillery_im','/assets/artillery.png');
        this.load.image('boat_im','/assets/transport_ship.png');
        //this.load.spritesheet('tiles_im', '/assets/tiles.png', { 
           //frameWidth: 32, 
           // frameHeight: 28 
       // });
        this.load.image('tiles_im', '/assets/tiles.png');
        this.load.tilemapTiledJSON('un2', '/assets/un2.json');
        this.load.tilemapTiledJSON('harnia', '/assets/harnia.json');
        this.load.spritesheet('exp', 'assets/exp.png', {
            frameWidth: 16,
            frameHeight: 20,
            margin: 0,     // Space from the top/left edge of the file to the first sprite
            spacing: 1     // Space between each adjacent sprite
        });

        this.scene.launch("UiScene",this);
        this.ui = this.scene.get("UiScene");
        
    }

    normalize_tiles() {
        for (const t of this.altered_tiles) {
            let til = this.layer.getTileAt(t[0],t[1]);
            til.tint = 0xffffff;

        }
        this.altered_tiles = [];
    }

    clear_hover() {
        if (this.hover_tile != null) {
            this.hover_tile.tint = 0xffffff;
            
        }
        
    }

    clear_tints() {
        this.layer.forEachTile(tile => {
            tile.tint = 0xffffff;
        });
    }

    make_explosion(tils) {
        if (document.visibilityState == 'hidden') {
            return;
        }
        for (const t of tils) {
            let til = this.layer.getTileAt(t[0],t[1]);
            let explosion = this.add.sprite(til.pixelX+16, til.pixelY+14, 'exp');

// Play the animation once
            explosion.anims.play('explode');

            // Listen for the animation to finish
            explosion.on('animationcomplete', (anim) => {
                if (anim.key === 'explode') {
                    explosion.destroy();
                }
            });
        }



    }

    create() {
        this.input.keyboard.enableGlobalCapture();
       // console.log();
        //this.add.image(400, 300, 'logo');
        this.game_m = game_m;
        this.game_m.score = 0;
        //this.allsp = this.add.group();
        this.allsp = [];
        this.alltxt = [];
        //this.score = 0;
        this.scoreText = this.add.text(16, 16, 'Score: 0', { fontSize: '32px', fill: '#ffffff' });
        this.anims.create({
            key: 'explode',
            frames: this.anims.generateFrameNumbers('exp', { 
                start: 0, 
                end: 6 
            }),
            frameRate: 10,   // Number of frames played per second
            repeat: 0       // Loop infinitely (-1)
        });
        //this.moneyText = this.add.text(48, 16, 'Money: 0', { fontSize: '32px', fill: '#ffffff' });
        //this.money.scroll
        //player = this.add.sprite(300,300,"Play_im")
        //let player = new Player(200,100); instance(this,player);
        //let ball = new Bullet(10,10,100,100); instance(this,ball);
        //this.game_m.player = player;
        //this.game_m.ball = ball;

        this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
        this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
        this.keyL = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);

        

        this.input.on('pointerdown',this.click,this);
        
        socket.off("tilemap");
        socket.emit("getmap");
        socket.on("tilemap", (tilemap,m) => { 
            console.log("MAPPPPP");
            /*
            this.map = this.make.tilemap({
                data: to2DArray(tilemap.tiles,tilemap.width),
                tileWidth: 32,
                tileHeight: 28,
                orientation: 'hexagonal',
                // important for flat-top hexes
                staggerAxis: 'y',
                staggerIndex: 'odd',

                // width of the hex middle section
                hexSideLength: 16
            });
            */
            this.map = this.add.tilemap(m);
            console.log("WIDTH"+this.map.width);
            console.log(this.map.height);
            

            this.tileset = this.map.addTilesetImage('tiles','tiles_im',32,28,1,2);
           // this.tileset.FilterMode = (Phaser.Textures.FilterMode.NEAREST);
            this.layer = this.map.createLayer(0, this.tileset);
            this.layer.depth = -1;
            //this.layer.setPosition(-8,-14);
            //this.layer.x -= this.tile_wid/4;
            //this.layer.y -= this.tile_height/2;
            //parseInt

            for (let col = 0; col < tilemap.width; col++){
                for (let row = 0; row < tilemap.height; row++){
                    const frame = tilemap.tiles[col+(row*this.map.width)];
                    this.map.putTileAt(frame, col, row, true, this.layer);
                }
            }

            this.mapWidth = tilemap.width * 32;
            this.mapHeight = tilemap.height * 28;
            this.cameras.main.setBounds(8, 14, this.mapWidth*2, this.mapHeight*2);
            this.cameras.main.roundPixels = true;
            this.borderLine1 = this.add.graphics();
            this.borderLine2 = this.add.graphics();
            this.borderLine3 = this.add.graphics();
            this.borderLine4 = this.add.graphics();
            this.seaLine = this.add.graphics();
            this.draw_borders(1);
            this.draw_borders(2);
            this.draw_borders(3);
            this.draw_borders(4);

            this.draw_sea_borders();

            

        });

        socket.off("myturn");
        socket.on("myturn", (p) => {
            this.ui.set_up_controls();
            this.ui.house_price = p;
        });

        socket.off("normalizee");
        socket.on("normalizee", () => {
            this.normalize();
        });

        socket.off("money");
        socket.on("money", (m) => { 
            this.money = m;
        });

        socket.off("curTurn");
        socket.on("curTurn", (p) => { 
            //console.log("player: ");
            //console.log(p);
            this.currentTurn = p.name;
        });

        socket.off("exp");
        socket.on("exp", (tils) => { 
            //console.log("player: ");
            //console.log(p);
            this.make_explosion(tils);
        });

        socket.off("update_health")
        socket.on("update_health", () => {
            for (const t of this.alltxt) {
                t.destroy()
            }
            this.alltxt = [];
            for (let n = 0; n < gameState.length; n++) {
               // this.allsp[n].x = gameState[n].x;
                //this.allsp[n].y = gameState[n].y;
                //this.allsp[n].image = gameState[n].image;
                //this.allsp[n].setTexture(gameState[n].image);
                //this.allsp[n].scale = gameState[n].scale;
                
                if (gameState[n].type) {
                    if (gameState[n].type == "unit") {
                        //console.log(gameState[n].hp);
                        let tx = this.add.text(gameState[n].x+5, gameState[n].y+5, gameState[n].hp, { fontSize: '20px', color: '#ffffff' , stroke: '#000000', strokeThickness: 2});
                        
                        tx.setScale(.5);
                        this.alltxt.push(tx);
                        tx.setDepth(8);
                        
                    }
                }
            }
        });

        socket.off("update_tiles")
        socket.on("update_tiles" , (tils) => { 
            for (const t of tils) {
                let til = this.layer.getTileAt(t[0],t[1]);
                til.index = t[2];
                //this.map.putTileAt(t[2], t[0], t[1], true, this.layer);
                
            }
            this.update_borders_tile(tils);
            //this.draw_borders();
            //this.altered_tiles = tils;

        });


        socket.off("selected_unit");
        socket.on("selected_unit", (data,tils,atk_tils) => { 
            this.mode = "move_unit";
            this.selected_tile = data;

            for (const t of tils) {
                let til = this.layer.getTileAt(t[0],t[1]);
                til.tint = (Phaser.Display.Color.GetColor(225,225,245));
                this.altered_tiles.push(t);
            }

            for (const t of atk_tils) {
                let til = this.layer.getTileAt(t[0],t[1]);
                til.tint = (Phaser.Display.Color.GetColor(200,175,175));
                this.altered_tiles.push(t);
            }


        });

        socket.off("selected_artillery");
        socket.on("selected_artillery", (data,tils) => { 
            this.mode = "shoot_unit";
            this.selected_tile = data;

            for (const t of tils) {
                let til = this.layer.getTileAt(t[0],t[1]);
                til.tint = (Phaser.Display.Color.GetColor(225,225,245));
                this.altered_tiles.push(t);
            }

        });

        socket.emit("setup");

        this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);

        this.input.on('pointermove', function (pointer) {
            if (this.mode == "houses" || this.mode == "units" || this.mode == "towers") {
                this.clear_hover();
                const tileCoordinates = this.layer.worldToTileXY(pointer.worldX, pointer.worldY, true);
               // console.log(tileCoordinates.x+','+tileCoordinates.y);
                let ti = this.layer.getTileAt(tileCoordinates.y,tileCoordinates.x);
                
                ti.tint = (Phaser.Display.Color.GetColor(205,205,225));
                    

                this.hover_tile = ti;
            }
            if (!pointer.isDown) return;

            // Move camera in opposite direction of mouse drag
            this.cameras.main.scrollX -= (pointer.x - pointer.prevPosition.x) / this.cameras.main.zoom;
            this.cameras.main.scrollY -= (pointer.y - pointer.prevPosition.y) / this.cameras.main.zoom;
            
        }, this);

        this.input.on('wheel', function (pointer, gameObjects, deltaX, deltaY) {
            if (deltaY > 0) {
                this.cameras.main.zoom = Math.max(0.5, this.cameras.main.zoom - 0.1);
            } else {
                this.cameras.main.zoom = Math.min(2.0, this.cameras.main.zoom + 0.1);
            }
        }, this);

    }

    set_borderline(num,line) {
        if (num == 1) {
            this.borderLine1 = line;
        }
        else if (num == 2) {
            this.borderLine2 = line;
        }
        else if (num == 3) {
            this.borderLine3 = line;
        }
        else if (num == 4) {
            this.borderLine4 = line;
        }
    }

    update_borders_tile(tils) {
        let lis = [];
        for (const t of tils) {
            if (t[0] <= Math.ceil(this.map.width/2) + 1 && t[1] <= Math.ceil(this.map.height/2)+1) {
                if (!lis.includes(1)) {
                    lis.push(1);
                }
            }
            if (t[0] > Math.ceil(this.map.width/2) && t[1] <= Math.ceil(this.map.height/2)+1) {
                if (!lis.includes(2)) {
                    lis.push(2);
                }
            }
            if (t[0] <= Math.ceil(this.map.width/2) + 1 && t[1] > Math.floor(this.map.height/2)) {
                if (!lis.includes(3)) {
                    lis.push(3);
                }
            }
            if (t[0] > Math.ceil(this.map.width/2) && t[1] > Math.ceil(this.map.height/2)) {
                if (!lis.includes(4)) {
                    lis.push(4);
                }
            }


            if (lis.length == 4) {
                break;
            }
        }
 
        for (const i of lis) {
            this.draw_borders(i);
        }
    }

    draw_borders(quarter=1) {
        let borderLine = null;

        if (quarter == 1) {
            this.borderLine1.clear()
            this.borderLine1.setDepth(0);

            borderLine = this.borderLine1;
        }
        else if (quarter == 2) {
            this.borderLine2.clear()
            this.borderLine2.setDepth(0);
            borderLine = this.borderLine2;
        }
        else if (quarter == 3) {
            this.borderLine3.clear()
            this.borderLine3.setDepth(0);
            borderLine = this.borderLine3;
        }
        else if (quarter == 4) {
            this.borderLine4.clear()
            this.borderLine4.setDepth(0);
            borderLine = this.borderLine4;
        }

        this.layer.forEachTile(tile => {
           // console.log(tile.x);
            //console.log(this.layer.width);
            if (quarter == 1) {
                
                if (tile.x > Math.ceil(this.map.width/2) || tile.y > Math.ceil(this.map.height/2)) {
                    console.log(tile.x);
                    
                    return;
                }
                else {
                    console.log(1);
                }
            }
            else if (quarter == 2) {
                if (tile.x <= Math.ceil(this.map.width/2) || tile.y > Math.ceil(this.map.height/2)) {
                    return;
                }
            }
            else if (quarter == 3) {
                if (tile.x > Math.ceil(this.map.width/2) || tile.y <= Math.ceil(this.map.height/2)) {
                    return;
                }
                
            }
            else if (quarter == 4) {
                if (tile.x <= Math.ceil(this.map.width/2) || tile.y <= Math.ceil(this.map.height/2)) {
                    return;
                }
                
            }
            
    // Example: Check if the tile is a specific type (e.g., index 5)
            if (tile.index % this.water_mod != 0) {
                console.log("finish");
                let neis = this.get_neis(tile);
                
                for (const n of neis) {
                    if (n.index % this.water_mod != 0 && n.index != tile.index && !(this.ground.includes(n.index) && this.ground.includes(tile.index))) {
                        let diff_x = tile.pixelX - n.pixelX;
                        let diff_y = tile.pixelY - n.pixelY;
                        // const borderLine = this.add.graphics({ x: tile.pixelX-(diff_x/2)+16, y: tile.pixelY-(diff_y/2)+14 });
                        // 2. Set the line style (Thickness: 4, Color: Black, Alpha: 1.0)
                        borderLine.lineStyle(3, 0x000000, .7);
                        borderLine.lineCap = 'round';
                        borderLine.lineJoin = 'round';


                        // 3. Draw a horizontal line (e.g., length of 200, centered around 0,0)
                        // This makes sure it rotates on its exact center instead of the world's (0,0)
                        borderLine.beginPath();
                        if (diff_x == 0) {
                            //borderLine.moveTo(tile.pixelX-(diff_x/2)+16-8, tile.pixelY-(diff_y/2)+14);
                            //borderLine.lineTo(tile.pixelX-(diff_x/2)+16+8, tile.pixelY-(diff_y/2)+14);
                            borderLine.lineBetween(tile.pixelX-(diff_x/2)+16-8, tile.pixelY-(diff_y/2)+14,tile.pixelX-(diff_x/2)+16+8, tile.pixelY-(diff_y/2)+14);
                        }
                        else if (Math.sign(diff_x) == Math.sign(diff_y)) {
                            //borderLine.angle = 120;
                            //borderLine.moveTo(tile.pixelX-(diff_x/2)+16-4, tile.pixelY-(diff_y/2)+7+14);
                            //borderLine.lineTo(tile.pixelX-(diff_x/2)+16+4, tile.pixelY-(diff_y/2)-7+14);
                            borderLine.lineBetween(tile.pixelX-(diff_x/2)+16-4.5, tile.pixelY-(diff_y/2)+7.5+14,tile.pixelX-(diff_x/2)+16+4.5, tile.pixelY-(diff_y/2)-7.5+14);
                        }
                        else {
                            borderLine.moveTo(tile.pixelX-(diff_x/2)+16-4.5, tile.pixelY-(diff_y/2)+14-7.5);
                            borderLine.lineTo(tile.pixelX-(diff_x/2)+16+4.5, tile.pixelY-(diff_y/2)+14+7.5);
                        }
                        //borderLine.moveTo(tile.pixelX-(diff_x/2)+16-9, tile.pixelY-(diff_y/2)+14);
                        //borderLine.lineTo(tile.pixelX-(diff_x/2)+16+9, tile.pixelY-(diff_y/2)+14);
                        borderLine.strokePath();
                    }
                }
                

            }
        })

        borderLine = null;
       // this.set_borderline(quarter,borderLine);
    }

    draw_sea_borders() {
        this.seaLine.clear();
        this.layer.forEachTile(tile => {
    // Example: Check if the tile is a specific type (e.g., index 5)
            if (1) {
                let neis = this.get_neis(tile);
                
                for (const n of neis) {
                    if ((n.index % this.water_mod == 0) !== (tile.index % this.water_mod == 0)) {
                        //console.log(tile);
                        //console.log(neis);
                        let diff_x = tile.pixelX - n.pixelX;
                        let diff_y = tile.pixelY - n.pixelY;
                        // const seaLine = this.add.graphics({ x: tile.pixelX-(diff_x/2)+16, y: tile.pixelY-(diff_y/2)+14 });
                        // 2. Set the line style (Thickness: 4, Color: Black, Alpha: 1.0)
                        this.seaLine.lineStyle(3, 0x000000, .4);
                        this.seaLine.lineCap = 'round';
                        this.seaLine.lineJoin = 'round';


                        // 3. Draw a horizontal line (e.g., length of 200, centered around 0,0)
                        // This makes sure it rotates on its exact center instead of the world's (0,0)
                        this.seaLine.beginPath();
                        if (diff_x == 0) {
                            
                            
                            if ((n.index % this.water_mod == 0)) {
                                //console.log("BORDER");
                                this.seaLine.lineBetween(tile.pixelX-(diff_x/2)+16-8, tile.pixelY-(diff_y/2)+14,tile.pixelX-(diff_x/2)+16+8, tile.pixelY-(diff_y/2)+14);
                            }
                            else {
                                this.seaLine.moveTo(tile.pixelX-(diff_x/2)+16-8, tile.pixelY-(diff_y/2)+14);
                                this.seaLine.lineTo(tile.pixelX-(diff_x/2)+16+8, tile.pixelY-(diff_y/2)+14);
                            }
                            
                        }
                        else if (Math.sign(diff_x) == Math.sign(diff_y)) {
                            //this.seaLine.angle = 120;
                            if ((n.index % this.water_mod == 0)) {
                                
                                this.seaLine.lineBetween(tile.pixelX-(diff_x/2)+16-4.5, tile.pixelY-(diff_y/2)+7.5+14,tile.pixelX-(diff_x/2)+16+4.5, tile.pixelY-(diff_y/2)-7.5+14);
                            }
                            else {
                                this.seaLine.moveTo(tile.pixelX-(diff_x/2)+16-4.5, tile.pixelY-(diff_y/2)+7.5+14);
                                this.seaLine.lineTo(tile.pixelX-(diff_x/2)+16+4.5, tile.pixelY-(diff_y/2)-7.5+14);
                            }
                            //this.seaLine.lineBetween(tile.pixelX-(diff_x/2)+16-4.5, tile.pixelY-(diff_y/2)+7.5+14,tile.pixelX-(diff_x/2)+16+4.5, tile.pixelY-(diff_y/2)-7.5+14);
                        }
                        else {
                            if ((n.index % this.water_mod == 0)) {
                                this.seaLine.moveTo(tile.pixelX-(diff_x/2)+16-4.5, tile.pixelY-(diff_y/2)+14-7.5);
                                this.seaLine.lineTo(tile.pixelX-(diff_x/2)+16+4.5, tile.pixelY-(diff_y/2)+14+7.5);
                                
                            }
                            else {
                                this.seaLine.lineBetween(tile.pixelX-(diff_x/2)+16-4.5, tile.pixelY-(diff_y/2)+14-7.5,tile.pixelX-(diff_x/2)+16+4.5, tile.pixelY-(diff_y/2)+14+7.5);
                            }
                        }
                        //this.seaLine.moveTo(tile.pixelX-(diff_x/2)+16-9, tile.pixelY-(diff_y/2)+14);
                        //this.seaLine.lineTo(tile.pixelX-(diff_x/2)+16+9, tile.pixelY-(diff_y/2)+14);
                        this.seaLine.strokePath();
                    }
                }
                

            }
        })
    }


    get_neis(tile) {
        let neis = [[1,0],[0,1]];
        if (((tile.x+1) % 2) == 0) {
            //neis.push([-1,1]);
            neis.push([1,1]);
        }
        else {
            //neis.push([-1,-1]);
            neis.push([1,-1]);
        }
        let til_neis = [];
        for (const n of neis) {
            const nei_tile = this.layer.getTileAt(tile.x+n[0],tile.y+n[1]);
            if (nei_tile) {
                til_neis.push(nei_tile);
            }
        }
        return til_neis;
    }



    normalize() {
        this.mode = "normal";
        this.ui.clear_ex();
        this.clear_hover();
    }


    click(pointer) {
        //console.log(game_m.player.x);
        const tileCoordinates = this.layer.worldToTileXY(pointer.worldX, pointer.worldY, true);
        if (pointer.leftButtonDown()) {
            socket.emit("click",[pointer.x,pointer.y]);


            if (this.mode == "normal") {
                socket.emit('normal_click',[tileCoordinates.y, tileCoordinates.x]);
            }
            else if (this.mode == "land_giving") {
                let t = this.layer.getTileAt(tileCoordinates.y, tileCoordinates.x);
                
                if (t.index == this.ui.allowed_color && !this.ui.til_container_has(t.x,t.y)) {
                    t.tint = 0xfffffff;
                    this.ui.add_til_container(t.x,t.y);
                }

                else if (t.index == this.ui.allowed_color && this.ui.til_container_has(t.x,t.y)) {
                    t.tint = Phaser.Display.Color.GetColor(125,125,125);
                    this.ui.remove_til_container(t.x,t.y);
                }
            }

            else if (this.mode == "move_unit") {
                console.log("move_unit")
                socket.emit('move_unit',this.selected_tile,[tileCoordinates.y, tileCoordinates.x]);
                this.normalize();
                this.selected_tile = null;
                this.normalize_tiles();
            }
            else if (this.mode == "shoot_unit") {
                console.log("shoot_unit")
                socket.emit('shoot_unit',this.selected_tile,[tileCoordinates.y, tileCoordinates.x]);
                this.normalize();
                this.selected_tile = null;
                this.normalize_tiles();
            }
            
            else if (this.mode == "houses" || this.mode == "towers") {
                if (this.water.includes(this.layer.getTileAt(tileCoordinates.y, tileCoordinates.x).index)) { 
                    this.normalize();
                }
                else if (this.mode == "houses") {
                    socket.emit('build_object',[tileCoordinates.y, tileCoordinates.x],"house");
                    
                } 
                else {
                    socket.emit('build_object',[tileCoordinates.y, tileCoordinates.x],"tower");
                    

                }
            }

            else if (this.mode == "units") {
                if (this.water.includes(this.layer.getTileAt(tileCoordinates.y, tileCoordinates.x).index)) { 
                    this.normalize();
                }
                else {
                    socket.emit('build_unit',[tileCoordinates.y, tileCoordinates.x]);
                    console.log("emitted");
                }
            }
        }

        //const tileCoordinates = this.layer.worldToTileXY(pointer.x, pointer.y);
       

        // Change it to a new tile index
        //console.log(tileCoordinates.x);
        //console.log(tileCoordinates.y);
        //this.map.putTileAt(4, tileCoordinates.y, tileCoordinates.x, true, this.layer);

        //let b = new Bullet(game_m.player.x,game_m.player.y,pointer.x,pointer.y); instance(this,b);
    }

    instance(gam,clas) {
        clas.sprite = gam.add.sprite(clas.x,clas.y,clas.image)
        clas.sprite.setScale(2);
        //gam.game_m.sprites.push(clas);
        gam.game_m.sprites[gam.game_m.sprites.length] = clas;
    }

    update() {
        this.n++;

        

        if (gameState.length > this.allsp.length) { 
            for (let n = this.allsp.length; n < gameState.length; n++) {
                let i = this.add.sprite(gameState[n].x,gameState[n].y,gameState[n].image);
                //console.log(i);
                i.scale = gameState[n].scale;
                
                this.allsp.push(i);
            }
        }

        if (gameState.length < this.allsp.length) {
            while (gameState.length < this.allsp.length) {
                let s = this.allsp.pop();
                s.destroy();
                s = null;

            }
        }

        //console.log(gameState[0].y);
        //console.log(this.allsp[0].x);

        for (let n = 0; n < gameState.length; n++) {
            this.allsp[n].x = gameState[n].x;
            this.allsp[n].y = gameState[n].y;
            //this.allsp[n].image = gameState[n].image;
            this.allsp[n].setTexture(gameState[n].image);
            this.allsp[n].scale = gameState[n].scale;
            if (gameState[n].type) {
                this.allsp[n].clearTint();
                if (gameState[n].type == "building") {
                    this.allsp[n].setDepth(1);
                }
                if (gameState[n].type == "unit") {
                    this.allsp[n].setDepth(3);

                    if (gameState[n].dir != undefined) {
                        if (gameState[n].dir == 1) {
                            this.allsp[n].flipX = true;
                        }
                        else {
                            this.allsp[n].flipX = false;
                        }
                    }
                    

                    if (gameState[n].move <= 0) {
                        this.allsp[n].tint = Phaser.Display.Color.GetColor(125,125,125);
                    }
                    else {
                        this.allsp[n].clearTint();
                    }
                
                }
            }
        }

        
        if (this.n == 60) {
            let sps = [];
            for (let n = 0; n < gameState.length; n++) {
                sps[n] = {x:this.allsp[n].x,y:this.allsp[n].y,image:this.allsp[n].image}
            }
            this.n = 0;
        }
        //if (gameState) {
            //this.game_m.player.y = gameState.paddles.p1.y;
            //this.game_m.player.x = gameState.paddles.p2.x;


            //this.game_m.ball.x = gameState.ball.x;
        // this.game_m.ball.y = gameState.ball.y;
    // }
    //player.sprite.rotation += 1;
        this.scoreText.setText('Score: ' + this.game_m.score);
        //this.moneyText.setText('Money: ' + this.money);
    //let x = 0;
        if (this.keyW.isDown) {
            // Handle space bar
            socket.emit("w",1);
            //this.game_m.player.y -= 1;
        }
        if (this.keyA.isDown) {
            // Handle space bar
            socket.emit("a",1);
        }
        if (this.keyD.isDown) {
            // Handle space bar
            socket.emit("d",1);
        }
        if (this.keyS.isDown) {
            // Handle space bar
            socket.emit("s",1);
        }
        if (this.keyL.isDown) {
            // Handle space bar
            socket.emit("leave_room");
            for (const t of this.alltxt) {
                t.destroy()
            }
            this.scene.stop('UiScene');
            this.scene.start('MenuScene',{socket:window.socket});

        }

    }
}

socket.on("score_inc", () => {
  game_m.score += 10;
  console.log(game_m.score);
});





const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'app',
    dom: {
        
        createContainer: true
    },
    scene: [MenuScene,GameScene,UiScene],
    /*
    pixelArt: true,
    //roundPixels: true,
    render: {
       antialias: false,
       pixelArt: true
    },
    */
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    
    //backgroundColor: '#266ad7'
        //preload: preload,
       // create: create,
        //update: update
    
};


const game = new Phaser.Game(config);

