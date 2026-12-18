import e from "cors";

export class Unit {
    static cost = 20;
    constructor(tile,game_m){
        this.tile = tile;
        this.x = (tile.q*24)+16;
        this.y = 14*(tile.q+(tile.r*2)) + 14;
        this.image = "spear_im";
        this.health = 10;
        //this.type = t;
        //this.nation = c;
        this.game_m = game_m;
        this.game_m.sprites.add(this);
        this.game_m.units.add(this);
        this.scale = .15;
        this.tile.unit = this;
        this.upkeep = 10;
        
        this.max_movement = 3;
        this.movement = this.max_movement;
        this.type = "inf";
        if (this.tile.nation != null) {
            this.color = this.tile.nation.color;
            this.nation = this.color;
        }
        this.atk = 5;
        this.def = 5;
        this.realm = "ground";
        this.dir = null;
    }

    refresh() {
        this.movement = this.max_movement;
    }

    get_nation() {
        if (this.color) {
            return this.game_m.get_nation_from_color(this.color);
        }
    }


    kill() {
        this.game_m.sprites.remove(this);
        this.game_m.units.remove(this);
        this.tile.unit = null;
        this.tile = null;
        this.movement = -1;
    }
    move(t) {
        if (this.movement <= 0) {
            return;
        }

        
        
        if (t.type == "water") {
            this.movement = 0;

            let b = new Boat(t,this.game_m,this.color,this.get_nation().get_province(this.tile));
            b.movement = 0;
            this.get_nation().get_province(this.tile).ships.push(b);
            this.kill();

        }
        else {
            if (this.dir != null) {
                if (t.x > this.tile.x) {
                    this.dir = 0;
                }
                else if (t.x < this.tile.x) {
                    this.dir = 1;
                }
            }
            
            this.tile.unit = null;
            let nat = this.tile.nation;
            t.unit = this;
            this.tile = t;
            this.x = (this.tile.q*24)+16;
            this.y = 14*(this.tile.q+(this.tile.r*2)) + 14;
            if (this.tile.nation != nat) {
                
                nat.add_tile(this.tile);
            }
        }

        this.movement -= 1;
    
   }

   get_info() {
    return {x:this.x,y:this.y,image:this.image,scale:this.scale,type:"unit",hp:this.health,move:this.movement};
   }

   update() {
   }

   get_def_bonus() {
    let def = 0;
    if (this.tile.object != null) {
        def += this.tile.object.defense;
    }
    return def;
   }

   attack(tar) {
    
    let mult = this.game_m.randint(9,12)/10;
    let mult2 = this.health/10;
    let mult3 = this.atk/(tar.def+tar.get_def_bonus());
    let dm = 5 * mult * mult2 * mult3;
    dm = Math.round(dm);
    tar.take_dm(dm);

    if (tar.health > 0) {
        mult = this.game_m.randint(9,12)/10;
        mult2 = tar.health/10;
        mult3 = tar.atk/(this.def);
        let dm = 5 * mult * mult2 * mult3;
        dm = Math.round(dm);
        this.take_dm(dm);
    }

    this.movement = 0;
    
   }

   take_dm(am) {
    console.log("took damage "+am);
    this.health -= am;
    if (this.health <= 0) {
        this.kill();
    }
   }

   heal(am1,am2) {
    this.health += this.game_m.randint(am1,am2);
    if (this.health > 10) {
        this.health = 10;
    }
   }
}




export class Infantry extends Unit {
    static cost = 20;
    constructor(tile,game_m) {
        super(tile,game_m);
        this.image = "spear_im";
        this.scale = .15;
        this.upkeep = 10;
        this.max_movement = 3;
        this.movement = this.max_movement;
        this.type = "inf";
        this.atk = 5;
        this.def = 5;

    }

}

export class Boat extends Unit {
    static cost = 20;
    constructor(tile,game_m,nat,prov) {
        super(tile,game_m);
        this.image = "boat_im";
        this.scale = .15;
        this.upkeep = 10;
        this.health = 10;
        this.max_movement = 4;
        this.movement = this.max_movement;
        this.type = "boat";
        this.nation = nat;
        this.color = nat;
        this.scale = .5;
        this.realm = "water";
        this.prov = prov;

    }

    kill() {
        this.game_m.sprites.remove(this);
        this.game_m.units.remove(this);
        this.tile.unit = null;
        this.tile = null;
        this.prov.remove_ship(this);
    }

    move(t) {
        if (this.movement <= 0) {
            return;
        }
        if (t.unit != null) {
            return;
        }
        
        if (t.type == "ground") {
            let nat = this.get_nation();
            this.movement = 0;
            if (t.nation != nat) {
                nat.add_tile(t);
            }

            let b = new Unit(t,this.game_m);
            b.movement = 0;
            this.kill();

        }
        else {

            
            this.tile.unit = null;
            t.unit = this;
            this.tile = t;
            this.x = (this.tile.q*24)+16;
            this.y = 14*(this.tile.q+(this.tile.r*2)) + 14;
            
        }
        this.movement -= 1;
    
   }


}

export class Tank extends Unit {
    static cost = 20;
    constructor(tile,game_m) {
        super(tile,game_m);
        this.image = "Play_im";
        this.upkeep = 20;
        this.max_movement = 5;
        this.movement = this.max_movement;
        this.type = "tank";
        this.atk = 8;
        this.def = 6;
        this.scale = 1;

    }

}

export class Artillery extends Unit {
    static cost = 20;
    constructor(tile,game_m) {
        super(tile,game_m);
        this.image = "artillery_im";
        this.upkeep = 20;
        this.max_movement = 2;
        this.movement = this.max_movement;
        this.type = "artillery";
        this.atk = 3;
        this.def = 4;
        this.art_atk = 3;
        this.scale = .5;
        this.min_range = 3;
        this.max_range = 4;
        this.dir = 0;
    }

    shoot(t) {
        if (t.unit && this.get_nation().at_war.includes(t.nation)) {
            let mult = this.game_m.randint(9,12)/10;
            let mult2 = this.health/10;
            let mult3 = this.art_atk/(t.unit.def+t.unit.get_def_bonus());
            let dm = 4 * mult * mult2 * mult3;
            dm = Math.round(dm);
            t.unit.take_dm(dm);
        }

        for (const ti of this.game_m.get_neis(t)) {
            if (ti.unit && this.get_nation().at_war.includes(ti.nation)) {
                let mult = this.game_m.randint(9,12)/10;
                let mult2 = this.health/10;
                let mult3 = this.art_atk/(ti.unit.def+ti.unit.get_def_bonus());
                let dm = 4 * mult * mult2 * mult3;
                dm = Math.round(dm);
                ti.unit.take_dm(dm);

            }
        }
        this.movement = 0;

    }

    get_info() {
        return {x:this.x,y:this.y,image:this.image,scale:this.scale,type:"unit",hp:this.health,move:this.movement,dir:this.dir};
    }

}








