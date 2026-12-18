export default class Province {
    constructor(nation) {
        this.nation = nation;
        this.tiles = [];
        this.money = 0;
        this.income = 0;
        //game_m.sprites.add(this);
        nation.provinces.push(this);
        this.ships = [];
    }

    add_tile(tile) {
        this.tiles.push(tile);
    }

    get_highest_tile() {
        let highest = this.tiles[0];
        for (const t of this.tiles) {
            if (t.y < highest.y) {
                highest = t;
            }
            else if (t.y == highest.y) {
                if (t.x < highest.x) {
                    highest = t;
                }
            }
        }
        return highest;
    }

    merge(prov) {
        for (const t of prov.tiles) {
            this.add_tile(t);
        }
        prov.tiles = [];
        this.money += prov.money;
        this.nation.remove_province(prov);
    }

    remove_tile(tile) {
        for (let i = 0; i < this.tiles.length; i++) {
            if (this.tiles[i] == tile) {
                this.tiles.splice(i,1);
            }
        }
    }

    remove_ship(ship) {
        for (let i = 0; i < this.ships.length; i++) {
            if (this.ships[i] == ship) {
                this.ships.splice(i,1);
            }
        }
    }

    get_income() {
        this.income = 0;
        for (const t of this.tiles) {
            this.income += 1;
            if (t.object != null) {
                this.income += t.object.income;
            }
            if (t.unit != null) {
                this.income -= t.unit.upkeep;
            }
        }
        for (const s of this.ships) {
            this.income -= s.upkeep;
        }
    }

    get_pure_income() {
        let net_income = 0;
        for (const t of this.tiles) {
            this.income += 1;
            if (t.object != null) {
                if (t.object.subtype == "house") {
                    this.income += t.object.income;
                }
                
            }
            
        }
        return net_income;
        
    }

    eco_turn() {
        this.money += this.income;
        if (this.money < 0) {
            this.money = 0;
            for (const t of this.tiles) {
                if (t.unit != null) {
                    t.unit.health = 1;
                }
            }
        }
    }

    
}