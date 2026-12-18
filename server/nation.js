import Province from './province.js';
import Ai from './ai.js';
export default class Nation {
    constructor(color,name,id,money,game_m){
        this.tiles = [];
        this.color = color;
        this.name = name;
        this.game_m = game_m;
        this.controller = id;
        this.money_list = money;
        this.income = 0;
        this.at_war = [];
        this.alliances = [];
        this.treaties = [];
        //game_m.sprites.add(this);
        game_m.nations.push(this);
        this.provinces = [];
        this.messages = [{type:"text",sender:{color:"Blue"},content:"Hello there"},{type:"text",sender:{color:"Yellow"},content:"sad"}];
    }

    set_ai(ai) {
        this.ai = new Ai(this,ai);
    }


    get_unit_count() {
        let c = 0;
        for (const p of this.provinces) {
            for (const t of p.tiles) {
                if (t.unit != null) {
                    c++;
                }
            }
            c += p.ships.length;
        }
        return c;
    }
    get_total_land() {
        let c = 0;
        for (const p of this.provinces) {
            
            c += p.tiles.length;
        }
        return c;
    }

    troops_moveable() {
        
        let lis = [];
        for (const w of this.at_war) {
            lis.push(w);
        }
        lis.push(this);
        lis.push(null);
        return lis;
    }

    ai_turn() {
        this.ai.turn();
    }

    discard_deals() {
        for (const m of this.messages) {
            if (m.type == "deal") {
                this.remove_message(m);
                this.discard_deals();
                break;
            }
        }
    }

    discard_text() {
        for (const m of this.messages) {
            if (m.type == "text") {
                this.remove_message(m);
                this.discard_text();
                break;
            }
        }
    }

    get_total_money() {
        let m = 0;
        for (const p of this.provinces) {
            m += p.money;
        }
        return m;
    }

    get_total_income() {
        let m = 0;
        for (const p of this.provinces) {
            p.get_income();
            m += p.income;
        }
        return m;
    }

    get_total_pure_income() {
        let m = 0;
        for (const p of this.provinces) {
            
            m += p.get_pure_income();
        }
        return m;
    }

    get_war_colors() {
        let lis = [];
        for (const w of this.at_war) {
            lis.push(w.color);
        }
        return lis;
    }

    get_ally_colors() {
        let lis = [];
        for (const w of this.alliances) {
            lis.push(w.color);
        }
        return lis;
    }

    set_relations(war) {
        for (const w of war) {
            this.at_war.push(this.game_m.get_nation_from_color(w));
        }
    }

    treaty_update() {
        for (let i = this.treaties.length - 1; i >= 0; i--) {
            this.treaties[i][1] -= 1;
            if (this.treaties[i][1] <= 0) {
                this.treaties.splice(i,1);
            }
        }
    }

    remove_message(mess) {
        for (let i = 0; i < this.messages.length; i++) {
            if (this.messages[i] == mess) {
                this.messages.splice(i,1);
            }
        }
    }

    get_relation(nat) {
        if (nat == this) {
            return "nuetral";
        }
        if (this.at_war.includes(nat)) {
            return "war";
        }
        if (this.alliances.includes(nat)) {
            return "ally";
        }
        else {
            return "nuetral";
        }
    }

    get_info() {
        let ob = {}
        if (this.controller == "bot") {
          return {color:this.color,name:"bot",nat_name:this.name};
        }
        else {
          return {color:this.color,name:this.controller.name,nat_name:this.name};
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

    recieve_money(am) {
        let p = this.get_ordered_provinces()[0];
        p.money += am;
    }

    remove_province(prov) {
        for (let i = 0; i < this.provinces.length; i++) {
            if (this.provinces[i] == prov) {
                this.provinces.splice(i,1);
            }
        }
    }

    remove_war(nat) {
        for (let i = 0; i < this.at_war.length; i++) {
            if (this.at_war[i] == nat) {
                this.at_war.splice(i,1);
            }
        }
    }

    remove_ally(nat) {
        for (let i = 0; i < this.alliances.length; i++) {
            if (this.alliances[i] == nat) {
                this.alliances.splice(i,1);
            }
        }
    }

    refresh_units() {
        for (const p of this.provinces) {
            for (const t of p.tiles) {
                if (t.unit != null) {
                    t.unit.refresh();
                    if (t.object != null) {
                        if (t.object.subtype == "house") {
                            t.unit.heal(1,2);
                        }
                    }
                }
            }
            for (const s of p.ships) {
                s.refresh();
            }
        }
    }
    
    heal_units() {
        for (const p of this.provinces) {
            for (const t of p.tiles) {
                if (t.unit != null) {
                    if (t.object != null) {
                        if (t.object.subtype == "house") {
                            t.unit.heal(1,2);
                        }
                    }
                }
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

    compar_provs(p1,p2) {
        let same = true;
        if (p1.length != p2.length) {
            return false;
        }
        for (const t of p1) {
            if (!p2.includes(t)) {
                same = false;
                return same;
            }
        }

        return same;
    }

    remove_tile(tile) {
        tile.nation = null;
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
                let p = this.game_m.path_finder.search_province(t,[this]);
                p.push(t);
                provs.push(p);
                c = 1;
            }
            
        }

        if (provs.length <= 1) {
            this.check_provinces();
            for (const p of this.get_ordered_provinces()) {
                
            }
            
            return;
        }
        if (this.compar_provs(provs[0],provs[1])) {
            provs.splice(1,1);
            if (provs.length > 1) {
                if (this.compar_provs(provs[0],provs[1])) {
                    provs.splice(1,1);
                }
            }
        }
        else if (provs.length > 2) {
            if (this.compar_provs(provs[0],provs[2])) {
                provs.splice(2,1);
            }

            if (provs.length > 2) {
                if (this.compar_provs(provs[1],provs[2])) {
                    provs.splice(2,1);
                }
            }

        }

        console.log(provs.length);
        for (const pro of provs) {
            console.log(pro.length);
        }
        
        let largest = provs[0];
        for (const p of provs) {
            if (p.length > largest.length) {
                largest = p;
            }
        }

        prov.tiles = largest;

        for (const p of provs) {
            if (p != largest) {
                let pr = new Province(this);
                pr.tiles = p;
            }
        }

        this.check_provinces();

        for (const p of this.get_ordered_provinces()) {
          console.log("Length: "+p.tiles.length);
        }
        console.log("done")


    }

    check_provinces() {
        for (let i = 0; i < this.provinces.length; i++) {
            if (this.provinces[i].tiles.length <= 0) {
                this.remove_province(this.provinces[i]);
                this.check_provinces();
                break;
            }
        }

    }

    declare_war(nat) { 
        if (this.at_war.includes(nat) == false) {
            this.at_war.push(nat);
        }
        if (nat.at_war.includes(this) == false) {
            nat.at_war.push(this);
        }

        nat.messages.push({type:"text",sender:{color:this.color},content:this.name+" has declared war on you"});
        
    }

    break_alliance(nat) { 
        if (this.alliances.includes(nat)) {
            this.remove_ally(nat);
            nat.messages.push({type:"text",sender:{color:this.color},content:this.name+" is longer allied with you"});
        }   
    }

    make_ally(nat) {
        if (this.at_war.includes(nat)) {
            return;
        }
        if (this.alliances.includes(nat) == false) {
            this.alliances.push(nat);
        }
        if (nat.alliances.includes(this) == false) {
            nat.alliances.push(this);
        }
        
    }

    make_peace(nat) {
        if (this.at_war.includes(nat)) {
            this.remove_war(nat);
        }
        if (nat.at_war.includes(this)) {
            nat.remove_war(this);
        }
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

    recieve_deal(deal) {
        let worked = this.game_m.verify_deal(deal,this,this.game_m.get_nation_from_color(deal.sender.color));
        if (!worked) {
            return;
        }
        for (const m of this.messages) {
            if (m.sender.color == deal.sender.color && m.type == "deal") {
                this.remove_message(m);
                break;
            }
        }
        this.messages.push(deal);
    }

    get_index(m) {
        let i = 0;
        for (const mess in this.messages) {
            if (mess == m) {
                return i;
            }
            i++;
        }
    }

    
}