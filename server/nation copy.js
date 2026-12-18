import Province from './province.js';
export default class Nation {
    constructor(color,id,money,game_m){
        this.tiles = [];
        this.color = color;
        this.game_m = game_m;
        this.controller = id;
        this.money_list = money;
        this.income = 0;
        this.at_war = []
        this.alliances = []
        //game_m.sprites.add(this);
        game_m.nations.push(this);
        this.provinces = [];
    }

    set_ai(ai) {
        this.ai = ai;
    }

    get_relation(nat) {
        if (this.at_war.includes(nat)) {
            return "war";
        }
        else {
            return "nuetral";
        }
    }

    get_info() {
        let ob = {}
        if (this.controller == "bot") {
          return {color:this.color,name:"bot"};
        }
        else {
          return {color:this.color,name:this.controller.name};
        }
    }

    get_province(tile) {
        for (const p of this.provinces) {
            if (p.tiles.includes(tile)) {
                return p;
            }
        }
        return null;
    }

    remove_province(prov) {
        for (let i = 0; i < this.provinces.length; i++) {
            if (this.provinces[i] == prov) {
                this.provinces.splice(i,1);
            }
        }
    }

    get_ordered_provinces() {
        let ordered = [];
        for (const p of this.provinces) {
            let found = false;
            for (let i = 0; i < ordered.length; i++) {
                if (p.tiles.length > ordered[i].tiles.length) {
                    found = true;
                    ordered.splice(i,0,p);
                    break;
                    
                }
                else if (p.tiles.length == ordered[i].tiles.length) {
                    let t = p.get_highest_tile()
                    let t2 = ordered[i].get_highest_tile();
                    if (t.y < t2.y) {
                        found = true;
                        ordered.splice(i,0,p);
                        break;
                    }
                    else if (t.y == t2.y) {
                        if (t.x < t2.x) {
                            found = true;
                            ordered.splice(i,0,p);
                            break;
                        }
                    }
                }
            }
            if (!found) {
                ordered.push(p);
            }
        }

        return ordered;
    }

    add_tile(tile) {
        if (tile.nation != null) {
           // let pr = tile.nation.get_province(tile);
            tile.nation.remove_tile(tile);
        }
        /*
        this.tiles.push(tile);
        if (tile.nation != null) {
            tile.nation.remove_tile(tile)
        }
        tile.nation = this;
        tile.update_im();
        */
        let neis = this.game_m.get_neis(tile);

        let provs = [];
        
        for (const n of neis) {
            if (!(provs.includes(this.get_province(n))) && (this.get_province(n) != null)) {
                provs.push(this.get_province(n));
            }
        }
      
        if (provs.length == 0) {
            let p = new Province(this);
            p.add_tile(tile);

        }
        else if (provs.length == 1) {
            provs[0].add_tile(tile);
        }
        
        else {
            for (let i = 1; i < provs.length; i++) {
                
                provs[0].merge(provs[i]);
                provs[0].add_tile(tile);
            }
            
        }
        tile.nation = this;
        tile.update_im();
    }

    remove_tile(tile) {
        console.log("removed");
        let prov = this.get_province(tile);
        prov.remove_tile(tile);
        let tils = this.game_m.get_neis(tile);
        let c = 0;
        let provs = [];
        for (const t of tils) {
            if (c == 1) {
                if (t.nation != this) {
                    c = 0;
                }
                continue;
            }
            else if (t.nation == this) {
                let p = this.game_m.path_finder.search_province(t);
                provs.push(p);
                c = 1;
            }
            
        }
    }
    declare_war(nat) {
        this.at_war.push(nat);
        nat.at_war.push(this);
    }

    can_move(nat) {
        if (nat == null || nat == this) {
            return true;
        }
        for (const n of this.at_war) {
            if (nat == n) {
                return true;
            }
        }

        return false;
    }
 
    get_income() {
        this.income = 0;
        for (const t of this.tiles) {
            this.income += 1;
            if (t.object != null) {
                this.income += t.object.income;
            }
        }
    }

    eco_turn() {
        for (const p of this.provinces) {
            p.get_income()
            p.eco_turn()
        }
    }

    
}