import { PassThrough } from "node:stream";

export default class object {
    static cost = 20;
    constructor(tile,game_m){
        this.tile = tile;
        this.x = (tile.q*24)+16;
        this.y = 14*(tile.q+(tile.r*2)) + 14;
        
        //this.type = t;
        //this.nation = c;
        this.game_m = game_m;
        this.game_m.sprites.add(this);
        this.game_m.houses.add(this);

        this.image = "house_im";
        this.scale = .4;
        this.tile.object = this;
        this.income = 5;
        this.subtype = null;
        this.defense = 0;
        //this.frame = f;
    }
    //kill() {
        //this.game_m.sprites.remove(this);
   // }

   update() {
   }

   get_info() {
    return {x:this.x,y:this.y,image:this.image,scale:this.scale,type:"building"};
   }
}

export class House extends object {
    static cost = 20;
    constructor(tile,game_m){
        super(tile,game_m);
       
        this.image = "house_im";
        this.scale = .4;
        this.tile.object = this;
        this.income = 5;
        this.subtype = "house";
        //this.frame = f;
    }
    //kill() {
        //this.game_m.sprites.remove(this);
   // }
}

export class Tower extends object {
    static cost = 25;
    constructor(tile,game_m){
        super(tile,game_m);
       
        this.image = "tower_im";
        this.scale = .7;
        this.tile.object = this;
        this.income = -5;
        this.subtype = "tower";
        this.defense = 1;
        //this.frame = f;
    }
    //kill() {
        //this.game_m.sprites.remove(this);
   // }
}